import 'dart:io';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/completion_record.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';
import 'package:journalocracy_mobile/public_play/result_queue.dart';
import 'package:journalocracy_mobile/public_play/result_storage.dart';

import 'support.dart';

void main() {
  test('lost acknowledgement survives restart and retries the exact immutable payload', () async {
    final disk = MemoryStorage(), api = RecordingApi()..errorStatus = 0;
    var queue = await PublicResultQueue.open(disk, api);
    final result = pending();
    await queue.enqueue(result);
    await queue.sendPending();
    expect(queue.pendingCount, 1);
    expect(queue.history, isEmpty);
    queue.dispose();
    queue = await PublicResultQueue.open(disk, api);
    addTearDown(queue.dispose);
    api.errorStatus = null;
    await queue.sendPending();
    expect(api.reports.map((r) => r.canonical).toSet(), {
      result.report.canonical,
    });
    expect(queue.pendingCount, 0);
    expect(queue.history.single.outcome, DeliveryOutcome.accepted);
    expect(
      jsonEncode(queue.history.single.toJson()),
      isNot(contains(result.grant.token)),
    );
    await queue.enqueue(result);
    expect(queue.pendingCount, 0);
  });
  test(
    'write-before-send and uncertain receipt writes preserve pending results',
    () async {
      final disk = MemoryStorage()..fail = true, api = RecordingApi();
      final queue = await PublicResultQueue.open(disk, api);
      addTearDown(queue.dispose);
      await expectLater(
        queue.enqueue(pending()),
        throwsA(isA<FileSystemException>()),
      );
      await queue.sendPending();
      expect(api.reports, isEmpty);
      disk.fail = false;
      await queue.enqueue(pending());
      api.afterReport = () => disk.fail = true;
      await queue.sendPending();
      expect(queue.pendingCount, 1);
      expect(queue.history, isEmpty);
      disk.fail = false;
      api.afterReport = null;
      await queue.sendPending();
      expect(queue.pendingCount, 0);
      expect(api.reports[0].canonical, api.reports[1].canonical);
    },
  );
  test('expiry and terminal rejection retain completion without credential; malformed ack stays pending', () async {
    for (final status in [401, 409, 410, 422]) {
      final api = RecordingApi()..errorStatus = status;
      final queue = await PublicResultQueue.open(MemoryStorage(), api);
      await queue.enqueue(pending());
      await queue.sendPending();
      expect(queue.pendingCount, 0);
      expect(
        queue.history.single.outcome,
        status == 410 ? DeliveryOutcome.expired : DeliveryOutcome.rejected,
      );
      expect(queue.history.single.report.canonical, pending().report.canonical);
      queue.dispose();
    }
    final api = RecordingApi()..invalidReceipt = true;
    final queue = await PublicResultQueue.open(MemoryStorage(), api);
    addTearDown(queue.dispose);
    await queue.enqueue(pending());
    await queue.sendPending();
    expect(queue.pendingCount, 1);
    final expired = PendingPublicResult(
      PublicGrant(
        id: entry().grant.id,
        token: entry().grant.token,
        createdAt: now.subtract(publicGrantLifetime),
        expiresAt: now,
      ),
      pending().report,
    );
    final expiredQueue = await PublicResultQueue.open(
      MemoryStorage(),
      RecordingApi(),
    );
    addTearDown(expiredQueue.dispose);
    await expiredQueue.enqueue(expired);
    await expiredQueue.sendPending();
    expect(expiredQueue.history.single.outcome, DeliveryOutcome.expired);
  });
  test('background pauses sends, duplicate ids fail closed, queue capacity bounds unsent results', () async {
    final api = RecordingApi(),
        queue = await PublicResultQueue.open(MemoryStorage(), api);
    addTearDown(queue.dispose);
    queue.setForeground(false);
    await queue.enqueue(pending());
    await queue.sendPending();
    expect(queue.pendingCount, 1);
    final changed = pending().report.toJson();
    changed['versionNumber'] = 3;
    await expectLater(
      queue.enqueue(
        PendingPublicResult(entry().grant, PublicReport.parse(changed)),
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
    for (var i = 1; i < 32; i++) {
      final row = fixture()['report'] as Map<String, dynamic>;
      row['completion']['clientResultId'] = newCompletionId();
      await queue.enqueue(
        PendingPublicResult(entry().grant, PublicReport.parse(row)),
      );
    }
    expect(queue.canRecord, isFalse);
    final row = fixture()['report'] as Map<String, dynamic>;
    row['completion']['clientResultId'] = newCompletionId();
    await expectLater(
      queue.enqueue(
        PendingPublicResult(entry().grant, PublicReport.parse(row)),
      ),
      throwsA(isA<PlaytestFormatException>()),
    );
    expect(api.reports, isEmpty);
    queue.setForeground(true);
    api.afterReport = () => queue.setForeground(false);
    await queue.sendPending();
    expect(api.reports, hasLength(1));
    expect(queue.pendingCount, 31);
  });
  test('two independent disk copies recover a corrupt latest write and reject stale writers', () async {
    final directory = await Directory.systemTemp.createTemp(
      'public-result-test-',
    );
    addTearDown(() => directory.delete(recursive: true));
    final disk = FilePublicResultStorage(directory);
    final one = await disk.save(0, [pending()], []);
    await disk.save(one.generation, [pending()], []);
    await File('${directory.path}/queue.0.json').writeAsString('{broken');
    expect((await disk.read()).generation, 1);
    expect(
      (await disk.read()).pending.single.report.canonical,
      pending().report.canonical,
    );
    await expectLater(
      disk.save(0, [], []),
      throwsA(isA<PlaytestFormatException>()),
    );
    await File('${directory.path}/queue.1.json').writeAsString('{broken');
    await expectLater(disk.read(), throwsA(isA<PlaytestFormatException>()));
    expect(
      await File('${directory.path}/queue.0.json').readAsString(),
      '{broken',
    );
  });
}
