import 'dart:math' as math;

import 'package:journalocracy_mobile/sensors/sensor_signal.dart';

import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_sound_features.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  test('upright stationary phone noise cannot become full right tilt', () {
    final detector = CavernTiltDetector();
    var time = 0;
    SensorSignal reading(double x, double z) => detector.ingest(
      SensorReading(
        session: 1,
        kind: SensorReadingKind.gravity,
        timestampUs: time += 20000,
        values: [x, -math.sqrt(1 - x * x - z * z), z],
      ),
      100,
    );
    for (var i = 0; i < 60; i++) {
      reading(.002, -.001);
    }
    for (var i = 0; i < 600; i++) {
      final s = reading(math.sin(i) * .006, math.cos(i) * .006);
      expect(s.state, SensorSignalState.ready);
      expect(s.value, 0);
    }
    expect(reading(.25, 0).value, greaterThan(800));
  });

  test(
    'constant tilted entry cannot slide; neutral then sustained tilt can',
    () async {
      final stage = await fixture.load();
      final w = LevelSimulation.fromV2(stage.sections[13].document);
      final zone = w.cavern!.of(ComponentKind.slideZone).first;
      w.placeAtSafeSupport(x: (zone.x + 1) * 32.0, feet: 768);
      for (var i = 0; i < 120; i++) {
        w.step(
          PlayerInputFrame.idle,
          worldInput: fixture.signal(w.ticks + 1, tilt: 900),
        );
      }
      expect(w.cavern!.sliding, false);
      w.step(PlayerInputFrame.idle, worldInput: fixture.signal(w.ticks + 1));
      for (var i = 0; i < 30; i++) {
        w.step(
          PlayerInputFrame.idle,
          worldInput: fixture.signal(w.ticks + 1, tilt: 900),
        );
      }
      expect(w.cavern!.sliding, true);
    },
  );

  test(
    'both outdoor bridges require deliberate input after arriving',
    () async {
      final stage = await fixture.load();
      for (final spec in [
        (3, ChannelSource.tiltX),
        (5, ChannelSource.heading),
      ]) {
        final w = LevelSimulation.fromV2(stage.sections[spec.$1].document);
        final v = w.mechanisms!.views.singleWhere(
          (v) =>
              v.entity.kind == ComponentKind.foldingBridge ||
              v.entity.kind == ComponentKind.compassBridge,
        );
        final a = v.entity.activation!;
        w.placeAtSafeSupport(
          x: (a.x + 1) * 32.0,
          feet: (a.y + a.height) * 32.0,
        );
        void hold(int value, int ticks) {
          for (var i = 0; i < ticks; i++) {
            w.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                spec.$2: WorldSample(
                  value: value,
                  tick: w.ticks + 1,
                  origin: WorldInputOrigin.native,
                ),
              }),
            );
          }
        }

        final target = spec.$2 == ChannelSource.tiltX ? 700 : 0;
        hold(target, 300);
        expect(w.mechanisms!.view(v.entity.id).active, false);
        hold(spec.$2 == ChannelSource.tiltX ? 0 : 200, 30);
        hold(target, 400);
        expect(w.mechanisms!.view(v.entity.id).active, true);
      }
    },
  );

  test('lamp expires six seconds after a single sound', () async {
    final w = LevelSimulation.fromV2(
      (await fixture.load()).sections[15].document,
    );
    w.step(PlayerInputFrame.idle, worldInput: fixture.signal(1, pulse: true));
    expect(w.cavern!.lampSeconds, 6);
    for (var i = 0; i < 721; i++) {
      w.step(PlayerInputFrame.idle);
    }
    expect(w.cavern!.lampSeconds, 0);
  });
}
