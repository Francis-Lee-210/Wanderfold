import 'support/touch_controls.dart';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/main.dart';
import 'package:journalocracy_mobile/presentation/wanderfold_home_scene.dart';

import 'support/sensor_capture.dart';
import 'support/visual_capture.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets('renders the Wanderfold entrance', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    if (captureWanderfold) await loadCaptureFonts(tester);
    await tester.pumpWidget(
      const RepaintBoundary(key: sensorCaptureKey, child: SwayboundApp()),
    );

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(controlSemantics('Wanderfold'), findsOneWidget);
    for (final label in [
      'Play Official Levels',
      'Workshop',
      'Settings',
      'More',
    ]) {
      expect(find.text(label), findsOneWidget);
    }
    expect(find.byType(Scrollable), findsNothing);
    await tester.pumpAndSettle();
    if (captureWanderfold) {
      final traveller = find.byWidgetPredicate(
        (w) => w is CustomPaint && w.painter is HomeTravellerPainter,
      );
      for (var frame = 0; frame < 30 && traveller.evaluate().isEmpty; frame++) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 100)),
        );
        await tester.pump();
      }
      expect(traveller, findsOneWidget);
      await tester.pumpAndSettle();
    }
    await captureSensorGame(tester, 'home-workshop-entries');

    tester.view.physicalSize = const Size(568, 320);
    tester.platformDispatcher.textScaleFactorTestValue = 1.8;
    await tester.pumpAndSettle();
    await tester.pumpAndSettle();
    await captureSensorGame(tester, 'home-workshop-entries-large-text');

    await tester.tap(find.text('Workshop'));
    await tester.pumpAndSettle();
    expect(find.text('Published stages'), findsOneWidget);
    expect(find.text('Enter workshop playtest'), findsOneWidget);
    expect(find.text('Built-in workshop sample'), findsNothing);
    expect(find.text('Included offline demo.'), findsNothing);
    await captureSensorGame(
      tester,
      'workshop-without-bundled-sample-large-text',
    );
    tester.view.physicalSize = const Size(844, 390);
    tester.platformDispatcher.textScaleFactorTestValue = 1;
    await tester.pumpAndSettle();
    await captureSensorGame(tester, 'workshop-without-bundled-sample');
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(controlSemantics('Wanderfold'), findsOneWidget);
  });

  testWidgets(
    'opens and exits the debug movement test room',
    (WidgetTester tester) async {
      await tester.pumpWidget(const SwayboundApp());

      await tester.tap(find.text('More'));
      await tester.pumpAndSettle();
      // Debug tools live in the retained secondary menu.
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
      expect(find.text('More'), findsOneWidget);
      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(controlSemantics('Wanderfold'), findsOneWidget);
    },
    variant: TargetPlatformVariant({
      TargetPlatform.android,
      TargetPlatform.iOS,
    }),
  );
}
