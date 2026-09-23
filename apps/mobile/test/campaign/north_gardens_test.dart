import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import 'approved_campaign_routes.dart';

LevelSimulation _load(String name) => LevelSimulation.fromV2(
  LevelDocumentV2.parse(
    jsonDecode(File('assets/levels/$name.v2.json').readAsStringSync()),
  ),
);

void _walk(LevelSimulation sim, double x) {
  final direction = sim.player.x < x ? 1.0 : -1.0;
  for (var tick = 0; tick < 1800 && sim.phase == LevelPhase.playing; tick++) {
    if ((sim.player.x - x) * direction >= -1) break;
    sim.step(PlayerInputFrame(horizontal: direction));
  }
  if (sim.phase == LevelPhase.completed) return;
  expect(
    (sim.player.x - x) * direction,
    greaterThanOrEqualTo(-2),
    reason: 'Walk to $x stopped at ${sim.player.x}, ${sim.player.y}',
  );
}

void _jump(LevelSimulation sim, {double direction = 1}) {
  expect(
    sim.player.grounded,
    true,
    reason: 'Jump starts at ${sim.player.x}, ${sim.player.y}',
  );
  sim.step(
    PlayerInputFrame(horizontal: direction, jumpPressed: true, jumpHeld: true),
  );
  for (
    var tick = 0;
    tick < 240 && !sim.player.grounded && sim.phase == LevelPhase.playing;
    tick++
  ) {
    sim.step(PlayerInputFrame(horizontal: direction, jumpHeld: true));
  }
  sim.step(PlayerInputFrame(horizontal: direction, jumpReleased: true));
}

void _stop(LevelSimulation sim) {
  for (var tick = 0; tick < 60; tick++) {
    sim.step(PlayerInputFrame.idle);
  }
  expect(sim.player.grounded, true);
  expect(sim.player.velocityX, 0);
}

WorldInputFrame _heading(
  MechanismStation station,
  int heading, {
  int quality = 1000,
  InputReadiness readiness = InputReadiness.ready,
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
}) => WorldInputFrame({
  ChannelSource.heading: WorldSample(
    value: heading,
    tick: station.tick + 1,
    quality: quality,
    readiness: readiness,
    origin: origin,
  ),
});

void _open(
  LevelSimulation sim,
  String beacon,
  String gate,
  int heading,
  WorldInputOrigin origin,
) {
  _stop(sim);
  expect(sim.nearbyStations, contains(beacon));
  sim.setPaused(true);
  final station = sim.beginStation(beacon);
  final before = sim.player;
  final clock = sim.ticks;
  for (var tick = 0; tick < 220; tick++) {
    station.step(_heading(station, heading, origin: origin));
  }
  expect(station.view.active, true, reason: beacon);
  expect(station.canConfirm, true);
  expect(sim.player, same(before));
  expect(sim.ticks, clock);
  expect(sim.mechanisms!.view(gate).active, false);
  station.confirm();
  expect(sim.mechanisms!.view(gate).active, true);
  sim.setPaused(false);
}

void _northStation(LevelSimulation sim) {
  _walk(sim, 196);
  _stop(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(416, .02));
  expect(sim.nearbyStations, contains('north-bridge'));
}

void _northFinish(LevelSimulation sim) {
  _walk(sim, 682);
  expect(sim.isCheckpointVisited(1), true);
  _jump(sim);
  _walk(sim, 935);
}

void main() {
  test('North Garden leaves a wide thorn-lined gap without a heading', () {
    final sim = _load('north-garden');
    _northStation(sim);
    _walk(sim, 240);
    _jump(sim);
    for (var i = 0; i < 240 && sim.deaths == 0; i++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.deaths, 1);
    expect(sim.mechanisms!.view('north-bridge').active, false);
    for (var i = 0; i < 80; i++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.player.x, closeTo(208, .02));
  });

  test('North Garden cancel discards the preview, keeping commits a stable traversable bridge', () {
    final sim = _load('north-garden');
    _northStation(sim);
    sim.setPaused(true);
    final cancelled = sim.beginStation('north-bridge');
    for (var i = 0; i < 220; i++) {
      cancelled.step(_heading(cancelled, 0));
    }
    expect(cancelled.view.active, true);
    cancelled.cancel();
    expect(sim.mechanisms!.view('north-bridge').active, false);
    sim.setPaused(false);
    _open(
      sim,
      'north-bridge',
      'north-bridge',
      1000,
      WorldInputOrigin.equivalent,
    );
    for (var i = 0; i < 500; i++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.mechanisms!.view('north-bridge').active, true);
    _northFinish(sim);
    expect(sim.phase, LevelPhase.completed);
    expect(sim.deaths, 0);
  });

  for (final origin in WorldInputOrigin.values) {
    test(
      'North Garden and Garden Steps cross one north bridge for ${origin.name}',
      () {
        final north = _load('north-garden');
        _northStation(north);
        _open(north, 'north-bridge', 'north-bridge', 80, origin);
        _northFinish(north);
        expect(north.phase, LevelPhase.completed);
        expect(north.deaths, 0);
        ApprovedCampaignRoute('three-bearings', origin: origin).complete();
      },
    );
  }

  test(
    'Garden Steps rejects absent, wrong and weak headings before locking north',
    () {
      final route = ApprovedCampaignRoute('three-bearings');
      route.walkTo(176);
      route.stop();
      final world = route.sim.mechanisms!;
      for (var i = 0; i < 260; i++) {
        route.step();
      }
      expect(world.view('garden-bridge').active, false);
      route.signal(ChannelSource.heading, 500, 260);
      expect(world.view('garden-bridge').active, false);
      route.signal(ChannelSource.heading, 0, 260, quality: 499);
      expect(world.view('garden-bridge').active, false);
      route.signal(ChannelSource.heading, 0, 260);
      expect(world.view('garden-bridge').active, true);
      route.signal(ChannelSource.heading, 500, 260);
      expect(world.view('garden-bridge').active, true);
      expect(
        route.document.entities.where(
          (e) =>
              e.kind == ComponentKind.compassBeacon ||
              e.kind == ComponentKind.gate,
        ),
        isEmpty,
      );
    },
  );

  test('Garden Steps cannot jump its unlocked disc and recovers at the near lantern', () {
    final route = ApprovedCampaignRoute('three-bearings');
    route.walkTo(240);
    route.jumpForward();
    for (var i = 0; i < 400 && route.sim.deaths == 0; i++) {
      route.step(horizontal: 1);
    }
    expect(route.sim.deaths, 1);
    for (var i = 0; i < 80; i++) {
      route.step();
    }
    expect(route.sim.player.x, closeTo(176, .02));
    expect(route.sim.mechanisms!.view('garden-bridge').active, false);
  });
}
