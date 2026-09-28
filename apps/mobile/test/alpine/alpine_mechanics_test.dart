import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

Map<String, Object?> entity(
  ComponentKind kind,
  String id,
  int x,
  int y, {
  int? width,
  int? height,
  Map<String, Object?> parameters = const {},
}) {
  final d = ComponentCatalogue.standard.components[kind]!;
  final source = d.sources.firstOrNull;
  return {
    'id': id,
    'kind': kind.name,
    'definitionVersion': d.supportedVersions.last,
    'x': x,
    'y': y,
    'width': width ?? d.width[2],
    'height': height ?? d.height[2],
    'rotation': 0,
    'parameters': {...d.defaults, ...parameters},
    'binding': source?.name,
    'activation': source == null
        ? null
        : {'x': x, 'y': y, 'width': 1, 'height': 1},
    'track': <Object>[],
  };
}

LevelDocumentV2 level(List<Map<String, Object?>> extras) {
  final sources = {
    for (final e in extras)
      if (e['binding'] != null) e['binding'] as String,
  };
  return LevelDocumentV2.parse({
    'schemaVersion': 2,
    'rulesVersion': 'swaybound-1',
    'assetPackId': 'alpine-gouache-v1',
    'themeId': 'alpine-snow',
    'title': 'Alpine test',
    'dimensions': {'width': 24, 'height': 64, 'tileSize': 32},
    'terrain': List.generate(24 * 64, (i) => i ~/ 24 == 62 ? 'solid' : 'empty'),
    'decorations': {
      'back': List.filled(24 * 64, 'none'),
      'front': List.filled(24 * 64, 'none'),
    },
    'channels': [
      for (final source in sources)
        {
          'id': source,
          'source': source,
          'fallback': ComponentCatalogue
              .standard
              .channels[ChannelSource.values.byName(source)]!['fallback'],
        },
    ],
    'entities': [
      entity(ComponentKind.playerSpawn, 'spawn', 3, 61),
      entity(ComponentKind.goal, 'goal', 20, 1),
      ...extras,
    ],
    'links': <Object>[],
  });
}

WorldInputFrame sound(
  int tick, {
  int level = 0,
  int pulse = 0,
  int sequence = 0,
}) => WorldInputFrame({
  ChannelSource.audioPulse: WorldSample(
    value: pulse,
    tick: tick,
    sequence: sequence,
    origin: WorldInputOrigin.equivalent,
  ),
  ChannelSource.audioLevel: WorldSample(
    value: level,
    tick: tick,
    origin: WorldInputOrigin.equivalent,
  ),
});

