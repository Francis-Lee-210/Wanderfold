import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (final platform in [TargetPlatform.iOS, TargetPlatform.android]) {
    for (final orientation in [1, 3]) {
      test(
        'sign and cleared-stone gestures cross all six slides on ${platform.name}, orientation $orientation',
        () async {
          debugDefaultTargetPlatformOverride = platform;
          addTearDown(() => debugDefaultTargetPlatformOverride = null);
          final stage = await fixture.load();
          var checked = 0;
          for (final section in stage.sections.where((s) => !s.ferry)) {
            for (final zone in section.document.entities.where(
              (e) => e.kind == ComponentKind.slideZone,
            )) {
              for (final approach in [
                'sign',
                if (section.id == 'depths' && zone.x == 84) 'cleared-stone',
              ]) {
                final arch = section.document.entities
                    .where(
                      (e) =>
                          e.kind == ComponentKind.lowArch &&
                          e.x >= zone.x &&
                          e.x < zone.x + zone.width,
                    )
                    .firstOrNull;
                final device = FakeDevice();
                final capture = CavernCapture(
                  device: device,
                  clockUs: () => device.time,
                )..audible = false;
                addTearDown(capture.close);
                final microphone = section.zone != 'pasture';
                await capture.start(
                  microphone: microphone,
                  tilt: true,
                  rotation: microphone,
                );
                final controller = GlowwormController(
                  stage: stage,
                  capture: capture,
                  saveCheckpoint: (_) async => true,
                  onCompleted: (_) {},
                )..preferences = const PlayerPreferences(haptics: false);
                addTearDown(controller.close);
                final run = controller.run;
                run.inspectSection(stage.sections.indexOf(section));
                run.ticks = 12000; // Prior regions use the whole-stage clock.
                run.setPaused(false);
                final world = run.world;
                // Test the painted sign and the removed depths stone, both
                // inside the existing slide approach. No trigger geometry changed.
                var floor = zone.y;
                final document = section.document;
                while (document.terrain[floor * document.width + zone.x] ==
                    TerrainKind.empty) {
                  floor++;
                }
                world.placeAtSafeSupport(
                  x: approach == 'sign' ? zone.x * 32.0 - 18 : 82.5 * 32,
                  feet: floor * 32.0,
                );
                var samples = 0;
                void emit(SensorReadingKind kind, List<double> values) {
                  device.controller.add(
                    SensorReading(
                      session: device.session,
                      kind: kind,
                      timestampUs: 1000000 + device.time,
                      values: values,
                      quarterTurns: orientation,
                    ),
                  );
                }

                void step(double degrees, {double move = 0}) {
                  device.time += 25000;
                  final radians = degrees * math.pi / 180;
                  emit(SensorReadingKind.gravity, [
                    // Also cover a comfortably raised phone, not only a flat table.
                    orientation == 1 ? 0 : math.cos(radians) * .8,
                    math.sin(radians) * (orientation == 1 ? 1 : -1),
                    -math.cos(radians) * (orientation == 1 ? 1 : .6),
                  ]);
                  emit(SensorReadingKind.rotationRate, [0, 0, 0]);
                  emit(SensorReadingKind.attitude, [
                    0,
                    0,
                    math.sin(radians / 2),
                    math.cos(radians / 2),
                  ]);
                  if (++samples % 2 == 0 && microphone) {
                    emit(SensorReadingKind.audioFeatures, [.001, 0, 0, 0]);
                  }
                  for (var i = 0; i < 3; i++) {
                    controller.step(PlayerInputFrame(horizontal: move));
                  }
                }

                for (var i = 0; i < 130; i++) {
                  step(0);
                }
                if (microphone) expect(capture.calibratingSound, isFalse);
                expect(
                  capture.session.signal(ChannelSource.tiltX).state,
                  SensorSignalState.ready,
                );
                var slid = false;
                final obstacle =
                    arch ??
                    document.entities.singleWhere(
                      (e) =>
                          e.kind == ComponentKind.slope &&
                          e.x >= zone.x &&
                          e.x < zone.x + zone.width,
                    );
                final exit = (obstacle.x + obstacle.width) * 32.0 + 32;
                for (var i = 0; i < 240 && world.player.x < exit; i++) {
                  step(15, move: 1);
                  slid |= world.cavern!.sliding;
                }
                expect(
                  slid,
                  isTrue,
                  reason: '${section.zone}/${zone.id}/$approach',
                );
                expect(
                  world.player.x,
                  greaterThanOrEqualTo(exit),
                  reason: '${section.zone}/${zone.id}/$approach',
                );
                expect(
                  world.deaths,
                  0,
                  reason: '${section.zone}/${zone.id}/$approach',
                );
                expect(device.starts, 1);
                expect(capture.session.running, isTrue);
                await controller.close();
                checked++;
              }
            }
          }
          expect(checked, 7);
        },
      );
    }
  }

  test(
    'unavailable tilt cannot arm a slide or carry readiness through a pause',
    () async {
      final stage = await fixture.load();
      for (final invalid in [
        'missing',
        'stale',
        'future',
        'calibrating',
        'excluded',
        'targeted',
      ]) {
        final world = LevelSimulation.fromV2(stage.sections[1].document);
        final zone = world.cavern!.of(ComponentKind.slideZone).first;
        world.placeAtSafeSupport(x: (zone.x + 2) * 32.0, feet: 768);
        final tick = world.ticks + 1;
        final frame = invalid == 'missing'
            ? WorldInputFrame.empty
            : WorldInputFrame(
                {
                  ChannelSource.tiltX: WorldSample(
                    value: 0,
                    tick: invalid == 'future' ? tick + 100 : tick,
                    readiness: invalid == 'calibrating'
                        ? InputReadiness.calibrating
                        : InputReadiness.ready,
                    origin: WorldInputOrigin.native,
                  ),
                },
                targets: invalid == 'targeted'
                    ? {ChannelSource.tiltX: 'another-zone'}
                    : {},
                excludedEntityIds: invalid == 'excluded' ? {zone.id} : {},
              );
        if (invalid == 'stale') {
          for (var i = 0; i < 65; i++) {
            world.step(PlayerInputFrame.idle);
          }
        }
        world.step(PlayerInputFrame.idle, worldInput: frame);
        void hold(int value, int steps) {
          for (var i = 0; i < steps; i++) {
            world.step(
              PlayerInputFrame.idle,
              worldInput: fixture.signal(world.ticks + 1, tilt: value),
            );
          }
        }

        hold(900, 30);
        expect(world.cavern!.sliding, isFalse, reason: invalid);
        hold(0, 1);
        hold(900, 30);
        expect(world.cavern!.sliding, isTrue, reason: invalid);
        world.setPaused(true);
        world.setPaused(false);
        hold(900, 30);
        expect(world.cavern!.sliding, isFalse, reason: '$invalid after pause');
        hold(0, 1);
        hold(900, 30);
        expect(
          world.cavern!.sliding,
          isTrue,
          reason: '$invalid after fresh gesture',
        );
      }
    },
  );
}
