import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

LevelSimulation load(String id) => LevelSimulation.fromV2(
  LevelDocumentV2.parse(
    jsonDecode(
      File('test/fixtures/device_experiments/$id.v2.json').readAsStringSync(),
    ),
  ),
);

void walk(LevelSimulation sim, double x) {
  for (
    var tick = 0;
    tick < 1200 && sim.player.x < x && sim.phase == LevelPhase.playing;
    tick++
  ) {
    sim.step(const PlayerInputFrame(horizontal: 1));
  }
  if (sim.phase == LevelPhase.completed) return;
  expect(
    sim.player.x,
    greaterThanOrEqualTo(x - 2),
    reason: '$x: ${sim.player.x}, ${sim.player.y}, ${sim.phase}',
  );
}

void jump(LevelSimulation sim) {
  expect(sim.player.grounded, true);
  sim.step(
    const PlayerInputFrame(horizontal: 1, jumpPressed: true, jumpHeld: true),
  );
  for (
    var tick = 0;
    tick < 240 && !sim.player.grounded && sim.phase == LevelPhase.playing;
    tick++
  ) {
    sim.step(const PlayerInputFrame(horizontal: 1, jumpHeld: true));
  }
  sim.step(const PlayerInputFrame(jumpReleased: true));
}

MechanismStation station(LevelSimulation sim, String id) {
  expect(sim.nearbyStations, contains(id));
  sim.setPaused(true);
  return sim.beginStation(id);
}

void sample(
  MechanismStation station,
  int value,
  int ticks, {
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
  InputReadiness readiness = InputReadiness.ready,
}) {
  for (var tick = 0; tick < ticks; tick++) {
    station.step(
      WorldInputFrame({
        station.source: WorldSample(
          value: value,
          tick: station.tick + 1,
          sequence: 1,
          readiness: readiness,
          origin: origin,
        ),
      }),
    );
  }
}

void keep(LevelSimulation sim, MechanismStation station) {
  expect(station.canConfirm, true);
  station.confirm();
  sim.setPaused(false);
}

void recover(LevelSimulation sim, double x) {
  for (var tick = 0; tick < 180 && sim.deaths == 0; tick++) {
    sim.step(const PlayerInputFrame(horizontal: 1));
  }
  expect(sim.deaths, 1);
  for (var tick = 0; tick < 60; tick++) {
    sim.step(PlayerInputFrame.idle);
  }
  expect(sim.phase, LevelPhase.playing);
  expect(sim.attempts, 2);
  expect(sim.player.x, closeTo(x, .02));
  expect(sim.player.grounded, true);
}

void finishUncover(LevelSimulation sim) {
  walk(sim, 582);
  expect(sim.isCheckpointVisited(1), true);
  jump(sim);
  walk(sim, 710);
  expect(sim.phase, LevelPhase.completed);
}

void reachAmbient(LevelSimulation sim) {
  walk(sim, 132);
  jump(sim);
  walk(sim, 240);
  expect(sim.isCheckpointVisited(0), true);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(512, .02));
}

void finishAmbient(LevelSimulation sim) {
  walk(sim, 500);
  expect(sim.isCheckpointVisited(1), true);
  jump(sim);
  walk(sim, 710);
  expect(sim.phase, LevelPhase.completed);
}

void positionPressure(
  LevelSimulation sim, {
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
}) {
  final preview = station(sim, 'pressure-island');
  // Authored ballast is -500: input 0 moves at half of the 96 px/s limit.
  sample(preview, 0, 160, origin: origin);
  sample(preview, -500, 1, origin: origin);
  expect(preview.view.y, closeTo(576, .02));
  keep(sim, preview);
}

void finishPressure(LevelSimulation sim) {
  walk(sim, 244);
  jump(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(576, .02));
  expect(sim.nearbyStations, isEmpty);
  walk(sim, 365);
  jump(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(512, .02));
  walk(sim, 710);
  expect(sim.phase, LevelPhase.completed);
}

void finishRegion(LevelSimulation sim) {
  walk(sim, 420);
  expect(sim.isCheckpointVisited(1), true);
  jump(sim);
  walk(sim, 540);
  jump(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(448, .02));
  walk(sim, 680);
  expect(sim.phase, LevelPhase.completed);
}

