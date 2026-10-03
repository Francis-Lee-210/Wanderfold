import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/main.dart';

import 'support/sensor_capture.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets('renders the Swaybound entrance', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await tester.pumpWidget(
      const RepaintBoundary(key: sensorCaptureKey, child: SwayboundApp()),
    );

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(find.text('A WORLD IN YOUR HANDS'), findsOneWidget);
    expect(find.text('Swaybound'), findsOneWidget);
    expect(find.text('Begin · The first fold'), findsOneWidget);
    expect(find.text('Play official levels'), findsOneWidget);
    expect(find.text('Published stages'), findsOneWidget);
    expect(find.text('Settings'), findsOneWidget);
    expect(find.text('Enter workshop playtest'), findsOneWidget);
    expect(find.text('Built-in workshop sample'), findsNothing);
    expect(find.text('Included offline demo.'), findsNothing);
    expect(find.text('Flutter Demo Home Page'), findsNothing);
    final workshopHelp = find.text(
      'Scan a QR code or enter a test code from the Web editor.',
    );
    await tester.ensureVisible(workshopHelp);
    await tester.pumpAndSettle();
    await captureSensorGame(tester, 'home-workshop-entries');

    tester.view.physicalSize = const Size(568, 320);
    tester.platformDispatcher.textScaleFactorTestValue = 1.8;
    await tester.pumpAndSettle();
    await tester.ensureVisible(workshopHelp);
    await tester.pumpAndSettle();
    await captureSensorGame(tester, 'home-workshop-entries-large-text');
  });

  testWidgets(
    'opens and exits the debug movement test room',
    (WidgetTester tester) async {
      await tester.pumpWidget(const SwayboundApp());

      // Debug tools may sit below the fold on short landscape windows.
      await tester.ensureVisible(find.text('Open Movement Test Room'));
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
      expect(find.text('Swaybound'), findsOneWidget);
    },
    variant: TargetPlatformVariant({
      TargetPlatform.android,
      TargetPlatform.iOS,
    }),
  );
}
