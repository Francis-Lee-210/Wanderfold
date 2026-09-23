import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/completion_record.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/playtests/result_queue.dart';
import 'package:journalocracy_mobile/playtests/result_storage.dart';

import 'protocol_test.dart' show fixture, FakeTransport;

final now = DateTime.parse('2026-09-08T01:00:00.000Z');
PendingCompletion pending({String? id}) {
  final source = fixture();
  final resolved = ResolvedPlaytest.parse(source['resolved'], now: now);
  return PendingCompletion(
    sessionId: resolved.sessionId,
    token: resolved.grantToken,
    expiresAt: resolved.expiresAt,
    report: PlaytestReport.parse({
      ...source['report'] as Map<String, dynamic>,
      'clientResultId': ?id,
    }),
  );
}

class MemoryStorage implements ResultStorage {
  ResultQueueState state = ResultQueueState(0, []);
  bool fail = false;
  @override
  Future<ResultQueueState> read() async => state;
  @override
  Future<ResultQueueState> save(
    int expectedGeneration,
    List<PendingCompletion> entries, {
    List<CompletionRecord>? history,
  }) async {
    if (fail) throw const FileSystemException('Injected disk failure');
    if (expectedGeneration != state.generation) throw StateError('Stale queue');
    final next = ResultQueueState(
      expectedGeneration + 1,
      entries,
      history: history ?? state.history,
    );
    state = ResultQueueState.decode(next.encode());
    return state;
  }
}

class RecordingApi extends PlaytestApi {
  RecordingApi() : super(FakeTransport());
  final accepted = <String, String>{};
  int requests = 0;
  bool loseNextReply = false;
  PlaytestRequestException? reject;
  @override
  Future<ResultReceipt> report(
    String sessionId,
    String token,
    PlaytestReport report,
  ) async {
    requests++;
    if (reject != null) throw reject!;
    final previous = accepted[report.id];
    if (previous != null && previous != report.canonical) {
      throw StateError('Changed retry payload');
    }
    accepted[report.id] = report.canonical;
    if (loseNextReply) {
      loseNextReply = false;
      throw const PlaytestRequestException(0, 'TIMEOUT', 'Lost response');
    }
    return ResultReceipt('3063fee9-7806-48f1-a18f-4483185f3d85', now);
  }
}

