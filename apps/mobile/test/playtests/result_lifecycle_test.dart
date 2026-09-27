import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/playtests/completion_record.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/playtests/result_queue.dart';
import 'package:journalocracy_mobile/playtests/result_storage.dart';
import 'package:journalocracy_mobile/playtests/services.dart';

import 'playtest_page_test.dart' show WidgetApi;
import 'result_queue_test.dart' show MemoryStorage, pending;

List<PendingCompletion> entries(int count) =>
    List.generate(count, (_) => pending(id: newCompletionId()));

void main() {
  testWidgets(
    'background stops the remaining batch after saving the in-flight receipt',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      final results = entries(3);
      await h.open(results);
      expect(h.api.calls.map((call) => call.id), [results.first.report.id]);
      h.services.setForeground(false);
      h.api.firstReply.complete();
      await tester.pump();
      expect(h.api.calls, hasLength(1));
      expect(h.queue.sending, isFalse);
      expect(h.queue.lastError, isNull);
      expect(h.queue.pendingCount, 2);
      expect(h.storage.state.history.single.report.id, results.first.report.id);
      expect(h.storage.state.history.single.outcome, DeliveryOutcome.accepted);
      await h.queue.sendPending();
      await tester.pump(const Duration(seconds: 60));
      expect(h.api.calls, hasLength(1));
      h.services.setForeground(true);
      await tester.pump();
      expect(
        h.api.calls.map((call) => call.id),
        results.map((entry) => entry.report.id),
      );
      expect(h.queue.pendingCount, 0);
      expect(h.queue.history, hasLength(3));
    },
  );

  testWidgets(
    'background startup and direct retries retain newly saved results without sending',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      h.api.holdFirst = false;
      h.services.setForeground(false);
      await h.open(entries(1));
      await h.queue.sendPending();
      await h.queue.enqueue(pending(id: newCompletionId()));
      await h.queue.sendPending();
      await tester.pump(const Duration(seconds: 60));
      expect(h.api.calls, isEmpty);
      expect(h.storage.state.pending, hasLength(2));
      h.services.setForeground(true);
      await tester.pump();
      expect(h.api.calls, hasLength(2));
      expect(h.queue.pendingCount, 0);
    },
  );

  testWidgets('queue initialization uses the latest foreground state', (
    tester,
  ) async {
    final storageReady = Completer<ResultStorage>();
    final h = _Harness(tester, storageReady: storageReady);
    addTearDown(h.close);
    h.api.holdFirst = false;
    final opening = h.open(entries(1));
    await tester.pump();
    h.services.setForeground(false);
    storageReady.complete(h.storage);
    await opening;
    await h.queue.sendPending();
    expect(h.api.calls, isEmpty);
    expect(h.queue.pendingCount, 1);
    h.services.setForeground(true);
    await tester.pump();
    expect(h.api.calls, hasLength(1));
    expect(h.queue.pendingCount, 0);
  });

  testWidgets(
    'background while waiting for initial persistence prevents the first request',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      h.api.holdFirst = false;
      await h.open([]);
      final write = h.storage.delayNextSave();
      final saving = h.queue.enqueue(pending());
      final sending = h.queue.sendPending();
      await tester.pump();
      expect(h.queue.sending, isTrue);
      h.services.setForeground(false);
      write.complete();
      await saving;
      await sending;
      expect(h.api.calls, isEmpty);
      expect(h.storage.state.pending, hasLength(1));
      h.services.setForeground(true);
      await tester.pump();
      expect(h.api.calls, hasLength(1));
      expect(h.queue.pendingCount, 0);
    },
  );

  testWidgets(
    'background during receipt persistence prevents the next request',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      await h.open(entries(2));
      final receiptWrite = h.storage.delayNextSave();
      h.api.firstReply.complete();
      await tester.pump();
      expect(h.api.calls, hasLength(1));
      expect(h.queue.sending, isTrue);
      h.services.setForeground(false);
      receiptWrite.complete();
      await tester.pump();
      expect(h.queue.sending, isFalse);
      expect(h.api.calls, hasLength(1));
      expect(h.storage.state.history, hasLength(1));
      expect(h.storage.state.pending, hasLength(1));
      h.services.setForeground(true);
      await tester.pump();
      expect(h.api.calls, hasLength(2));
      expect(h.queue.pendingCount, 0);
    },
  );

  testWidgets(
    'rapid foreground changes keep one sender while the first request is pending',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      final results = entries(3);
      await h.open(results);
      for (var i = 0; i < 3; i++) {
        h.services.setForeground(false);
        h.services.setForeground(true);
        await h.queue.sendPending();
      }
      await tester.pump();
      expect(h.api.calls, hasLength(1));
      h.api.firstReply.complete();
      await tester.pump();
      expect(
        h.api.calls.map((call) => call.id),
        results.map((entry) => entry.report.id),
      );
      expect(h.api.peak, 1);
      expect(h.queue.sending, isFalse);
      expect(h.queue.pendingCount, 0);
    },
  );

  testWidgets(
    'disposal lets the in-flight receipt finish without sending remaining results',
    (tester) async {
      final h = _Harness(tester);
      addTearDown(h.close);
      await h.open(entries(3));
      await h.close();
      expect(h.api.calls, hasLength(1));
      expect(h.storage.state.history, hasLength(1));
      expect(h.storage.state.pending, hasLength(2));
      await h.queue.sendPending();
      expect(h.api.calls, hasLength(1));
    },
  );

  for (final receiptWriteFails in [false, true]) {
    testWidgets(
      '${receiptWriteFails ? 'failed receipt write' : 'lost response'} in background resumes with the same immutable report',
      (tester) async {
        final h = _Harness(tester);
        addTearDown(h.close);
        final results = entries(2);
        await h.open(results);
        h.services.setForeground(false);
        if (receiptWriteFails) {
          h.storage.fail = true;
        } else {
          h.api.loseReply = true;
        }
        h.api.firstReply.complete();
        await tester.pump();
        expect(h.api.calls, hasLength(1));
        expect(h.queue.pendingCount, 2);
        expect(h.queue.lastError, isNotNull);
        await tester.pump(const Duration(seconds: 60));
        expect(h.api.calls, hasLength(1));
        h.storage.fail = false;
        h.services.setForeground(true);
        await tester.pump();
        expect(h.api.calls.map((call) => call.id), [
          results.first.report.id,
          results.first.report.id,
          results.last.report.id,
        ]);
        expect(h.api.calls[1], h.api.calls[0]);
        expect(h.api.accepted, hasLength(2));
        expect(h.queue.pendingCount, 0);
        expect(h.queue.history, hasLength(2));
        expect(h.queue.lastError, isNull);
      },
    );
  }
}

