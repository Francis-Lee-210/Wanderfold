import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_page.dart';
import 'package:journalocracy_mobile/gameplay/thumb_controls.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import '../support/sensor_capture.dart';
import '../support/touch_controls.dart';
import 'route_test.dart' show loadStage, zoneIndex;

class HeldRepairBundle extends CachingAssetBundle {
  final gate = Completer<void>();
  @override
  Future<ByteData> load(String key) async {
    if (key.startsWith('assets/art/round-door/') && key.endsWith('.png')) {
      await gate.future;
    }
    return rootBundle.load(key);
  }
}

void main() {
  setUpAll(loadSensorCaptureFonts);
  testWidgets(
    'missing terrain, hero and ledge sheets cannot erase the page or controls',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!;
      final c =
          RoundDoorController(
              stage: stage,
              capture: CavernCapture(
                feedbackFactory: CaptureCueProbe.new,
                author: true,
                device: FakeDevice(),
              ),
              audio: AudioProbe(),
              saveCheckpoint: (_) async => true,
              onCompleted: (_) {},
            )
            ..preferences = const PlayerPreferences(
              music: false,
              soundEffects: false,
            );
      c.run.inspectSection(zoneIndex(stage, 'companions'));
      c.run.world.placeAtSafeSupport(x: 1824, feet: 480);
      await tester.runAsync(c.initialize);
      final original = c.assets!;
      const omitted = {
        'terrain-props-v1',
        'basalt-crumble-v2',
        'hero-cloak-v1',
        'hero-motion-v2',
      };
      final bundle = HeldRepairBundle();
      // Remove decoded sheets to inject the old selective-load fault.
      for (final id in omitted) {
        original.images.remove(id)!.dispose();
      }
      // Reuse production metadata and retained images, while gating repair I/O.
      final damaged = (await tester.runAsync(
        () => GouacheAssets.load(
          root: 'assets/art/round-door',
          chapterCues: true,
          assetIds: {},
          bundle: bundle,
          maxDecodeWidth: 1024,
        ),
      ))!;
      for (final image in damaged.images.values) {
        image.dispose();
      }
      damaged.images.clear();
      damaged.images.addAll(original.images);
      original.images.clear();
      original.dispose();
      c.assets = damaged;
      final reports = <FlutterErrorDetails>[];
      final reportBefore = FlutterError.onError;
      FlutterError.onError = reports.add;
      try {
        await tester.pumpWidget(
          MaterialApp(
            builder: sensorCaptureBuilder,
            home: RoundDoorPage(controller: c),
          ),
        );
        await tester.tap(find.text('Continue'));
        await tester.pump();
        final start = c.run.player.x;
        final stick = await startJoystick(tester);
        for (var tick = 0; tick < 12; tick++) {
          await tester.pump(const Duration(milliseconds: 16));
        }
        expect(c.run.player.x, greaterThan(start));
        expect(find.byType(ThumbControls), findsOneWidget);
        expect(actionCircle, findsOneWidget);
        expect(damaged.missingImageIds, containsAll(omitted));
        expect(reports, hasLength(omitted.length));
        await captureSensorGame(tester, 'friends-crossing-recovery-pending');
        bundle.gate.complete();
        await tester.runAsync(() => damaged.pendingRecovery);
        await tester.pump();
        expect(damaged.images.keys, containsAll(omitted));
        expect(reports, hasLength(omitted.length));
        await captureSensorGame(tester, 'friends-crossing-recovered');
        await stick.up();
        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        expect(find.text('Take a breath'), findsOneWidget);
        await tester.tap(find.text('Continue'));
        await tester.pump();
        expect(find.byType(ThumbControls), findsOneWidget);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump();
      } finally {
        FlutterError.onError = reportBefore;
        if (!bundle.gate.isCompleted) bundle.gate.complete();
        await tester.runAsync(() => damaged.pendingRecovery);
        await c.close(save: false);
      }
      expect(tester.takeException(), isNull);
    },
  );
}
