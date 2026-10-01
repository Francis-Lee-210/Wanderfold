import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

LevelSimulation _load(String name) => LevelSimulation.fromV2(
  LevelDocumentV2.parse(
    jsonDecode(
      File(
        name == 'legacy-colour-garden'
            ? '../../docs/evidence/2026-10-02-campus-comic-baseline/maps/colour-garden.v2.json'
            : 'assets/levels/$name.v2.json',
      ).readAsStringSync(),
    ),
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
    reason:
        'Walk to $x stopped at ${sim.player.x}, ${sim.player.y}, deaths=${sim.deaths}',
  );
}

void _jump(LevelSimulation sim) {
  expect(
    sim.player.grounded,
    true,
    reason: 'Jump at ${sim.player.x}, ${sim.player.y}',
  );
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
  sim.step(const PlayerInputFrame(horizontal: 1, jumpReleased: true));
}

void _stop(LevelSimulation sim) {
  for (var tick = 0; tick < 60; tick++) {
    sim.step(PlayerInputFrame.idle);
  }
  expect(sim.player.grounded, true);
  expect(sim.player.velocityX, 0);
}

WorldInputFrame _value(
  MechanismStation station,
  int value, {
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
  int quality = 1000,
  int saturation = 1000,
  int sequence = 0,
  InputReadiness readiness = InputReadiness.ready,
}) => WorldInputFrame({
  station.source: WorldSample(
    value: value,
    tick: station.tick + 1,
    origin: origin,
    quality: quality,
    saturation: saturation,
    sequence: sequence,
    readiness: readiness,
  ),
});

void _charge(
  MechanismStation station,
  int value,
  WorldInputOrigin origin, {
  int ticks = 130,
  int saturation = 1000,
}) {
  for (var tick = 0; tick < ticks; tick++) {
    station.step(
      _value(station, value, origin: origin, saturation: saturation),
    );
  }
}

void _rhythm(MechanismStation station, WorldInputOrigin origin) {
  final beats = station.view.entity.integer('beats');
  final interval = station.view.entity.integer('intervalMs') * 120 ~/ 1000;
  for (var beat = 1; beat <= beats; beat++) {
    station.step(_value(station, 1, origin: origin, sequence: beat));
    if (beat == beats) break;
    for (var tick = 1; tick < interval; tick++) {
      station.step(_value(station, 0, origin: origin, sequence: beat));
    }
  }
}

void _open(
  LevelSimulation sim,
  String stationId,
  String gateId,
  WorldInputOrigin origin, {
  int? value,
}) {
  _stop(sim);
  expect(sim.nearbyStations, contains(stationId));
  sim.setPaused(true);
  final station = sim.beginStation(stationId);
  final player = sim.player;
  final tick = sim.ticks;
  if (value == null) {
    _rhythm(station, origin);
  } else {
    _charge(station, value, origin);
  }
  expect(station.view.active, true, reason: stationId);
  expect(sim.mechanisms!.view(gateId).active, false);
  expect(sim.player, same(player));
  expect(sim.ticks, tick);
  station.confirm();
  expect(sim.mechanisms!.view(gateId).active, true);
  sim.setPaused(false);
}

void _echoSecond(LevelSimulation sim) {
  _walk(sim, 424);
  expect(sim.isCheckpointVisited(0), true);
  _jump(sim);
  _walk(sim, 526);
  _jump(sim);
  _walk(sim, 744);
}

void _echoFinish(LevelSimulation sim) {
  _walk(sim, 998);
  expect(sim.isCheckpointVisited(1), true);
  _jump(sim);
  _walk(sim, 1140);
  _jump(sim);
  _walk(sim, 1260);
}

void _quietStation(LevelSimulation sim) {
  _walk(sim, 388);
  expect(sim.isCheckpointVisited(0), true);
  _jump(sim);
  _walk(sim, 520);
  _jump(sim);
  _walk(sim, 624);
}

void _quietFinish(LevelSimulation sim) {
  // The nearby lantern respawns at rest; step back for a full run-up.
  _walk(sim, 760);
  _walk(sim, 804);
  expect(sim.isCheckpointVisited(1), true);
  _jump(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(512, .02));
  _walk(sim, 934);
  _jump(sim);
  _walk(sim, 1098);
}

