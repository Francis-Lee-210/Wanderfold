import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../../support/v2_room.dart';

const tuning = GameTuning();
const traveller = PlayerKinematicState(x: 80, y: 530, grounded: true);
WorldInputFrame frame(
  int tick,
  ChannelSource source,
  int value, {
  int sequence = 0,
  int quality = 1000,
  int confidence = 1000,
  int saturation = 1000,
  InputReadiness readiness = InputReadiness.ready,
}) => WorldInputFrame({
  source: WorldSample(
    value: value,
    tick: tick,
    sequence: sequence,
    quality: quality,
    confidence: confidence,
    saturation: saturation,
    readiness: readiness,
    origin: WorldInputOrigin.synthetic,
  ),
});
MechanismSimulation engine(V2Room room) {
  final level = room.level;
  return MechanismSimulation(level, LevelGeometry.fromV2(level).collision);
}

void advance(
  MechanismSimulation simulation,
  int tick,
  WorldInputFrame input, {
  PlayerKinematicState player = traveller,
}) {
  simulation.step(player: player, input: input, tick: tick, tuning: tuning);
}

void main() {
  test(
    'pause freezes mechanism state and resume requires fresh world input',
    () {
      final room = V2Room()..add(ComponentKind.railPlatform, 'rail', 4, 10);
      final simulation = LevelSimulation.fromV2(room.level);
      final old = frame(1, ChannelSource.tiltX, 1000);
      simulation.step(PlayerInputFrame.idle, worldInput: old);
      final position = simulation.mechanisms!.view('rail').x;
      simulation.setPaused(true);
      for (var index = 0; index < 100; index++) {
        simulation.step(PlayerInputFrame.idle, worldInput: old);
      }
      expect(simulation.ticks, 1);
      expect(simulation.mechanisms!.view('rail').x, position);
      simulation.setPaused(false);
      simulation.step(PlayerInputFrame.idle, worldInput: old);
      expect(simulation.mechanisms!.view('rail').x, position);
      simulation.step(
        PlayerInputFrame.idle,
        worldInput: frame(3, ChannelSource.tiltX, 1000),
      );
      expect(simulation.mechanisms!.view('rail').x, greaterThan(position));
    },
  );
  test('a downstream enabled port receives its source result in the same fixed step', () {
    final room = V2Room()
      ..add(
        ComponentKind.prismWheel,
        'source',
        4,
        8,
        parameters: {'dwellMs': 100},
      )
      ..add(ComponentKind.railPlatform, 'rail', 8, 10)
      ..link('source', 'active', 'rail', 'enabled');
    final simulation = engine(room);
    for (var tick = 1; tick <= 12; tick++) {
      advance(
        simulation,
        tick,
        WorldInputFrame({
          ...frame(tick, ChannelSource.relativeRotation, 0).samples,
          ...frame(tick, ChannelSource.tiltX, 1000).samples,
        }),
      );
      if (tick < 12) expect(simulation.view('rail').x, 256);
    }
    expect(simulation.view('rail').x, closeTo(256.8, 1e-8));
    expect(
      () => advance(simulation, 12, WorldInputFrame.empty),
      throwsArgumentError,
    );
  });
  test('processed input is bounded, immutable and rejects denied, stale, future or zero-quality samples', () {
    final source = frame(10, ChannelSource.tiltX, 1000);
    expect(source.usable(ChannelSource.tiltX, 70), isNotNull);
    expect(source.usable(ChannelSource.tiltX, 71), isNull);
    expect(source.usable(ChannelSource.tiltX, 9), isNull);
    expect(source.usable(ChannelSource.tiltX, 10, minimumTick: 11), isNull);
    expect(
      frame(
        10,
        ChannelSource.tiltX,
        1000,
        readiness: InputReadiness.denied,
      ).usable(ChannelSource.tiltX, 10),
      isNull,
    );
    expect(
      frame(
        10,
        ChannelSource.tiltX,
        1000,
        quality: 0,
      ).usable(ChannelSource.tiltX, 10),
      isNull,
    );
    expect(() => frame(0, ChannelSource.audioLevel, -1), throwsArgumentError);
    expect(() => frame(-1, ChannelSource.tiltX, 0), throwsArgumentError);
    expect(() => source.samples.clear(), throwsUnsupportedError);
  });
  test('all dwell/charge stations obey thresholds and explicit latching', () {
    final examples = [
      (ComponentKind.prismWheel, ChannelSource.relativeRotation, 0, 'dwellMs'),
      (ComponentKind.compassBeacon, ChannelSource.heading, 250, 'dwellMs'),
      (ComponentKind.echoBellows, ChannelSource.audioLevel, 600, 'chargeMs'),
      (ComponentKind.pitchBloom, ChannelSource.pitch, 750, 'dwellMs'),
      (ComponentKind.colourLens, ChannelSource.cameraHue, 990, 'dwellMs'),
      (ComponentKind.shadowGate, ChannelSource.cameraLuminance, 200, 'dwellMs'),
      (ComponentKind.ambientBloom, ChannelSource.ambientLux, 800, 'dwellMs'),
    ];
    for (final (kind, source, value, duration) in examples) {
      final room = V2Room()
        ..add(kind, 'station', 6, 13, parameters: {duration: 100});
      final simulation = engine(room);
      for (var tick = 1; tick <= 11; tick++) {
        advance(simulation, tick, frame(tick, source, value));
      }
      expect(
        simulation.output('station', 'active'),
        isFalse,
        reason: kind.name,
      );
      advance(simulation, 12, frame(12, source, value));
      expect(simulation.output('station', 'active'), isTrue, reason: kind.name);
      advance(simulation, 13, WorldInputFrame.empty);
      expect(
        simulation.output('station', 'active'),
        isTrue,
        reason: '${kind.name} latch',
      );
      simulation.reset();
      advance(simulation, 14, WorldInputFrame.empty);
      expect(simulation.output('station', 'active'), isFalse);
    }
    final room = V2Room()
      ..add(
        ComponentKind.prismWheel,
        'station',
        6,
        13,
        parameters: {'dwellMs': 100, 'latch': false},
      );
    final simulation = engine(room);
    for (var tick = 1; tick <= 12; tick++) {
      advance(simulation, tick, frame(tick, ChannelSource.relativeRotation, 0));
    }
    advance(simulation, 13, frame(13, ChannelSource.relativeRotation, 1000));
    expect(simulation.output('station', 'active'), isFalse);
  });
  test('heading quality, pitch confidence, colour saturation and brightness hysteresis are meaningful', () {
    for (final kind in [
      ComponentKind.compassBeacon,
      ComponentKind.pitchBloom,
      ComponentKind.colourLens,
    ]) {
      final room = V2Room()
        ..add(kind, 'station', 6, 13, parameters: {'dwellMs': 100});
      final simulation = engine(room);
      final source =
          ComponentCatalogue.standard.components[kind]!.sources.first;
      final value = room.level.entities
          .singleWhere((e) => e.id == 'station')
          .integer('target');
      for (var tick = 1; tick <= 30; tick++) {
        advance(
          simulation,
          tick,
          frame(tick, source, value, quality: 1, confidence: 1, saturation: 1),
        );
      }
      expect(
        simulation.output('station', 'active'),
        isFalse,
        reason: kind.name,
      );
    }
    final room = V2Room()
      ..add(
        ComponentKind.shadowGate,
        'shadow',
        6,
        13,
        parameters: {'dwellMs': 100, 'latch': false},
      );
    final simulation = engine(room);
    for (var tick = 1; tick <= 12; tick++) {
      advance(
        simulation,
        tick,
        frame(tick, ChannelSource.cameraLuminance, tick == 1 ? 200 : 350),
      );
    }
    expect(simulation.output('shadow', 'active'), isTrue);
    advance(simulation, 13, frame(13, ChannelSource.cameraLuminance, 450));
    expect(simulation.output('shadow', 'active'), isFalse);
  });
  test('one pulse broadcasts to all consumers once, respects cooldown and never activates after entering its area late', () {
    final room = V2Room()
      ..add(
        ComponentKind.resonanceSwitch,
        'a',
        4,
        10,
        parameters: {'cooldownMs': 100},
      )
      ..add(
        ComponentKind.resonanceSwitch,
        'b',
        6,
        10,
        parameters: {'cooldownMs': 100},
      )
      ..add(ComponentKind.gate, 'ga', 10, 10)
      ..add(ComponentKind.gate, 'gb', 12, 10)
      ..link('a', 'pulse', 'ga', 'toggle')
      ..link('b', 'pulse', 'gb', 'toggle');
    final simulation = engine(room);
    final pulse = frame(1, ChannelSource.motionPulse, 1, sequence: 1);
    advance(simulation, 1, pulse);
    expect(simulation.view('ga').active, isTrue);
    expect(simulation.view('gb').active, isTrue);
    for (var tick = 2; tick <= 20; tick++) {
      advance(simulation, tick, pulse);
      expect(simulation.output('a', 'pulse'), isFalse);
    }
    expect(simulation.view('ga').active, isTrue);
    advance(
      simulation,
      21,
      frame(21, ChannelSource.motionPulse, 1, sequence: 2),
    );
    expect(simulation.view('ga').active, isFalse);
    expect(simulation.view('gb').active, isFalse);
    simulation.reset();
    advance(
      simulation,
      22,
      frame(22, ChannelSource.motionPulse, 1, sequence: 3),
      player: const PlayerKinematicState(x: -80, y: -80),
    );
    advance(
      simulation,
      23,
      frame(22, ChannelSource.motionPulse, 1, sequence: 3),
    );
    expect(simulation.output('a', 'pulse'), isFalse);
  });
  test('a held gate baseline is applied before a simultaneous toggle, independent of entity order', () {
    final room = V2Room()
      ..add(
        ComponentKind.prismWheel,
        'prism',
        4,
        10,
        parameters: {'dwellMs': 100},
      )
      ..add(ComponentKind.resonanceSwitch, 'pulse', 6, 10)
      ..add(ComponentKind.gate, 'gate', 10, 10)
      ..link('prism', 'active', 'gate', 'open')
      ..link('pulse', 'pulse', 'gate', 'toggle');
    room.data['entities'] = (room.data['entities'] as List).reversed.toList();
    final simulation = engine(room);
    for (var tick = 1; tick <= 12; tick++) {
      advance(
        simulation,
        tick,
        WorldInputFrame({
          ...frame(tick, ChannelSource.relativeRotation, 0).samples,
          ...frame(
            tick,
            ChannelSource.motionPulse,
            tick == 12 ? 1 : 0,
            sequence: 1,
          ).samples,
        }),
      );
    }
    expect(simulation.view('gate').active, isFalse);
    advance(simulation, 13, WorldInputFrame.empty);
    expect(simulation.view('gate').active, isTrue);
  });
  test('rhythm timing counts distinct beats and resets after an incorrect interval', () {
    final room = V2Room()
      ..add(
        ComponentKind.rhythmLock,
        'rhythm',
        6,
        12,
        parameters: {'intervalMs': 200, 'toleranceMs': 50},
      );
    final simulation = engine(room);
    for (var tick = 1; tick <= 49; tick++) {
      final beat = [1, 25, 49].contains(tick);
      advance(
        simulation,
        tick,
        frame(tick, ChannelSource.audioPulse, beat ? 1 : 0, sequence: tick),
      );
      if (tick < 49) expect(simulation.output('rhythm', 'active'), isFalse);
    }
    expect(simulation.output('rhythm', 'active'), isTrue);
    simulation.reset();
    advance(
      simulation,
      50,
      frame(50, ChannelSource.audioPulse, 1, sequence: 50),
    );
    advance(
      simulation,
      51,
      frame(51, ChannelSource.audioPulse, 1, sequence: 51),
    );
    expect(simulation.view('rhythm').progress, closeTo(1 / 3, 1e-8));
    for (var tick = 52; tick <= 90; tick++) {
      advance(simulation, tick, frame(tick, ChannelSource.audioPulse, 0));
    }
    expect(simulation.view('rhythm').progress, 0);
  });
  test('rhythm feedback distinguishes early beats, timeout and lost input', () {
    final simulation = engine(
      V2Room()..add(
        ComponentKind.rhythmLock,
        'rhythm',
        6,
        12,
        parameters: {'beats': 3, 'intervalMs': 500, 'toleranceMs': 200},
      ),
    );
    var tick = 0;
    void step({bool beat = false, bool missing = false}) {
      tick++;
      advance(
        simulation,
        tick,
        missing
            ? WorldInputFrame.empty
            : frame(
                tick,
                ChannelSource.audioPulse,
                beat ? 1 : 0,
                sequence: tick,
              ),
      );
    }

    void wait(int ticks) {
      for (var i = 0; i < ticks; i++) {
        step();
      }
    }

    step(beat: true);
    wait(29);
    step(beat: true); // 250 ms: too early, but starts a new attempt.
    expect(simulation.view('rhythm').beats, 1);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.tooFast);
    wait(59);
    step(beat: true); // 500 ms: valid progress replaces the error at once.
    expect(simulation.view('rhythm').beats, 2);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.none);
    wait(85);
    expect(simulation.view('rhythm').beats, 0);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.timedOut);
    wait(145);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.none);
    step(beat: true);
    step(missing: true);
    expect(simulation.view('rhythm').beats, 0);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.none);
    wait(100);
    expect(simulation.view('rhythm').rhythmFeedback, RhythmFeedback.none);
  });

  test('platforms carry riders continuously, freeze on missing input, and stop before crushing them', () {
    final room = V2Room()
      ..add(
        ComponentKind.railPlatform,
        'rail',
        4,
        10,
        track: [
          {'x': 4, 'y': 10},
          {'x': 20, 'y': 10},
        ],
      );
    room.entity('start')['x'] = 4;
    room.entity('start')['y'] = 9;
    final simulation = LevelSimulation.fromV2(room.level);
    for (var tick = 1; tick <= 120; tick++) {
      simulation.step(
        PlayerInputFrame.idle,
        worldInput: frame(tick, ChannelSource.tiltX, 1000),
      );
    }
    expect(simulation.player.x, closeTo(240, 1e-7));
    expect(simulation.player.y, closeTo(306, 1e-7));
    expect(simulation.player.grounded, isTrue);
    final stopped = simulation.player.x;
    simulation.step(PlayerInputFrame.idle);
    expect(simulation.player.x, closeTo(stopped, 1e-7));
    (room.data['terrain'] as List)[9 * 32 + 10] = 'solid';
    final blocked = LevelSimulation.fromV2(room.level);
    for (var tick = 1; tick <= 400; tick++) {
      blocked.step(
        PlayerInputFrame.idle,
        worldInput: frame(tick, ChannelSource.tiltX, 1000),
      );
    }
    expect(blocked.player.hitbox(tuning).right, lessThanOrEqualTo(320));
    expect(blocked.mechanisms!.view('rail').blocked, isTrue);
    expect(blocked.deaths, 0);
  });
  test('a moving platform stops at a non-rider and a pressure lift carries vertically', () {
    final room = V2Room()..add(ComponentKind.railPlatform, 'rail', 4, 10);
    final simulation = engine(room);
    for (var tick = 1; tick <= 120; tick++) {
      advance(
        simulation,
        tick,
        frame(tick, ChannelSource.tiltX, 1000),
        player: const PlayerKinematicState(x: 260, y: 325),
      );
    }
    expect(simulation.view('rail').x + 96, lessThanOrEqualTo(250));
    expect(simulation.view('rail').blocked, isTrue);
    final liftRoom = V2Room()..add(ComponentKind.pressureLift, 'lift', 4, 12);
    liftRoom.entity('start')['x'] = 4;
    liftRoom.entity('start')['y'] = 11;
    final lift = LevelSimulation.fromV2(liftRoom.level);
    for (var tick = 1; tick <= 120; tick++) {
      lift.step(
        PlayerInputFrame.idle,
        worldInput: frame(tick, ChannelSource.pressure, 1000),
      );
    }
    expect(lift.player.y, closeTo(306, 1e-6));
    expect(lift.player.grounded, isTrue);
  });
  test('bridges charge with wobble grace, expire, and only create a one-way surface outside the player', () {
    final room = V2Room()
      ..add(
        ComponentKind.stabilityBridge,
        'bridge',
        8,
        10,
        parameters: {'chargeMs': 100, 'graceMs': 100, 'holdMs': 500},
      );
    final simulation = engine(room);
    for (var tick = 1; tick <= 18; tick++) {
      advance(
        simulation,
        tick,
        frame(tick, ChannelSource.stability, tick > 6 && tick <= 12 ? 0 : 1000),
      );
    }
    expect(simulation.output('bridge', 'active'), isTrue);
    const probe = Aabb(left: 260, top: 319, right: 270, bottom: 321);
    expect(simulation.collision.query(probe), isEmpty);
    expect(simulation.collision.queryLanding(probe, 319), isNotEmpty);
    for (var tick = 19; tick <= 79; tick++) {
      advance(simulation, tick, WorldInputFrame.empty);
    }
    expect(simulation.output('bridge', 'active'), isFalse);
    simulation.reset();
    for (var tick = 80; tick <= 91; tick++) {
      advance(
        simulation,
        tick,
        frame(tick, ChannelSource.stability, 1000),
        player: const PlayerKinematicState(x: 270, y: 325),
      );
    }
    expect(simulation.output('bridge', 'active'), isFalse);
    advance(simulation, 92, WorldInputFrame.empty);
    expect(simulation.output('bridge', 'active'), isTrue);
  });
  test('closing a gate waits for the player to leave rather than embedding a collider', () {
    final room = V2Room()..add(ComponentKind.gate, 'gate', 8, 10);
    final simulation = engine(room);
    const inside = PlayerKinematicState(x: 270, y: 340);
    advance(simulation, 1, WorldInputFrame.empty, player: inside);
    expect(simulation.view('gate').blocked, isTrue);
    expect(simulation.collision.overlaps(inside.hitbox(tuning)), isFalse);
    advance(simulation, 2, WorldInputFrame.empty);
    expect(simulation.view('gate').active, isFalse);
    expect(simulation.collision.overlaps(inside.hitbox(tuning)), isTrue);
  });
  test('wind changes real jump acceleration while missing or denied input does not', () {
    final room = V2Room();
    final wind = room.add(
      ComponentKind.windField,
      'wind',
      0,
      10,
      parameters: {'axis': 'vertical', 'force': 1200},
    );
    wind['width'] = 8;
    wind['height'] = 7;
    final assisted = LevelSimulation.fromV2(room.level);
    final normal = LevelSimulation.fromV2(room.level);
    assisted.step(PlayerInputFrame.idle);
    normal.step(PlayerInputFrame.idle);
    for (var tick = 2; tick <= 30; tick++) {
      final movement = PlayerInputFrame(jumpPressed: tick == 2, jumpHeld: true);
      assisted.step(
        movement,
        worldInput: frame(tick, ChannelSource.tiltY, 1000),
      );
      normal.step(
        movement,
        worldInput: frame(
          tick,
          ChannelSource.tiltY,
          1000,
          readiness: InputReadiness.denied,
        ),
      );
    }
    expect(assisted.player.y, lessThan(normal.player.y - 25));
  });
  test('proximity shielding is timed and a region seed changes only with usable derived input', () {
    final room = V2Room()
      ..add(
        ComponentKind.proximityWard,
        'ward',
        6,
        12,
        parameters: {'durationMs': 1000},
      )
      ..add(ComponentKind.regionStar, 'star', 8, 12);
    final simulation = engine(room);
    final first = simulation.step(
      player: traveller,
      input: frame(1, ChannelSource.proximityRelease, 1, sequence: 1),
      tick: 1,
      tuning: tuning,
    );
    expect(first.shielded, isTrue);
    expect(simulation.view('star').seed, 734);
    expect(simulation.output('star', 'active'), isFalse);
    advance(simulation, 2, frame(2, ChannelSource.regionSeed, 321));
    expect(simulation.view('star').seed, 321);
    expect(simulation.output('star', 'active'), isTrue);
    for (var tick = 3; tick <= 122; tick++) {
      advance(simulation, tick, WorldInputFrame.empty);
    }
    expect(simulation.view('ward').active, isFalse);
  });
  test('checkpoints restore mechanism state; manual retry resets it and rejects old pulse input', () {
    final room = V2Room()
      ..add(ComponentKind.checkpoint, 'rest', 5, 16)
      ..add(ComponentKind.spikeUp, 'spike', 8, 16)
      ..add(
        ComponentKind.resonanceSwitch,
        'switch',
        10,
        13,
        parameters: {'cooldownMs': 100},
      )
      ..add(ComponentKind.gate, 'gate', 20, 14)
      ..link('switch', 'pulse', 'gate', 'toggle');
    final simulation = LevelSimulation.fromV2(room.level);
    simulation.step(
      PlayerInputFrame.idle,
      worldInput: frame(1, ChannelSource.motionPulse, 1, sequence: 1),
    );
    expect(simulation.mechanisms!.view('gate').active, isTrue);
    var checkpoint = false;
    for (
      var tick = 0;
      tick < 400 && simulation.phase == LevelPhase.playing;
      tick++
    ) {
      checkpoint |= simulation
          .step(const PlayerInputFrame(horizontal: 1))
          .contains(LevelEvent.checkpoint);
    }
    expect(checkpoint, isTrue);
    expect(simulation.phase, LevelPhase.respawning);
    final duringRespawn = frame(
      simulation.ticks + 20,
      ChannelSource.motionPulse,
      1,
      sequence: 2,
    );
    for (var tick = 0; tick < 42; tick++) {
      simulation.step(PlayerInputFrame.idle, worldInput: duringRespawn);
    }
    expect(simulation.player.x, 176);
    expect(simulation.mechanisms!.view('gate').active, isTrue);
    simulation.step(PlayerInputFrame.idle, worldInput: duringRespawn);
    expect(
      simulation.mechanisms!.view('gate').active,
      isTrue,
      reason: 'A pulse from the death transition must not fire after respawn.',
    );
    simulation.restart();
    expect(simulation.player.x, 80);
    expect(simulation.mechanisms!.view('gate').active, isFalse);
    simulation.step(
      PlayerInputFrame.idle,
      worldInput: frame(1, ChannelSource.motionPulse, 1, sequence: 1),
    );
    expect(simulation.mechanisms!.view('gate').active, isFalse);
  });
  test('voluntary checkpoint return restores saved mechanisms and rejects old input', () {
    final room = V2Room()
      ..add(ComponentKind.checkpoint, 'rest', 5, 16)
      ..add(
        ComponentKind.resonanceSwitch,
        'switch',
        10,
        13,
        parameters: {'cooldownMs': 100},
      )
      ..add(ComponentKind.gate, 'gate', 20, 14)
      ..link('switch', 'pulse', 'gate', 'toggle');
    final sim = LevelSimulation.fromV2(room.level);
    expect(sim.returnToCheckpoint(), isFalse);
    expect(sim.attempts, 1);
    sim.step(
      PlayerInputFrame.idle,
      worldInput: frame(1, ChannelSource.motionPulse, 1, sequence: 1),
    );
    for (var i = 0; i < 120 && sim.player.x < 230; i++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.hasCheckpoint, isTrue);
    final old = frame(sim.ticks + 1, ChannelSource.motionPulse, 1, sequence: 2);
    sim.step(PlayerInputFrame.idle, worldInput: old);
    expect(sim.mechanisms!.view('gate').active, isFalse);
    sim.setPaused(true);
    final ticks = sim.ticks;
    expect(sim.returnToCheckpoint(), isTrue);
    expect(sim.paused, isTrue);
    expect(sim.ticks, ticks);
    expect(sim.attempts, 2);
    expect(sim.deaths, 0);
    expect(sim.isCheckpointVisited(0), isTrue);
    expect(sim.player.x, 176);
    expect(sim.player.velocityX, 0);
    expect(sim.player.velocityY, 0);
    expect(sim.mechanisms!.view('gate').active, isTrue);
    sim.setPaused(false);
    sim.step(PlayerInputFrame.idle, worldInput: old);
    expect(sim.mechanisms!.view('gate').active, isTrue);
    sim.step(
      PlayerInputFrame.idle,
      worldInput: frame(
        sim.ticks + 1,
        ChannelSource.motionPulse,
        1,
        sequence: 3,
      ),
    );
    expect(sim.mechanisms!.view('gate').active, isFalse);
    sim.restart();
    expect(sim.hasCheckpoint, isFalse);
    expect(sim.player.x, 80);
    expect(sim.attempts, 3);
  });

  test('return uses the most recently reached checkpoint and cannot undo completion', () {
    final room = V2Room()
      ..add(ComponentKind.checkpoint, 'first', 4, 16)
      ..add(ComponentKind.checkpoint, 'second', 8, 16);
    final sim = LevelSimulation.fromV2(room.level);
    for (var i = 0; i < 240 && sim.player.x < 320; i++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.isCheckpointVisited(0), isTrue);
    expect(sim.isCheckpointVisited(1), isTrue);
    expect(sim.returnToCheckpoint(), isTrue);
    expect(sim.player.x, 272);
    for (var i = 0; i < 600 && sim.phase != LevelPhase.completed; i++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.phase, LevelPhase.completed);
    final position = sim.player;
    final attempts = sim.attempts;
    expect(sim.returnToCheckpoint(), isFalse);
    expect(sim.player, same(position));
    expect(sim.attempts, attempts);
  });

  test('the exact browser-authored V2 map completes deterministically in the shared mobile simulation', () {
    final level = LevelDocumentV2.parse(
      jsonDecode(
        File('../../docs/evidence/2026-09-08-editor/authored-map.v2.json')
            .readAsStringSync(),
      ),
    );
    List<Object> replay() {
      final simulation = LevelSimulation.fromV2(level);
      var completions = 0;
      for (var tick = 0; tick < 800; tick++) {
        completions += simulation
            .step(const PlayerInputFrame(horizontal: 1))
            .where((event) => event == LevelEvent.completed)
            .length;
      }
      expect(simulation.phase, LevelPhase.completed);
      expect(completions, 1);
      expect(simulation.deaths, 0);
      return [
        level.contentHash,
        simulation.player.x,
        simulation.player.y,
        simulation.ticks,
      ];
    }

    expect(replay(), replay());
  });
}