class _Harness {
  _Harness(this.tester, {this.storageReady}) {
    services = PlaytestServices(
      api: api,
      storage: () async =>
          storageReady == null ? storage : await storageReady!.future,
    );
  }
  final WidgetTester tester;
  final Completer<ResultStorage>? storageReady;
  final storage = _DelayedStorage();
  final api = _DelayedApi();
  late final PlaytestServices services;
  late ResultQueue queue;
  bool _closed = false;

  Future<void> open(List<PendingCompletion> results) async {
    await storage.save(0, results);
    services.restore();
    queue = await services.queue();
    await tester.pump();
  }

  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    services.dispose();
    if (!api.firstReply.isCompleted) api.firstReply.complete();
    final opening = storageReady;
    if (opening != null && !opening.isCompleted) opening.complete(storage);
    final write = storage.gate;
    if (write != null && !write.isCompleted) write.complete();
    await tester.pump();
  }
}

class _DelayedApi extends WidgetApi {
  final firstReply = Completer<void>();
  final calls =
      <({String id, String session, String token, String canonical})>[];
  bool holdFirst = true;
  int active = 0, peak = 0;
  @override
  Future<ResultReceipt> report(
    String sessionId,
    String token,
    PlaytestReport report,
  ) async {
    calls.add((
      id: report.id,
      session: sessionId,
      token: token,
      canonical: report.canonical,
    ));
    active++;
    if (active > peak) peak = active;
    try {
      if (holdFirst && calls.length == 1) await firstReply.future;
      return await super.report(sessionId, token, report);
    } finally {
      active--;
    }
  }
}

class _DelayedStorage extends MemoryStorage {
  Completer<void>? gate;
  Completer<void> delayNextSave() => gate = Completer<void>();
  @override
  Future<ResultQueueState> save(
    int expectedGeneration,
    List<PendingCompletion> entries, {
    List<CompletionRecord>? history,
  }) async {
    final current = gate;
    if (current != null) {
      await current.future;
      gate = null;
    }
    return super.save(expectedGeneration, entries, history: history);
  }
}
