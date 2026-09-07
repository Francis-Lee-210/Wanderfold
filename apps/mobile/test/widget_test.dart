import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/main.dart';

void main() {
  testWidgets('renders the Mobile foundation shell', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JournalocracyApp());

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(find.text('TEAM JOURNALOCRACY'), findsOneWidget);
    expect(find.text('Journalocracy Mobile'), findsOneWidget);
    expect(
      find.text('Flutter foundation is ready for future gameplay work.'),
      findsOneWidget,
    );
    expect(find.text('Flutter Demo Home Page'), findsNothing);
  });

  testWidgets(
    'opens and exits the debug movement test room',
    (WidgetTester tester) async {
      await tester.pumpWidget(const JournalocracyApp());

      await tester.tap(find.text('Open Movement Test Room'));
      // Push the route, then render its contents without a fixed time delay.
      await tester.pump();
      await tester.pump();
      expect(find.text('MOVEMENT TEST ROOM'), findsOneWidget);

      // iOS slides the exit control in from off-screen. Wait for the route,
      // not the continuous game ticker. The frame cap makes failures bounded.
      final route = ModalRoute.of(
        tester.element(find.text('MOVEMENT TEST ROOM')),
      )!;
      for (
        var frame = 0;
        frame < 120 && route.animation!.status != AnimationStatus.completed;
        frame++
      ) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(route.animation!.status, AnimationStatus.completed);
      expect(find.byTooltip('Exit test room').hitTestable(), findsOneWidget);
      await tester.tap(find.byTooltip('Exit test room'));
      await tester.pumpAndSettle();
      expect(find.text('Journalocracy Mobile'), findsOneWidget);
    },
    variant: TargetPlatformVariant({
      TargetPlatform.android,
      TargetPlatform.iOS,
    }),
  );
}