void main() {
  const tuning = GameTuning();
  final empty = SolidTileCollisionWorld.empty();
  final wall = entity(ComponentKind.climbWall, 'wall', 4, 10, height: 30);
  final pin = entity(ComponentKind.piton, 'pin', 4, 21);
  test('wall and storm voice actions do not also ignite the carried torch', () {
    final map = level([
      entity(ComponentKind.climbWall, 'wall', 4, 48, width: 2, height: 14),
      entity(ComponentKind.piton, 'pin', 4, 61),
      entity(ComponentKind.headlamp, 'torch', 0, 0, width: 24, height: 64),
      entity(ComponentKind.blizzard, 'storm', 10, 59, width: 4, height: 3),
    ]);
    final climbing = LevelSimulation.fromV2(map)
      ..placeAtSafeSupport(x: 144, feet: 1984);
    climbing.step(
      PlayerInputFrame.idle,
      climbIntent: -1,
      worldInput: sound(1, pulse: 1, sequence: 1),
    );
    expect(climbing.alpine!.confirmed, {'pin'});
    expect(climbing.cavern!.lampSeconds, 0);
    final walking = LevelSimulation.fromV2(map)
      ..placeAtSafeSupport(x: 240, feet: 1984);
    walking.step(
      PlayerInputFrame.idle,
      worldInput: sound(1, pulse: 1, sequence: 1),
    );
    expect(walking.cavern!.lampSeconds, greaterThan(0));
    final storm = LevelSimulation.fromV2(map)
      ..placeAtSafeSupport(x: 352, feet: 1984);
    storm.step(
      PlayerInputFrame.idle,
      worldInput: sound(1, level: 700, pulse: 1, sequence: 1),
    );
    expect(storm.alpine!.resisting, true);
    expect(storm.cavern!.lampSeconds, 0);
  });
  test(
    'climbing requires wall contact; voice cannot move the traveller upward',
    () {
      final rules = AlpineMechanics(level([wall, pin]));
      const p = PlayerKinematicState(x: 144, y: 700);
      rules.prepare(
        p,
        PlayerInputFrame.idle,
        0,
        sound(1, pulse: 1, sequence: 1),
        1,
        tuning,
      );
      expect(rules.climbing, false);
      expect(rules.confirmed, isEmpty);
      rules.prepare(p, PlayerInputFrame.idle, -1, sound(2), 2, tuning);
      expect(rules.climbing, true);
      final next = rules.settle(p, p, -1, tuning, empty);
      expect(next.y, closeTo(700 - 64 / 120, .0001));
      rules.prepare(
        next,
        PlayerInputFrame.idle,
        0,
        sound(3, pulse: 1, sequence: 2),
        3,
        tuning,
      );
      expect(rules.confirmed, {'pin'});
      expect(rules.settle(next, next, 0, tuning, empty).y, next.y);
      rules.reset(4);
      const away = PlayerKinematicState(x: 400, y: 700);
      rules.prepare(away, PlayerInputFrame.idle, -1, sound(5), 5, tuning);
      expect(rules.climbing, false);
    },
  );
  test(
    'a fresh pulse confirms only one reachable pin and pause rejects old sound',
    () {
      final rules = AlpineMechanics(
        level([wall, pin, entity(ComponentKind.piton, 'next', 4, 18)]),
      );
      const p = PlayerKinematicState(x: 144, y: 688);
      rules.prepare(
        p,
        PlayerInputFrame.idle,
        -1,
        sound(1, pulse: 1, sequence: 1),
        1,
        tuning,
      );
      expect(rules.confirmed, {'pin'});
      final up = p.copyWith(y: 592);
      rules.prepare(
        up,
        PlayerInputFrame.idle,
        -1,
        sound(2, pulse: 1, sequence: 1),
        2,
        tuning,
      );
      expect(rules.confirmed, {'pin'});
      rules.discardInput(2);
      rules.prepare(
        up,
        PlayerInputFrame.idle,
        0,
        sound(2, pulse: 1, sequence: 2),
        3,
        tuning,
      );
      expect(rules.confirmed, {'pin'});
      rules.prepare(
        up,
        PlayerInputFrame.idle,
        0,
        sound(4, pulse: 1, sequence: 3),
        4,
        tuning,
      );
      expect(rules.confirmed, {'pin', 'next'});
    },
  );
  test(
    'confirmed rope arrests a fall; retry restores only checkpoint protection',
    () {
      final rules = AlpineMechanics(level([wall, pin]));
      const p = PlayerKinematicState(x: 144, y: 688);
      rules.prepare(
        p,
        PlayerInputFrame.idle,
        -1,
        sound(1, pulse: 1, sequence: 1),
        1,
        tuning,
      );
      rules.prepare(
        p,
        const PlayerInputFrame(jumpPressed: true),
        0,
        sound(2),
        2,
        tuning,
      );
      final caught = rules.settle(
        p.copyWith(y: 799),
        p.copyWith(y: 850),
        0,
        tuning,
        empty,
      );
      expect(caught.y, closeTo(800, .001));
      expect(rules.ropeTaut, true);
      rules.reset(3);
      expect(rules.confirmed, isEmpty);
      rules.prepare(
        p,
        PlayerInputFrame.idle,
        -1,
        sound(4, pulse: 1, sequence: 2),
        4,
        tuning,
      );
      rules.captureCheckpoint();
      final saved = rules.exportCheckpoint();
      final restored = AlpineMechanics(level([wall, pin]));
      restored.importCheckpoint(saved);
      restored.reset(5);
      expect(restored.confirmed, {'pin'});
      restored.fatal(p, p.copyWith(grounded: true), tuning, empty);
      expect(
        restored.anchorId,
        isNull,
        reason: 'A safe landing releases the old rope rather than making later unrelated falls immune',
      );
      expect(
        () => restored.importCheckpoint({
          'pins': ['missing'],
          'anchor': 'missing',
        }),
        throwsFormatException,
      );
    },
  );
  test('high drops fail before landing while ordinary jumps remain safe', () {
    final rules = AlpineMechanics(
      level([entity(ComponentKind.fallZone, 'fall', 0, 0)]),
    );
    const p = PlayerKinematicState(x: 144, y: 600, grounded: true);
    expect(
      rules.fatal(p, p.copyWith(y: 605, grounded: false), tuning, empty),
      false,
    );
    expect(
      rules.fatal(
        p.copyWith(grounded: false),
        p.copyWith(y: 750, grounded: false),
        tuning,
        empty,
      ),
      false,
    );
    expect(
      rules.fatal(
        p.copyWith(grounded: false),
        p.copyWith(y: 850, grounded: true),
        tuning,
        empty,
      ),
      true,
    );
  });
  test('blizzard requires maintained sound with breathing grace and clears on pause', () {
    final rules = AlpineMechanics(
      level([entity(ComponentKind.blizzard, 'storm', 4, 10)]),
    );
    const p = PlayerKinematicState(x: 160, y: 360);
    rules.prepare(p, PlayerInputFrame.idle, 0, sound(1), 1, tuning);
    expect(
      rules.groundInput(const PlayerInputFrame(horizontal: 1)).horizontal,
      lessThan(0),
    );
    rules.prepare(p, PlayerInputFrame.idle, 0, sound(2, level: 600), 2, tuning);
    expect(rules.resisting, true);
    for (var tick = 3; tick < 80; tick++) {
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(tick), tick, tuning);
    }
    expect(rules.resisting, true);
    rules.discardInput(80);
    rules.prepare(
      p,
      PlayerInputFrame.idle,
      0,
      sound(80, level: 600),
      81,
      tuning,
    );
    expect(rules.resisting, false);
  });
  test(
    'falling rocks warn, fall, then leave a clear interval; roofs shelter',
    () {
      final rules = AlpineMechanics(
        level([entity(ComponentKind.rockfall, 'rock', 4, 10)]),
      );
      const p = PlayerKinematicState(x: 176, y: 480);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(1), 1, tuning);
      expect(rules.hazards.single.phase, AlpineHazardPhase.warning);
      expect(rules.fatal(p, p, tuning, empty), false);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(300), 300, tuning);
      expect(rules.hazards.single.phase, AlpineHazardPhase.falling);
      expect(rules.fatal(p, p, tuning, empty), true);
      final roof = SolidTileCollisionWorld(
        tileSize: 32,
        solidTiles: {TileCoordinate(5, 12)},
      );
      expect(rules.fatal(p, p, tuning, roof), false);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(650), 650, tuning);
      expect(rules.hazards.single.phase, AlpineHazardPhase.clear);
    },
  );
  test('shared simulation constructs all additive components without changing legacy movement', () {
    final sim = LevelSimulation.fromV2(level([wall, pin]));
    for (var i = 0; i < 20; i++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.player.grounded, true);
    expect(sim.deaths, 0);
    expect(sim.alpine, isNotNull);
  });
}
