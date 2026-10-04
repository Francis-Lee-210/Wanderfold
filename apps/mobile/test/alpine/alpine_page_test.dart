import '../support/game_audio.dart' show CaptureCueProbe;
import '../support/touch_controls.dart';

import 'dart:async';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_page.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/sensor_capture.dart'
    show loadSensorCaptureFonts, sensorCaptureBuilder;
import 'authored_route_test.dart' show loadStage;

class _DelayedStopDevice extends FakeDevice {
  Completer<void>? stopGate;
  @override
  Future<void> stop() async {
    await super.stop();
    await stopGate?.future;
  }
}

void main() {
  setUpAll(loadSensorCaptureFonts);
  for (final pauseDuringHandoff in [false, true]) {
    testWidgets(
      'region handoff has no pause menu; background wins=$pauseDuringHandoff',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final device = _DelayedStopDevice();
        final c =
            AlpineController(
                stage: (await tester.runAsync(loadStage))!,
                capture: CavernCapture(
                  author: true,
                  device: device,
                  feedbackFactory: CaptureCueProbe.new,
                ),
                saveCheckpoint: (_) async => true,
                onCompleted: (_) {},
              )
              ..preferences = const PlayerPreferences(
                music: false,
                soundEffects: false,
              );
        await tester.runAsync(c.initialize);
        await tester.pumpWidget(MaterialApp(home: AlpinePage(controller: c)));
        await tester.tap(find.text('Continue'));
        await tester.pump();
        device.stopGate = Completer<void>();
        final goal = c.run.section.document.entities.singleWhere(
          (e) => e.kind == ComponentKind.goal,
        );
        c.run.world.placeAtSafeSupport(
          x: (goal.x + .5) * 32,
          feet: (goal.y + 1) * 32,
        );
        c.step(PlayerInputFrame.idle);
        await tester.pump();
        expect(c.run.sectionIndex, 1);
        expect(c.busy, true);
        expect(c.run.paused, false);
        expect(find.text('Take a breath'), findsNothing);
        if (pauseDuringHandoff) {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.inactive,
          );
          await tester.pump();
          expect(find.text('Take a breath'), findsOneWidget);
        }
        device.stopGate!.complete();
        // Decode real image codecs in runAsync; fake widget time cannot finish
        // engine image I/O. Then pump the capture handover's fake microtasks.
        if (!pauseDuringHandoff) await tester.runAsync(c.initialize);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 30));
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.resumed,
        );
        await tester.pump();
        expect(c.busy, false);
        expect(c.run.paused, pauseDuringHandoff);
        expect(
          find.text('Take a breath'),
          pauseDuringHandoff ? findsOneWidget : findsNothing,
        );
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        await tester.pump();
      },
    );
  }
  for (final size in [const Size(844, 390), const Size(667, 375)]) {
    testWidgets('shared menus and climb controls remain usable at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!;
      final c = AlpineController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      final section = size.width == 844 ? 4 : 3;
      c.run.inspectSection(section);
      await tester.runAsync(c.initialize);
      c.run.world.placeAtSafeSupport(
        x: section == 4 ? 304 : 592,
        feet: section == 4 ? 1856 : 832,
      );
      final boundaryKey = GlobalKey();
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: RepaintBoundary(
            key: boundaryKey,
            child: AlpinePage(controller: c),
          ),
        ),
      );
      await tester.pump();
      expect(find.byType(LevelHud), findsOneWidget);
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(c.run.paused, false);
      expect(find.text('CLIMB UP'), findsNothing);
      expect(find.text('CLIMB DOWN'), findsNothing);
      final before = c.run.player.y;
      final climbing = await startJoystick(tester, dx: 0, dy: -24);
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      if (section == 4) {
        expect(c.run.player.y, lessThan(before));
      } else {
        expect(c.run.world.alpine!.climbing, false);
        expect(
          c.run.player.y,
          greaterThanOrEqualTo(before),
          reason: 'Up is not a slope movement control',
        );
      }
      await climbing.up();
      final dir = Platform.environment['ALPINE_CAPTURE_DIR'];
      if (dir != null) {
        await tester.runAsync(() async {
          final boundary =
              boundaryKey.currentContext!.findRenderObject()!
                  as RenderRepaintBoundary;
          final image = await boundary.toImage();
          final bytes = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!.buffer.asUint8List();
          await Directory(dir).create(recursive: true);
          await File(
            '$dir/${section == 4 ? 'cliff' : 'upper'}-ui-${size.width.toInt()}.png',
          ).writeAsBytes(bytes);
          image.dispose();
        });
      }
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      final tick = c.run.ticks;
      await tester.pump(const Duration(seconds: 1));
      expect(c.run.ticks, tick);
      expect(c.run.paused, true);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
