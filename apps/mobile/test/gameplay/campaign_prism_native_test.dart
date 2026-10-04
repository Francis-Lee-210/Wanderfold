import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/sensors/sensor_session.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../sensors/sensor_session_test.dart' show FakeDevice;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    test(
      'all official prisms hold their native target and lock on ${platform.name}',
      () async {
        debugDefaultTargetPlatformOverride = platform;
        addTearDown(() => debugDefaultTargetPlatformOverride = null);
        final library = await CampaignLibrary.bundled(
          bundle: CampaignFileBundle(),
        );
        var checked = 0;
        for (final level in library.levels) {
          final documents = <LevelDocumentV2>[
            if (level.sectioned != null)
              ...level.sectioned!.sections.map((s) => s.document)
            else if (level.alpine != null)
              ...level.alpine!.sections.map((s) => s.document)
            else if (level.roundDoor != null)
              ...level.roundDoor!.sections.map((s) => s.document)
            else
              level.document,
          ];
          for (final document in documents) {
            for (final prism in document.entities.where(
              (e) => e.kind == ComponentKind.prismBridge,
            )) {
              final device = FakeDevice();
              final capture = level.chapter == 5
                  ? (CavernCapture(device: device, clockUs: () => device.time)
                      ..audible = false)
                  : null;
              final session =
                  capture?.session ??
                  SensorSession(
                    device: device,
                    origin: WorldInputOrigin.native,
                    rotationRangeDegrees: 180,
                    clockUs: () => device.time,
                  );
              if (capture != null) {
                await capture.start(
                  microphone: false,
                  tilt: true,
                  rotation: true,
                );
              } else {
                await session.start([ChannelSource.relativeRotation]);
              }
              final world = LevelSimulation.fromV2(document);
              final area = prism.activation!;
              world.placeAtSafeSupport(
                x: (area.x + area.width / 2) * 32,
                feet: (area.y + area.height) * 32.0,
              );
              world.setPaused(false);
              void sample(double degrees) {
                device.time += 20000;
                final time = device.time;
                // Android physical sensors can arrive newer than the fused
                // attitude callback; iOS keeps its existing ordered path.
                final lag = platform == TargetPlatform.android ? 8000 : 0;
                device.emit(SensorReadingKind.gravity, [0, 0, -1]);
                device.emit(SensorReadingKind.rotationRate, [
                  0,
                  0,
                  0,
                ], at: time - lag ~/ 2);
                final half = degrees * math.pi / 360;
                device.emit(SensorReadingKind.attitude, [
                  0,
                  0,
                  math.sin(half),
                  math.cos(half),
                ], at: time - lag);
                for (var i = 0; i < 2; i++) {
                  world.step(
                    PlayerInputFrame.idle,
                    worldInput: session.takeFrame(world.ticks + 1),
                  );
                }
              }

              for (var i = 0; i < 50; i++) {
                sample(0);
              }
              for (var i = 0; i < 90; i++) {
                sample(prism.integer('target') * 180 / 1000);
                expect(
                  session.signal(ChannelSource.relativeRotation).state,
                  SensorSignalState.ready,
                  reason: '${level.id}/${prism.id}',
                );
              }
              expect(
                world.mechanisms!.view(prism.id).locked,
                true,
                reason: '${level.id}/${prism.id}',
              );
              expect(world.deaths, 0);
              checked++;
              if (capture != null) {
                await capture.close();
              } else {
                await session.close();
              }
            }
          }
        }
        expect(checked, 8);
      },
    );
  }
}
