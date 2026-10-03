import '../support/game_audio.dart' show CaptureCueProbe;
import '../support/touch_controls.dart';

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_page.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/sensor_gameplay_hint.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;
import '../campaign/campaign_widget_test.dart' show routeFrames, tapText;
import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../support/sensor_capture.dart';

import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;

class _SlowStopDevice extends FakeDevice {
  Completer<void>? stopGate;
  @override
  Future<void> stop() async {
    await super.stop();
    await stopGate?.future;
  }
}

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'native sound preparation shows two quiet seconds before either light can trigger',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(fixture.load))!;
      final device = FakeDevice();
      final c = GlowwormController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          device: device,
          clockUs: () => device.time,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(chapterCues: true),
      );
      c.run.inspectSection(1);
      c.run.world.placeAtSafeSupport(x: 54 * 32, feet: 768);
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: GlowwormPage(
            stage: stage,
            controller: c,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      await tester.tap(find.text('Continue'));
      await tester.pump();
      final heldAt = c.run.ticks;
      Future<void> sample(double rms) async {
        device.emit(SensorReadingKind.gravity, [0, 0, -1]);
        device.emit(SensorReadingKind.attitude, [0, 0, 0, 1]);
        device.emit(SensorReadingKind.audioFeatures, [rms, 0, 220, 1]);
        await tester.pump(const Duration(milliseconds: 50));
        device.time += 50000;
      }

      await sample(.001);
      expect(find.text('Stay quiet for 2 s'), findsOneWidget);
      await captureSensorGame(tester, 'quiet-calibration');
      for (var i = 1; i < 30; i++) {
        await sample(.001);
      }
      expect(find.text('Stay quiet for 1 s'), findsOneWidget);
      expect(c.run.ticks, heldAt);
      expect(c.run.world.cavern!.lampSeconds, 0);
      expect(c.run.world.cavern!.swarms.every((s) => s.remaining == 0), true);
      for (var i = 30; i <= 40; i++) {
        await sample(.001);
      }
      expect(c.preparingSound, false);
      expect(find.text('Make a short sound to light the way.'), findsOneWidget);
      await sample(.025);
      await sample(.025);
      expect(c.run.world.cavern!.lampSeconds, greaterThan(0));
      expect(c.run.world.cavern!.swarms.any((s) => s.remaining > 0), true);
      expect(
        tester.widget<SensorGameplayHint>(find.byType(SensorGameplayHint)).icon,
        Icons.mic_none,
      );
      final slide = c.run.section.document.entities.firstWhere(
        (e) => e.kind == ComponentKind.slideZone,
      );
      c.run.world.placeAtSafeSupport(x: (slide.x + 2) * 32.0, feet: 768);
      await sample(.001);
      expect(
        tester.widget<SensorGameplayHint>(find.byType(SensorGameplayHint)).icon,
        Icons.screen_rotation,
      );
      expect(find.text('Level, then tilt to slide.'), findsOneWidget);
      await captureSensorGame(tester, 'slide-context-and-flat-hud');
      await c.pause(save: false);
      await c.resume();
      await sample(.001);
      expect(c.preparingSound, true);
      expect(find.text('Stay quiet for 2 s'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets(
    'menus share settings, retain pause after backgrounding and confirm failed-save exit',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(fixture.load))!;
      var saveSucceeds = true;
      Completer<void>? pendingSave;
      final c = GlowwormController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        saveCheckpoint: (_) async {
          await pendingSave?.future;
          return saveSucceeds;
        },
        onCompleted: (_) {},
      );
      final prefs = PreferencesController(
        storage: () async => MemoryPreferencesStorage()
          ..value = const PlayerPreferences(music: false, soundEffects: false),
      );
      await prefs.load();
      addTearDown(prefs.dispose);
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(chapterCues: true),
      );
      await tester.pumpWidget(
        PreferencesScope(
          controller: prefs,
          child: MaterialApp(
            theme: ThemeData(
              colorScheme: ColorScheme.fromSeed(
                seedColor: PaperPalette.moss,
                primary: PaperPalette.ink,
                surface: PaperPalette.paper,
                secondary: PaperPalette.light,
              ),
              useMaterial3: true,
            ),
            builder: sensorCaptureBuilder,
            home: Builder(
              builder: (context) => Scaffold(
                body: TextButton(
                  onPressed: () => Navigator.push<void>(
                    context,
                    MaterialPageRoute(
                      builder: (_) => GlowwormPage(
                        stage: stage,
                        controller: c,
                        saveCheckpoint: (_) async => saveSucceeds,
                        onCompleted: (_) {},
                      ),
                    ),
                  ),
                  child: const Text('Journey fixture'),
                ),
              ),
            ),
          ),
        ),
      );
      await tapText(tester, 'Journey fixture');
      final continueButton = find.widgetWithText(FilledButton, 'Continue');
      final menuPosition = tester.getRect(continueButton);
      pendingSave = Completer<void>();
      final saving = c.persist();
      await tester.pump();
      expect(c.saving, true);
      expect(find.text('Preparing…'), findsNothing);
      expect(tester.getRect(continueButton), menuPosition);
      expect(tester.widget<FilledButton>(continueButton).onPressed, isNotNull);
      pendingSave.complete();
      await saving;
      pendingSave = null;
      await tester.pump();
      expect(tester.getRect(continueButton), menuPosition);
      await captureSensorGame(tester, 'glowworm-pause-menu');
      await tapText(tester, 'Stage guide');
      expect(find.textContaining('Outside the cave:'), findsOneWidget);
      await tapText(tester, 'Back to pause');
      await tapText(tester, 'Settings');
      expect(c.run.paused, true);
      await tester.pageBack();
      await routeFrames(tester);
      await tapText(tester, 'Continue');
      expect(c.run.paused, false);
      expect(find.byType(LevelHud), findsOneWidget);
      expect(find.byType(SensorGameplayHint), findsOneWidget);
      await captureSensorGame(tester, 'glowworm-game-hud');
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(c.run.paused, true);
      await tapText(tester, 'Restart options');
      expect(find.text('No checkpoint reached yet.'), findsOneWidget);
      await tapText(tester, 'Back to pause');
      saveSucceeds = false;
      await tapText(tester, 'Return to journey');
      expect(find.text('Retry saving checkpoint'), findsOneWidget);
      await tapText(tester, 'Leave without saving');
      expect(find.text('Leave without saving?'), findsOneWidget);
      await tapText(tester, 'Back to pause');
      expect(find.text('Leave this level?'), findsOneWidget);
      saveSucceeds = true;
      await tapText(tester, 'Retry saving checkpoint');
      expect(find.text('Journey fixture'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets(
    'entering the river through the real region exit keeps a playable page',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(fixture.load))!;
      final device = _SlowStopDevice();
      final c = GlowwormController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: device,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(chapterCues: true),
      );
      c.run.inspectSection(2);
      c.run.world.placeAtSafeSupport(x: 330 * 32, feet: 768);
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPage(
            stage: stage,
            controller: c,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(c.run.paused, false);
      // Delay only the region handoff, after initial audio ownership settles.
      device.stopGate = Completer<void>();
      c.run.world.placeAtSafeSupport(x: 333 * 32, feet: 768);
      for (var i = 0; i < 25; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(c.run.sectionIndex, 3);
      expect(c.run.ferryPhase, FerryPhase.approach);
      expect(c.reconfiguring, true);
      expect(c.run.paused, false);
      expect(
        find.text('Take a breath'),
        findsNothing,
        reason: 'Automatic capture changes must not flash the pause menu.',
      );
      device.stopGate!.complete();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 150));
      expect(c.reconfiguring, false);
      expect(c.run.paused, false);
      expect(tester.takeException(), isNull);
      expect(movementStick, findsOneWidget);
      final right = await startJoystick(tester);
      for (var i = 0; i < 100; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      await right.up();
      expect(c.run.ferryPhase, FerryPhase.manual);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );

  testWidgets(
    'diagnostics default to full light, can restore darkness and inspect sections',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final stage = (await tester.runAsync(fixture.load))!;
      final c = GlowwormController(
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
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(chapterCues: true),
      );
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPage(
            stage: stage,
            controller: c,
            diagnostics: true,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      GouacheScene scene() => tester
          .widgetList<CustomPaint>(find.byType(CustomPaint))
          .map((w) => w.painter)
          .whereType<GouacheScene>()
          .single;
      expect(scene().inspectionLighting, true);
      await tester.ensureVisible(find.text('Full cave lighting · test only'));
      await tester.tap(find.text('Full cave lighting · test only'));
      await tester.pump();
      expect(scene().inspectionLighting, false);
      await tester.ensureVisible(find.text('Full cave lighting · test only'));
      await tester.tap(find.text('Full cave lighting · test only'));
      await tester.pump();
      expect(scene().inspectionLighting, true);
      final selector = find.byType(DropdownButton<int>);
      await tester.ensureVisible(selector);
      await tester.tap(selector);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      await tester.tap(find.text('2. The cave entrance').last);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      expect(c.run.sectionIndex, 1);
      expect(c.run.paused, true);
      expect(c.run.snapshot(), isNull);
      expect(c.run.completed, false);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets('docked ferry restores touch controls and player walks ashore', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final stage = (await tester.runAsync(fixture.load))!;
    final saved = (await tester.runAsync(
      () => fixture.rest(stage, 3, scenic: 3),
    ))!;
    final c = GlowwormController(
      stage: stage,
      checkpoint: saved,
      capture: CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        author: true,
        device: FakeDevice(),
      ),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    c.preferences = const PlayerPreferences(music: false, soundEffects: false);
    c.assets = await tester.runAsync(
      () => GouacheAssets.load(chapterCues: true),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: GlowwormPage(
          stage: stage,
          controller: c,
          saveCheckpoint: (_) async => true,
          onCompleted: (_) {},
        ),
      ),
    );
    await tester.tap(find.text('Continue'));
    await tester.pump();
    await tester.pump();
    expect(c.run.ferryPhase, FerryPhase.shore);
    expect(c.run.boatX + 90, lessThan(117 * 32));
    expect(c.run.player.x, lessThan(117 * 32));
    expect(movementStick, findsOneWidget);
    expect(controlSemantics('JUMP'), findsOneWidget);
    final finger = await startJoystick(tester);
    for (var i = 0; i < 240 && !c.run.completed; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    await finger.up();
    expect(c.run.player.x, greaterThan(117 * 32));
    expect(c.run.completed, true);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });
  for (final size in [
    const Size(568, 320),
    const Size(844, 390),
    const Size(390, 844),
  ]) {
    testWidgets('production controls pause and clear held input at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final stage = (await tester.runAsync(fixture.load))!;
      final c = GlowwormController(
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
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(chapterCues: true),
      );
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPage(
            stage: stage,
            controller: c,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      expect(find.text('Full cave lighting · test only'), findsNothing);
      expect(
        tester
            .widgetList<CustomPaint>(find.byType(CustomPaint))
            .map((w) => w.painter)
            .whereType<GouacheScene>()
            .single
            .inspectionLighting,
        false,
      );
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump();
      final start = c.run.player.x;
      final finger = await startJoystick(tester);
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(c.run.player.x, greaterThan(start));
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      expect(c.run.paused, true);
      await finger.up();
      final stopped = c.run.player.x;
      await tester.tap(find.text('Continue'));
      await tester.pump();
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      // Some grounded deceleration is physical; a held control must not survive.
      expect(c.run.player.x - stopped, lessThan(25));
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