void main() {
  test('all four laboratories complete with each normalized input origin', () {
    for (final origin in WorldInputOrigin.values) {
      final uncover = load('uncover-lab');
      walk(uncover, 144);
      final ward = station(uncover, 'uncover-ward');
      sample(ward, 1, 1, origin: origin);
      keep(uncover, ward);
      expect(uncover.mechanisms!.view('ward-door').active, true);
      finishUncover(uncover);

      final ambient = load('ambient-lab');
      reachAmbient(ambient);
      final flower = station(ambient, 'ambient-flower');
      sample(flower, 700, 80, origin: origin);
      keep(ambient, flower);
      finishAmbient(ambient);

      final pressure = load('pressure-lab');
      walk(pressure, 208);
      positionPressure(pressure, origin: origin);
      finishPressure(pressure);

      final region = load('region-lab');
      walk(region, 176);
      final star = station(region, 'region-star');
      sample(star, 267, 1, origin: origin);
      expect(star.view.seed, 267);
      keep(region, star);
      finishRegion(region);

      for (final sim in [uncover, ambient, pressure, region]) {
        expect(sim.deaths, 0, reason: origin.name);
        expect(sim.attempts, 1, reason: origin.name);
      }
    }
  });

  test('uncover needs a release pulse; an expired ward restores the safe station', () {
    final sim = load('uncover-lab');
    walk(sim, 144);
    final absent = station(sim, 'uncover-ward');
    sample(absent, 0, 120);
    expect(absent.view.active, false);
    keep(sim, absent);
    walk(sim, 235);
    jump(sim);
    expect(sim.player.x, closeTo(246, .02));
    // Retry returns to the original shore through the ordinary room lifecycle.
    sim.restart();
    walk(sim, 144);
    final ward = station(sim, 'uncover-ward');
    sample(ward, 1, 1);
    keep(sim, ward);
    walk(sim, 280);
    for (var tick = 0; tick < 1100; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.mechanisms!.view('uncover-ward').active, false);
    // This scenario started one manual attempt, so check restoration separately.
    for (var tick = 0; tick < 120 && sim.deaths == 0; tick++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.deaths, 1);
    for (var tick = 0; tick < 60; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.player.x, closeTo(144, .02));
    expect(sim.mechanisms!.view('ward-door').active, false);
    final renewed = station(sim, 'uncover-ward');
    sample(renewed, 1, 1);
    keep(sim, renewed);
    finishUncover(sim);
  });

  test('ambient light needs its own channel and sustained entry threshold', () {
    final sim = load('ambient-lab');
    reachAmbient(sim);
    final camera = station(sim, 'ambient-flower');
    for (var tick = 0; tick < 100; tick++) {
      camera.step(
        WorldInputFrame({
          ChannelSource.cameraLuminance: WorldSample(
            value: 1000,
            tick: camera.tick + 1,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      );
    }
    expect(camera.canConfirm, false);
    camera.cancel();
    final light = sim.beginStation('ambient-flower');
    sample(light, 600, 100);
    expect(light.view.progress, 0);
    sample(light, 650, 40);
    expect(light.view.active, false);
    sample(light, 499, 1);
    expect(light.view.progress, 0);
    sample(light, 650, 40);
    sample(light, 550, 32); // Above the 500 exit threshold during the dwell.
    expect(light.view.active, true);
    keep(sim, light);
    finishAmbient(sim);
  });

  test('ambient gap failure preserves the solved light and a short retry', () {
    final sim = load('ambient-lab');
    reachAmbient(sim);
    final light = station(sim, 'ambient-flower');
    sample(light, 700, 80);
    keep(sim, light);
    walk(sim, 500);
    recover(sim, 432);
    expect(sim.mechanisms!.view('daylight-door').active, true);
    finishAmbient(sim);
  });

  test('pressure equilibrium cannot reach the high shore; retry restores the island', () {
    final sim = load('pressure-lab');
    walk(sim, 208);
    final still = station(sim, 'pressure-island');
    sample(still, -500, 160);
    expect(still.view.y, 640);
    keep(sim, still);
    walk(sim, 244);
    jump(sim);
    expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(640, .02));
    jump(sim);
    recover(sim, 208);
    expect(sim.isCheckpointVisited(1), false);
    expect(sim.mechanisms!.view('pressure-island').y, 640);
    positionPressure(sim);
    finishPressure(sim);
  });

  test(
    'region default display and denied input do not silently select a seed',
    () {
      final sim = load('region-lab');
      walk(sim, 176);
      expect(sim.mechanisms!.view('region-star').seed, 734);
      expect(sim.mechanisms!.view('star-door').active, false);
      final empty = station(sim, 'region-star');
      for (var tick = 0; tick < 120; tick++) {
        empty.step(WorldInputFrame.empty);
      }
      expect(empty.canConfirm, false);
      sample(empty, 734, 120, readiness: InputReadiness.denied);
      expect(empty.canConfirm, false);
      empty.cancel();
      sim.setPaused(false);
      walk(sim, 300);
      jump(sim);
      expect(sim.player.x, closeTo(310, .02));
      expect(sim.isCheckpointVisited(1), false);
      expect(sim.phase, LevelPhase.playing);
    },
  );

  test('every chosen example region opens the same route without travel or coordinates', () {
    for (final seed in [0, 267, 734, 1000]) {
      final sim = load('region-lab');
      walk(sim, 176);
      final star = station(sim, 'region-star');
      sample(star, seed, 1);
      keep(sim, star);
      expect(sim.mechanisms!.view('region-star').seed, seed);
      finishRegion(sim);
      expect(sim.deaths, 0);
    }
  });
}