void main() {
  test('two file writers cannot both replace the same generation, including path aliases', () async {
    final directory = await Directory.systemTemp.createTemp(
      'swaybound-writers-',
    );
    addTearDown(() => directory.delete(recursive: true));
    final first = FileResultStorage(directory);
    final second = FileResultStorage(Directory('${directory.path}/.'));
    final outcomes = await Future.wait(
      [first, second].map((storage) async {
        try {
          await storage.save(0, [pending(id: newCompletionId())]);
          return true;
        } on PlaytestFormatException {
          return false;
        }
      }),
    );
    expect(outcomes.where((value) => value).length, 1);
    expect((await first.read()).generation, 1);
    expect((await first.read()).pending.length, 1);
    await expectLater(
      first.save(1, [pending(), pending()]),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect((await first.read()).generation, 1);
  });
  test('terminal rejection with disk failure remains pending and preserves its rejection after retry', () async {
    final storage = MemoryStorage();
    final api = RecordingApi()
      ..reject = const PlaytestRequestException(
        404,
        'PLAYTEST_UNAVAILABLE',
        'Revoked',
      );
    final queue = await ResultQueue.open(storage, api, clock: () => now);
    addTearDown(queue.dispose);
    final entry = pending();
    await queue.enqueue(entry);
    storage.fail = true;
    await queue.sendPending();
    expect(queue.pendingCount, 1);
    expect(
      queue.message(entry.report.id),
      contains('Could not save the server rejection'),
    );
    storage.fail = false;
    await queue.sendPending();
    expect(queue.pendingCount, 0);
    expect(queue.history.single.outcome, DeliveryOutcome.rejected);
    final reopened = await ResultQueue.open(storage, api, clock: () => now);
    addTearDown(reopened.dispose);
    expect(reopened.message(entry.report.id), 'Revoked');
    expect(reopened.history.single.toJson().containsKey('token'), false);
    await reopened.enqueue(entry);
    expect(reopened.pendingCount, 0);
  });
  test(
    'a completion that outlives its grant is preserved locally without sending',
    () async {
      final entry = pending();
      final storage = MemoryStorage();
      final api = RecordingApi();
      final queue = await ResultQueue.open(
        storage,
        api,
        clock: () => entry.expiresAt,
      );
      addTearDown(queue.dispose);
      await queue.enqueue(entry);
      await queue.sendPending();
      expect(api.requests, 0);
      expect(queue.pendingCount, 0);
      expect(queue.history.single.outcome, DeliveryOutcome.expired);
      expect(queue.history.single.report.canonical, entry.report.canonical);
      expect(storage.state.pending, isEmpty);
    },
  );
  test('file queue persists and recovers one corrupted copy while preserving two corrupt copies', () async {
    final directory = await Directory.systemTemp.createTemp('swaybound-queue-');
    addTearDown(() => directory.delete(recursive: true));
    final storage = FileResultStorage(directory);
    final first = pending();
    await storage.save(0, [first]);
    await storage.save(1, [first, pending(id: newCompletionId())]);
    expect((await FileResultStorage(directory).read()).pending.length, 2);
    await File('${directory.path}/queue.0.json').writeAsString('torn write');
    expect((await storage.read()).pending.single.report.id, first.report.id);
    await File('${directory.path}/queue.1.json').writeAsString('also torn');
    await expectLater(storage.read(), throwsA(isA<PlaytestFormatException>()));
    await expectLater(
      storage.save(1, []),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect(
      await File('${directory.path}/queue.1.json').readAsString(),
      'also torn',
    );
  });
  test('stale file generations and oversized queues cannot replace durable entries', () async {
    final directory = await Directory.systemTemp.createTemp('swaybound-queue-');
    addTearDown(() => directory.delete(recursive: true));
    final storage = FileResultStorage(directory);
    await storage.save(0, [pending()]);
    await expectLater(
      storage.save(0, []),
      throwsA(isA<PlaytestFormatException>()),
    );
    await expectLater(
      storage.save(1, List.generate(33, (_) => pending(id: newCompletionId()))),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect((await storage.read()).pending.length, 1);
  });
  test('failed persistence prevents transmission and concurrent enqueue preserves both reports', () async {
    final storage = MemoryStorage();
    final api = RecordingApi();
    final queue = await ResultQueue.open(storage, api, clock: () => now);
    addTearDown(queue.dispose);
    storage.fail = true;
    await expectLater(
      queue.enqueue(pending()),
      throwsA(isA<FileSystemException>()),
    );
    await queue.sendPending();
    expect(api.requests, 0);
    storage.fail = false;
    await Future.wait([
      queue.enqueue(pending()),
      queue.enqueue(pending(id: newCompletionId())),
    ]);
    expect(queue.pendingCount, 2);
    await queue.sendPending();
    expect(queue.pendingCount, 0);
    expect(api.accepted.length, 2);
  });
  test('lost acknowledgement survives queue reopen and retries the same immutable result', () async {
    final directory = await Directory.systemTemp.createTemp('swaybound-queue-');
    addTearDown(() => directory.delete(recursive: true));
    final storage = FileResultStorage(directory);
    final api = RecordingApi()..loseNextReply = true;
    final first = await ResultQueue.open(storage, api, clock: () => now);
    final entry = pending();
    await first.enqueue(entry);
    await first.sendPending();
    expect(first.pendingCount, 1);
    first.dispose();
    final reopened = await ResultQueue.open(
      FileResultStorage(directory),
      api,
      clock: () => now,
    );
    addTearDown(reopened.dispose);
    await reopened.sendPending();
    expect(reopened.pendingCount, 0);
    expect(api.requests, 2);
    expect(api.accepted.length, 1);
    expect(
      reopened.message(entry.report.id),
      'Received by the local workshop.',
    );
  });
  test(
    'a failed disk acknowledgement remains retryable after server acceptance',
    () async {
      final storage = MemoryStorage();
      final api = RecordingApi();
      final queue = await ResultQueue.open(storage, api, clock: () => now);
      addTearDown(queue.dispose);
      await queue.enqueue(pending());
      storage.fail = true;
      await queue.sendPending();
      expect(queue.pendingCount, 1);
      expect(api.accepted.length, 1);
      storage.fail = false;
      await queue.sendPending();
      expect(queue.pendingCount, 0);
      expect(api.accepted.length, 1);
    },
  );
  test('expired/revoked entries do not block other entries and rejected IDs cannot change payload', () async {
    var time = now;
    final storage = MemoryStorage();
    final api = RecordingApi();
    final queue = await ResultQueue.open(storage, api, clock: () => time);
    addTearDown(queue.dispose);
    final entry = pending();
    await queue.enqueue(entry);
    await expectLater(
      queue.enqueue(
        PendingCompletion(
          sessionId: entry.sessionId,
          token: entry.token,
          expiresAt: entry.expiresAt,
          report: PlaytestReport.parse({...entry.report.json, 'attempts': 9}),
        ),
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
    time = entry.expiresAt;
    await queue.sendPending();
    expect(api.requests, 0);
    expect(queue.pendingCount, 0);
    time = now;
    await queue.enqueue(pending(id: newCompletionId()));
    api.reject = const PlaytestRequestException(
      404,
      'PLAYTEST_UNAVAILABLE',
      'Revoked',
    );
    await queue.sendPending();
    expect(queue.pendingCount, 0);
  });
}
