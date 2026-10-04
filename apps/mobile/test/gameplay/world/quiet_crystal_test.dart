import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/playtests/protocol.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../support/v2_room.dart';
import 'mechanism_simulation_test.dart' show advance, engine, frame;

V2Room _room({bool latch = true}) => V2Room()
  ..add(
    ComponentKind.quietCrystal,
    'quiet',
    5,
    10,
    parameters: {
      'threshold': 200,
      'hysteresis': 100,
      'dwellMs': 1000,
      'latch': latch,
    },
  )
  ..add(ComponentKind.gate, 'gate', 10, 14)
  ..link('quiet', 'active', 'gate', 'open');

void main() {
  test('quiet crystal requires fresh usable silence and tolerates only a bounded rise', () {
    final sim = engine(_room());
    var tick = 0;
    void step(
      int value, {
      int quality = 1000,
      InputReadiness readiness = InputReadiness.ready,
    }) {
      tick++;
      advance(
        sim,
        tick,
        frame(
          tick,
          ChannelSource.audioLevel,
          value,
          quality: quality,
          readiness: readiness,
        ),
      );
    }

    for (var i = 0; i < 130; i++) {
      advance(sim, ++tick, WorldInputFrame.empty);
    }
    expect(sim.view('quiet').progress, 0);
    for (final readiness in [
      InputReadiness.denied,
      InputReadiness.unavailable,
      InputReadiness.unreliable,
      InputReadiness.calibrating,
    ]) {
      for (var i = 0; i < 130; i++) {
        step(0, readiness: readiness);
      }
      expect(sim.view('quiet').active, false);
    }
    for (var i = 0; i < 130; i++) {
      step(0, quality: 0);
    }
    expect(sim.view('quiet').progress, 0);
    // Hysteresis cannot start a charge above the entry threshold.
    for (var i = 0; i < 130; i++) {
      step(250);
    }
    expect(sim.view('quiet').progress, 0);
    for (var i = 0; i < 60; i++) {
      step(200);
    }
    expect(sim.view('quiet').progress, closeTo(.5, .001));
    step(301);
    expect(sim.view('quiet').progress, 0);
    for (var i = 0; i < 60; i++) {
      step(200);
    }
    for (var i = 0; i < 60; i++) {
      step(300);
    }
    expect(sim.view('quiet').active, true);
    expect(sim.view('gate').active, true);
    sim.captureCheckpoint();
    step(1000);
    expect(sim.view('gate').active, true);
    sim.restoreCheckpoint();
    expect(sim.view('gate').active, true);
    sim.reset();
    expect(sim.view('quiet').active, false);
    expect(sim.view('gate').active, false);
  });

  test('non-latching quiet crystal resets on stale input, and station cancel cannot open the room gate', () {
    final sim = engine(_room(latch: false));
    for (var tick = 1; tick <= 120; tick++) {
      advance(sim, tick, frame(tick, ChannelSource.audioLevel, 0));
    }
    expect(sim.view('gate').active, true);
    advance(sim, 121, frame(1, ChannelSource.audioLevel, 0));
    expect(sim.view('quiet').active, false);
    expect(sim.view('gate').active, false);

    final level = LevelSimulation.fromV2(_room().level);
    for (var i = 0; i < 10; i++) {
      level.step(PlayerInputFrame.idle);
    }
    level.setPaused(true);
    final preview = level.beginStation('quiet');
    for (var i = 0; i < 120; i++) {
      preview.step(frame(preview.tick + 1, ChannelSource.audioLevel, 0));
    }
    expect(preview.view.active, true);
    preview.cancel();
    expect(level.mechanisms!.view('gate').active, false);
    expect(() => preview.confirm(), throwsStateError);
    expect(localPlaytestComponents, contains(ComponentKind.quietCrystal));
  });

  test('silent PCM is usable after calibration while missing-quality input is rejected', () {
    final features = SensorFeatures([ChannelSource.audioLevel]);
    SensorSignal reading(int time, {double rms = .003, int quality = 1000}) =>
        features
            .ingest(
              SensorReading(
                session: 1,
                kind: SensorReadingKind.audioFeatures,
                timestampUs: time,
                values: [rms, 0, 0, 0],
                quality: quality,
              ),
            )
            .single;
    expect(reading(0).state, SensorSignalState.calibrating);
    for (var time = 50000; time <= 2000000; time += 50000) {
      reading(time);
    }
    final quiet = reading(2050000);
    expect(quiet.state, SensorSignalState.ready);
    expect(quiet.value, 0);
    expect(quiet.quality, 1000);
    expect(reading(2100000, rms: 0).state, SensorSignalState.ready);
    expect(reading(2150000, quality: 0).state, SensorSignalState.degraded);
    expect(reading(2200000).state, SensorSignalState.calibrating);
  });
}
