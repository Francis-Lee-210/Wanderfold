import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

void walkTo(LevelSimulation sim, double x) {
  final direction = x > sim.player.x ? 1.0 : -1.0;
  for (
    var tick = 0;
    tick < 1600 &&
        (x - sim.player.x) * direction > 0 &&
        sim.phase == LevelPhase.playing;
    tick++
  ) {
    sim.step(PlayerInputFrame(horizontal: direction));
  }
}

void sample(
  MechanismStation station,
  int value,
  int ticks, {
  WorldInputOrigin origin = WorldInputOrigin.equivalent,
}) {
  for (var tick = 0; tick < ticks; tick++) {
    station.step(
      WorldInputFrame({
        station.source: WorldSample(
          value: value,
          tick: station.tick + 1,
          origin: origin,
        ),
      }),
    );
  }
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

void lockBridge(LevelSimulation sim, WorldInputOrigin origin) {
  walkTo(sim, 176);
  expect(sim.isCheckpointVisited(0), true);
  expect(sim.nearbyStations, contains('folding-bridge'));
  sim.setPaused(true);
  final station = sim.beginStation('folding-bridge');
  sample(station, 320, 90, origin: origin);
  expect(station.view.foldProgress, closeTo(320 / 650, .001));
  expect(station.view.locked, false);
  sample(station, 1000, 140, origin: origin);
  expect(station.view.locked, true);
  station.confirm();
  sim.setPaused(false);
}

void finish(LevelSimulation sim) {
  walkTo(sim, 272);
  expect(sim.player.grounded, true);
  expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(320, .02));
  walkTo(sim, 464);
  expect(sim.isCheckpointVisited(1), true);
  walkTo(sim, 515);
  jump(sim);
  walkTo(sim, 695);
  expect(sim.phase, LevelPhase.completed);
}

void main() {
  late LevelDocumentV2 document;
  setUpAll(() {
    document = LevelDocumentV2.parse(
      jsonDecode(
        File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
      ),
    );
  });
  test('the river itself requires the folding bridge without an extra gate', () {
    final data = jsonDecode(
      File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
    ) as Map<String, dynamic>;
    // Test the gap's reachability independently of any artificial exit gate.
    // The current lesson has none; this also catches a future narrow-gap edit.
    final gates = <String>{
      for (final e in data['entities'] as List)
        if (e['kind'] == 'gate') e['id'] as String,
    };
    (data['entities'] as List).removeWhere((e) => gates.contains(e['id']));
    (data['links'] as List).removeWhere(
      (link) => gates.contains(link['from']) || gates.contains(link['to']),
    );
    final river = LevelDocumentV2.parse(data);
    // Include full-speed takeoffs before the lip and throughout coyote time.
    for (var delay = 0; delay <= 64; delay++) {
      final sim = LevelSimulation.fromV2(river);
      walkTo(sim, 176);
      for (var tick = 0; tick < 400 && sim.deaths == 0; tick++) {
        sim.step(
          PlayerInputFrame(
            horizontal: 1,
            jumpPressed: tick == delay,
            jumpHeld: tick >= delay,
          ),
        );
        expect(
          sim.isCheckpointVisited(1),
          false,
          reason:
              'An unaided jump reached the far shore at takeoff delay $delay.',
        );
      }
      expect(sim.deaths, 1, reason: 'Unbridged attempt $delay must recover.');
    }
  });
  test('a safe folding lesson reaches the goal for every supported input origin without a countdown', () {
    for (final origin in WorldInputOrigin.values) {
      final sim = LevelSimulation.fromV2(document);
      lockBridge(sim, origin);
      for (var tick = 0; tick < 1800; tick++) {
        sim.step(PlayerInputFrame.idle);
      }
      expect(sim.mechanisms!.view('folding-bridge').active, true);
      expect(sim.mechanisms!.view('folding-bridge').inputValue, isNull);
      finish(sim);
      expect(sim.deaths, 0, reason: origin.name);
    }
  });
  test('holding full right tilt locks the flat bridge and survives releasing input', () {
    final sim = LevelSimulation.fromV2(document);
    walkTo(sim, 176);
    for (var i = 0; i < 180; i++) {
      sim.step(
        PlayerInputFrame.idle,
        worldInput: WorldInputFrame({
          ChannelSource.tiltX: WorldSample(
            value: 1000,
            tick: sim.ticks + 1,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      );
    }
    expect(sim.mechanisms!.view('folding-bridge').foldProgress, 1);
    expect(sim.mechanisms!.view('folding-bridge').locked, true);
    for (var i = 0; i < 180; i++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.mechanisms!.view('folding-bridge').active, true);
    finish(sim);
    expect(sim.deaths, 0);
  });
  test(
    'missing, wrong, brief and cancelled samples do not form a crossing',
    () {
      for (final wrongValue in [-1000, 0, 549]) {
        final sim = LevelSimulation.fromV2(document);
        walkTo(sim, 176);
        sim.setPaused(true);
        final missing = sim.beginStation('folding-bridge');
        for (var tick = 0; tick < 140; tick++) {
          missing.step(WorldInputFrame.empty);
        }
        expect(missing.canConfirm, false);
        missing.cancel();
        final cancelled = sim.beginStation('folding-bridge');
        sample(cancelled, 650, 150);
        expect(cancelled.view.active, true);
        cancelled.cancel();
        expect(sim.mechanisms!.view('folding-bridge').active, false);
        final wrong = sim.beginStation('folding-bridge');
        sample(wrong, 650, 70);
        expect(wrong.view.locked, false);
        sample(wrong, wrongValue, 180);
        expect(wrong.view.locked, false);
        wrong.confirm();
        sim.setPaused(false);
        walkTo(sim, 213);
        jump(sim);
        for (var tick = 0; tick < 240 && sim.deaths == 0; tick++) {
          sim.step(const PlayerInputFrame(horizontal: 1));
        }
        expect(sim.deaths, greaterThan(0));
        expect(sim.isCheckpointVisited(1), false);
        expect(sim.phase, isNot(LevelPhase.completed));
      }
    },
  );
  test('an early fall restores the safe shore; a later checkpoint preserves the locked bridge; Retry resets it', () {
    final sim = LevelSimulation.fromV2(document);
    walkTo(sim, 248);
    for (var tick = 0; tick < 180 && sim.deaths == 0; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.deaths, 1);
    for (var tick = 0; tick < 60; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.player.x, closeTo(176, .02));
    expect(sim.mechanisms!.view('folding-bridge').locked, false);
    lockBridge(sim, WorldInputOrigin.equivalent);
    walkTo(sim, 464);
    expect(sim.isCheckpointVisited(1), true);
    walkTo(sim, -32);
    expect(sim.deaths, 2);
    for (var tick = 0; tick < 60; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.player.x, closeTo(464, .02));
    expect(sim.mechanisms!.view('folding-bridge').active, true);
    walkTo(sim, 515);
    jump(sim);
    walkTo(sim, 695);
    expect(sim.phase, LevelPhase.completed);
    sim.restart();
    expect(sim.mechanisms!.view('folding-bridge').locked, false);
    expect(sim.isCheckpointVisited(0), false);
  });
}