void _colourSecond(LevelSimulation sim) {
  _walk(sim, 416);
  _stop(sim);
  expect(sim.isCheckpointVisited(0), true);
  _walk(sim, 528);
}

void _colourFinish(LevelSimulation sim) {
  _walk(sim, 804);
  expect(sim.isCheckpointVisited(1), true);
  _jump(sim);
  _walk(sim, 922);
  _jump(sim);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(576, .02));
  _walk(sim, 1120);
}

void _shadowSecond(LevelSimulation sim) {
  _walk(sim, 360);
  _jump(sim);
  _walk(sim, 656);
  expect(sim.isCheckpointVisited(0), true);
}

void _shadowRhythm(LevelSimulation sim) {
  _walk(sim, 808);
  _jump(sim);
  _walk(sim, 1072);
  expect(sim.isCheckpointVisited(1), true);
}

void _shadowFinish(LevelSimulation sim) {
  _walk(sim, 1252);
  expect(sim.isCheckpointVisited(2), true);
  _jump(sim);
  _walk(sim, 1418);
}

void main() {
  test('sensor-gated chapter-three and legacy colour entrances require their sensor result', () {
    for (final entry in [
      ('echo-workshop', 'echo-first-gate', 341.0),
      ('quiet-gallery', 'voice-gate', 309.0),
      ('legacy-colour-garden', 'red-gate', 277.0),
      ('shadow-theatre', 'first-curtain', 309.0),
    ]) {
      final sim = _load(entry.$1);
      _walk(sim, entry.$3);
      _stop(sim);
      _jump(sim);
      expect(sim.mechanisms!.view(entry.$2).active, false);
      expect(sim.player.x, lessThan(entry.$3 + 11));
      expect(sim.phase, LevelPhase.playing);
      expect(sim.deaths, 0);
    }
  });

  test('all four origins complete sound, shadow and legacy colour routes', () {
    for (final origin in WorldInputOrigin.values) {
      final echo = _load('echo-workshop');
      _walk(echo, 176);
      _open(echo, 'echo-first', 'echo-first-gate', origin);
      _echoSecond(echo);
      _open(echo, 'echo-second', 'echo-second-gate', origin);
      _echoFinish(echo);
      expect(echo.phase, LevelPhase.completed, reason: 'Echo / ${origin.name}');
      expect(echo.deaths, 0);

      final quiet = _load('quiet-gallery');
      _walk(quiet, 176);
      _open(quiet, 'soft-voice', 'voice-gate', origin, value: 400);
      _quietStation(quiet);
      _open(quiet, 'quiet-crystal', 'quiet-gate', origin, value: 100);
      _quietFinish(quiet);
      expect(
        quiet.phase,
        LevelPhase.completed,
        reason: 'Quiet / ${origin.name}',
      );
      expect(quiet.deaths, 0);

      final colour = _load('legacy-colour-garden');
      _walk(colour, 176);
      _open(colour, 'red-lens', 'red-gate', origin, value: 0);
      _colourSecond(colour);
      _open(colour, 'green-lens', 'green-gate', origin, value: 333);
      _colourFinish(colour);
      expect(
        colour.phase,
        LevelPhase.completed,
        reason: 'Colour / ${origin.name}',
      );
      expect(colour.deaths, 0);

      final shadow = _load('shadow-theatre');
      _walk(shadow, 176);
      _open(shadow, 'first-shade', 'first-curtain', origin, value: 150);
      _shadowSecond(shadow);
      _open(shadow, 'second-shade', 'second-curtain', origin, value: 100);
      _shadowRhythm(shadow);
      _open(shadow, 'final-rhythm', 'final-curtain', origin);
      _shadowFinish(shadow);
      expect(
        shadow.phase,
        LevelPhase.completed,
        reason: 'Shadow / ${origin.name}',
      );
      expect(shadow.deaths, 0);
    }
  });

  test('Echo Workshop needs separated beats, resets missed timing, and preserves its first rest', () {
    final sim = _load('echo-workshop');
    _walk(sim, 176);
    _stop(sim);
    sim.setPaused(true);
    final station = sim.beginStation('echo-first');
    for (var tick = 0; tick < 200; tick++) {
      station.step(WorldInputFrame.empty);
    }
    expect(station.canConfirm, false);
    station.step(_value(station, 1, sequence: 1));
    station.step(_value(station, 1, sequence: 2));
    expect(station.view.active, false);
    for (var tick = 0; tick < 200; tick++) {
      station.step(_value(station, 0, sequence: 2));
    }
    expect(station.view.progress, 0);
    station.cancel();
    sim.setPaused(false);
    _walk(sim, 341);
    _stop(sim);
    _jump(sim);
    expect(sim.player.x, lessThan(352));
    _walk(sim, 176);
    _open(sim, 'echo-first', 'echo-first-gate', WorldInputOrigin.equivalent);
    _echoSecond(sim);
    expect(sim.mechanisms!.view('echo-second-gate').active, false);
    sim.restart();
    expect(sim.mechanisms!.view('echo-first-gate').active, false);
    expect(sim.isCheckpointVisited(0), false);
  });

  test('Quiet Gallery distinguishes a sustained soft voice from valid quiet and rejects a missing microphone', () {
    final sim = _load('quiet-gallery');
    _walk(sim, 176);
    _stop(sim);
    sim.setPaused(true);
    final soft = sim.beginStation('soft-voice');
    _charge(soft, 100, WorldInputOrigin.equivalent);
    expect(soft.view.active, false);
    soft.cancel();
    sim.setPaused(false);
    _open(
      sim,
      'soft-voice',
      'voice-gate',
      WorldInputOrigin.equivalent,
      value: 400,
    );
    _quietStation(sim);
    _stop(sim);
    sim.setPaused(true);
    final quiet = sim.beginStation('quiet-crystal');
    for (var tick = 0; tick < 130; tick++) {
      quiet.step(WorldInputFrame.empty);
    }
    expect(quiet.canConfirm, false);
    for (var tick = 0; tick < 130; tick++) {
      quiet.step(_value(quiet, 0, readiness: InputReadiness.denied));
    }
    expect(quiet.canConfirm, false);
    _charge(quiet, 400, WorldInputOrigin.equivalent);
    expect(quiet.view.active, false);
    _charge(quiet, 100, WorldInputOrigin.equivalent, ticks: 60);
    expect(quiet.view.progress, closeTo(.5, .001));
    quiet.step(_value(quiet, 301));
    expect(quiet.view.progress, 0);
    quiet.cancel();
    sim.setPaused(false);
    _open(
      sim,
      'quiet-crystal',
      'quiet-gate',
      WorldInputOrigin.equivalent,
      value: 100,
    );
    _quietFinish(sim);
    expect(sim.phase, LevelPhase.completed);
  });

  test('Legacy Colour Garden rejects denied access, grey samples and wrong hues before a confirmed colour persists', () {
    final sim = _load('legacy-colour-garden');
    _walk(sim, 176);
    _stop(sim);
    sim.setPaused(true);
    final red = sim.beginStation('red-lens');
    for (var tick = 0; tick < 120; tick++) {
      red.step(_value(red, 0, readiness: InputReadiness.denied));
    }
    expect(red.canConfirm, false);
    _charge(red, 0, WorldInputOrigin.equivalent, saturation: 349);
    expect(red.view.active, false);
    _charge(red, 333, WorldInputOrigin.equivalent);
    expect(red.view.progress, 0);
    _charge(red, 980, WorldInputOrigin.equivalent, saturation: 350);
    expect(red.view.active, true);
    expect(sim.mechanisms!.view('red-gate').active, false);
    red.cancel();
    sim.setPaused(false);
    _open(sim, 'red-lens', 'red-gate', WorldInputOrigin.equivalent, value: 0);
    for (var tick = 0; tick < 400; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.mechanisms!.view('red-gate').active, true);
    _colourSecond(sim);
    _open(
      sim,
      'green-lens',
      'green-gate',
      WorldInputOrigin.equivalent,
      value: 333,
    );
    _colourFinish(sim);
    expect(sim.phase, LevelPhase.completed);
  });

  test('Shadow Theatre requires two confirmed shade stations before its separate rhythm finale', () {
    final sim = _load('shadow-theatre');
    _walk(sim, 176);
    _stop(sim);
    sim.setPaused(true);
    final shade = sim.beginStation('first-shade');
    for (var tick = 0; tick < 120; tick++) {
      shade.step(WorldInputFrame.empty);
    }
    expect(shade.canConfirm, false);
    _charge(shade, 800, WorldInputOrigin.equivalent);
    expect(shade.view.active, false);
    _charge(shade, 200, WorldInputOrigin.equivalent, ticks: 30);
    expect(shade.view.progress, closeTo(.5, .001));
    shade.step(_value(shade, 401));
    expect(shade.view.progress, 0);
    shade.cancel();
    sim.setPaused(false);
    _open(
      sim,
      'first-shade',
      'first-curtain',
      WorldInputOrigin.equivalent,
      value: 150,
    );
    _shadowSecond(sim);
    expect(sim.mechanisms!.view('second-curtain').active, false);
    expect(sim.mechanisms!.view('final-rhythm').enabled, false);
    _open(
      sim,
      'second-shade',
      'second-curtain',
      WorldInputOrigin.equivalent,
      value: 100,
    );
    _shadowRhythm(sim);
    expect(sim.mechanisms!.view('final-curtain').active, false);
    _open(sim, 'final-rhythm', 'final-curtain', WorldInputOrigin.equivalent);
    _shadowFinish(sim);
    expect(sim.phase, LevelPhase.completed);
  });

  test('each chapter-three thorn restores the authored checkpoint and opened mechanisms', () {
    final routes =
        <
          ({
            String name,
            void Function(LevelSimulation) prepare,
            String gate,
            double respawn,
            void Function(LevelSimulation) finish,
          })
        >[
          (
            name: 'echo-workshop',
            prepare: (sim) {
              _walk(sim, 176);
              _open(
                sim,
                'echo-first',
                'echo-first-gate',
                WorldInputOrigin.equivalent,
              );
              _echoSecond(sim);
              _open(
                sim,
                'echo-second',
                'echo-second-gate',
                WorldInputOrigin.equivalent,
              );
              _walk(sim, 998);
            },
            gate: 'echo-second-gate',
            respawn: 976,
            finish: _echoFinish,
          ),
          (
            name: 'quiet-gallery',
            prepare: (sim) {
              _walk(sim, 176);
              _open(
                sim,
                'soft-voice',
                'voice-gate',
                WorldInputOrigin.equivalent,
                value: 400,
              );
              _quietStation(sim);
              _open(
                sim,
                'quiet-crystal',
                'quiet-gate',
                WorldInputOrigin.equivalent,
                value: 100,
              );
              _walk(sim, 804);
            },
            gate: 'quiet-gate',
            respawn: 816,
            finish: _quietFinish,
          ),
          (
            name: 'legacy-colour-garden',
            prepare: (sim) {
              _walk(sim, 176);
              _open(
                sim,
                'red-lens',
                'red-gate',
                WorldInputOrigin.equivalent,
                value: 0,
              );
              _colourSecond(sim);
              _open(
                sim,
                'green-lens',
                'green-gate',
                WorldInputOrigin.equivalent,
                value: 333,
              );
              _walk(sim, 804);
              _jump(sim);
            },
            gate: 'green-gate',
            respawn: 784,
            finish: _colourFinish,
          ),
          (
            name: 'shadow-theatre',
            prepare: (sim) {
              _walk(sim, 176);
              _open(
                sim,
                'first-shade',
                'first-curtain',
                WorldInputOrigin.equivalent,
                value: 150,
              );
              _shadowSecond(sim);
              _open(
                sim,
                'second-shade',
                'second-curtain',
                WorldInputOrigin.equivalent,
                value: 100,
              );
              _shadowRhythm(sim);
              _open(
                sim,
                'final-rhythm',
                'final-curtain',
                WorldInputOrigin.equivalent,
              );
              _walk(sim, 1252);
            },
            gate: 'final-curtain',
            respawn: 1232,
            finish: _shadowFinish,
          ),
        ];
    for (final route in routes) {
      final sim = _load(route.name);
      route.prepare(sim);
      for (var tick = 0; tick < 160 && sim.deaths == 0; tick++) {
        sim.step(const PlayerInputFrame(horizontal: 1));
      }
      expect(sim.deaths, 1, reason: route.name);
      for (var tick = 0; tick < 80; tick++) {
        sim.step(PlayerInputFrame.idle);
      }
      expect(sim.player.x, closeTo(route.respawn, .02), reason: route.name);
      expect(sim.mechanisms!.view(route.gate).active, true, reason: route.name);
      route.finish(sim);
      expect(sim.phase, LevelPhase.completed, reason: route.name);
      expect(sim.attempts, 2, reason: route.name);
    }
  });
}
