import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/services.dart';

import 'playtest_page_test.dart' show WidgetApi;
import 'result_queue_test.dart' show MemoryStorage, pending;

void main() {
  testWidgets(
    'one app queue retries with backoff, pauses scheduling in background and resumes identical reports',
    (tester) async {
      final storage = MemoryStorage();
      await storage.save(0, [pending()]);
      final api = WidgetApi()..loseReply = true;
      var opens = 0;
      final services = PlaytestServices(
        api: api,
        storage: () async {
          opens++;
          return storage;
        },
      );
      addTearDown(services.dispose);
      services.restore();
      final queues = await Future.wait([services.queue(), services.queue()]);
      expect(queues.first, same(queues.last));
      await tester.pump();
      expect(opens, 1);
      expect(api.reports, 1);
      api.loseReply = true;
      await tester.pump(const Duration(seconds: 4));
      expect(api.reports, 1);
      await tester.pump(const Duration(seconds: 1));
      expect(api.reports, 2);
      services.setForeground(false);
      await tester.pump(const Duration(seconds: 60));
      expect(api.reports, 2);
      services.setForeground(true);
      await tester.pump();
      for (var frame = 0; frame < 10 && queues.first.sending; frame++) {
        await tester.pump();
      }
      expect(queues.first.sending, false);
      expect(queues.first.lastError, isNull);
      expect(api.reports, 3);
      expect(api.accepted, hasLength(1));
      expect(queues.first.pendingCount, 0);
    },
  );
  testWidgets(
    'an initial storage failure remains retryable without preventing bundled play',
    (tester) async {
      var fail = true;
      final services = PlaytestServices(
        api: WidgetApi(),
        storage: () async {
          if (fail) throw StateError('Storage unavailable');
          return MemoryStorage();
        },
      );
      addTearDown(services.dispose);
      services.restore();
      await tester.pump();
      fail = false;
      expect((await services.queue()).pendingCount, 0);
    },
  );
}
