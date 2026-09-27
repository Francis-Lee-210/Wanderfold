import 'package:flutter_test/flutter_test.dart';

Future<void> confirmFullRestart(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  await tester.ensureVisible(find.text('Restart entire level'));
  await tester.tap(find.text('Restart entire level'));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
}

Future<void> confirmLeaveLevel(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  await tester.ensureVisible(find.text('Leave level'));
  await tester.tap(find.text('Leave level'));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 300));
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump();
}
