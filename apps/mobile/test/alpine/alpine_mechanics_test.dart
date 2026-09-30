import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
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
  test(
    'snowballs warn, fall as a compact round body, then leave a clear interval',
    () {
      final rules = AlpineMechanics(
        level([
          entity(
            ComponentKind.avalanche,
            'snowball',
            4,
            10,
            width: 4,
            height: 12,
          ),
        ]),
      );
      const p = PlayerKinematicState(x: 192, y: 480);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(1), 1, tuning);
      expect(rules.hazards.single.phase, AlpineHazardPhase.warning);
      expect(rules.fatal(p, p, tuning, empty), false);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(400), 400, tuning);
      final f = rules.hazards.single.front!;
      expect((f.right - f.left, f.bottom - f.top), (72, 72));
      final center = PlayerKinematicState(
        x: (f.left + f.right) / 2,
        y: (f.top + f.bottom) / 2,
      );
      expect(rules.fatal(center, center, tuning, empty), true);
      final beside = center.copyWith(x: f.right + tuning.playerHalfWidth + 1);
      expect(rules.fatal(beside, beside, tuning, empty), false);
      final corner = center.copyWith(
        x: f.right + tuning.playerHalfWidth - 1,
        y: f.top - tuning.playerHalfHeight + 1,
      );
      expect(rules.fatal(corner, corner, tuning, empty), false);
      rules.prepare(p, PlayerInputFrame.idle, 0, sound(700), 700, tuning);
      expect(rules.hazards.single.phase, AlpineHazardPhase.clear);
    },
  );
  test(
    'a crumble timer starts on support, never while jumping up through it',
    () {
      final rules = CavernMechanics(
        level([entity(ComponentKind.crumblingLedge, 'ledge', 4, 10)]),
      );
      final rock = rules.of(ComponentKind.crumblingLedge).single;
      const rising = PlayerKinematicState(x: 160, y: 306, velocityY: -200);
      rules.prepare(
        rising,
        PlayerInputFrame.idle,
        WorldInputFrame.empty,
        1,
        tuning,
        empty,
        transport: false,
      );
      expect(rules.crackFraction(rock), 0);
      final landed = rising.copyWith(grounded: true, velocityY: 0);
      rules.prepare(
        landed,
        PlayerInputFrame.idle,
        WorldInputFrame.empty,
        2,
        tuning,
        empty,
        transport: false,
      );
      expect(rules.crackFraction(rock), greaterThan(0));
      for (var tick = 3; tick < 160; tick++) {
        rules.prepare(
          rising.copyWith(x: 300),
          PlayerInputFrame.idle,
          WorldInputFrame.empty,
          tick,
          tuning,
          empty,
          transport: false,
        );
      }
      expect(rules.collapsed(rock), true);
      rules.reset(160);
      expect(rules.collapsed(rock), false);
    },
  );
  final wall = entity(ComponentKind.climbWall, 'wall', 4, 10, height: 30);
  final pin = entity(ComponentKind.piton, 'pin', 4, 21);
  test(
    'thin alpine rock shelves can be jumped through from below and landed on',
    () {
      final raw = level([]).toJson();
      final terrain = List<String>.from(raw['terrain'] as List);
      for (var x = 3; x < 7; x++) {
        terrain[60 * 24 + x] = 'oneWay';
      }
      final world = LevelSimulation.fromV2(
        LevelDocumentV2.parse({...raw, 'terrain': terrain}),
      )..placeAtSafeSupport(x: 144, feet: 1984);
      var above = false;
      for (var i = 0; i < 130; i++) {
        world.step(PlayerInputFrame(jumpPressed: i == 0, jumpHeld: i < 90));
        if (world.player.y + 14 < 1920) above = true;
      }
      expect(above, true);
      expect(world.player.grounded, true);
      expect(world.player.y + 14, closeTo(1920, .1));
    },
  );
  test('direction and Jump pushes off, catches the other wall, or returns on the rope', () {
    final map = level([
      entity(ComponentKind.climbWall, 'departure', 4, 35, width: 2, height: 27),
      entity(ComponentKind.climbWall, 'arrival', 8, 25, width: 2, height: 37),
      entity(
        ComponentKind.piton,
        'clip',
        4,
        45,
        parameters: {'ropeLength': 176},
      ),
      entity(ComponentKind.fallZone, 'fall', 0, 0, width: 24, height: 64),
    ]);
    LevelSimulation begin() {
      final world = LevelSimulation.fromV2(map)
        ..placeAtSafeSupport(x: 144, feet: 1984);
      for (var i = 0; i < 1100 && world.player.y > 1456; i++) {
        world.step(PlayerInputFrame.idle, climbIntent: -1);
      }
      world.step(
        PlayerInputFrame.idle,
        climbIntent: -1,
        worldInput: sound(world.ticks + 1, pulse: 1, sequence: 1),
      );
      expect(world.alpine!.anchorId, 'clip');
      world.step(
        const PlayerInputFrame(
          horizontal: 1,
          jumpPressed: true,
          jumpHeld: true,
        ),
      );
      expect(world.player.velocityY, lessThan(-500));
      expect(world.alpine!.climbing, false);
      return world;
    }

    final crossed = begin();
    for (var i = 0; i < 100 && crossed.alpine!.wall?.id != 'arrival'; i++) {
      crossed.step(
        const PlayerInputFrame(horizontal: 1, jumpHeld: true),
        climbIntent: -1,
      );
    }
    expect(crossed.alpine!.wall?.id, 'arrival');
    expect(crossed.deaths, 0);
    final missed = begin();
    for (var i = 0; i < 240 && !missed.alpine!.ropeTaut; i++) {
      missed.step(PlayerInputFrame(horizontal: i < 26 ? 1 : 0, jumpHeld: true));
    }
    expect(missed.alpine!.ropeTaut, true);
    expect(missed.deaths, 0);
    for (var i = 0; i < 400 && !missed.alpine!.climbing; i++) {
      missed.step(PlayerInputFrame.idle, climbIntent: -1);
    }
    expect(
      missed.alpine!.climbing,
      true,
      reason:
          'Up regains a reachable wall after the rope catches the missed jump',
    );
    expect(missed.deaths, 0);
  });
  test('wall and storm voice actions do not also ignite the carried torch', () {
    final map = level([
      entity(ComponentKind.climbWall, 'wall', 4, 48, width: 2, height: 14),
      entity(ComponentKind.piton, 'pin', 4, 61),
      entity(ComponentKind.headlamp, 'torch', 0, 0, width: 24, height: 64),
      entity(ComponentKind.blizzard, 'storm', 10, 59, width: 4, height: 3),
      entity(ComponentKind.slope, 'slope', 10, 59, width: 4, height: 3),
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
      ..placeAtSafeSupport(x: 310, feet: 1984);
    storm.step(PlayerInputFrame.idle, worldInput: sound(1, level: 700));
    for (var i = 0; i < 35; i++) {
      storm.step(
        const PlayerInputFrame(horizontal: 1),
        worldInput: sound(storm.ticks + 1, level: 700, pulse: 0),
      );
    }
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
        'pin',
        reason: 'A departure shelf keeps the clip for the next leap',
      );
      restored.fatal(p, p.copyWith(x: 400, grounded: true), tuning, empty);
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
  test('overlapping storm never overrides cliff climbing', () {
    final rules = AlpineMechanics(
      level([wall, entity(ComponentKind.blizzard, 'storm', 4, 10, height: 30)]),
    );
    const p = PlayerKinematicState(x: 144, y: 688);
    rules.prepare(p, PlayerInputFrame.idle, -1, sound(1), 1, tuning);
    expect(rules.climbing, true);
    expect(rules.storm, isNull);
    expect(rules.resisting, false);
    expect(rules.settle(p, p, -1, tuning, empty).y, lessThan(p.y));
    rules.prepare(
      p,
      PlayerInputFrame.idle,
      -1,
      sound(2, level: 700),
      2,
      tuning,
    );
    expect(rules.resisting, false);
    expect(rules.settle(p, p, 0, tuning, empty).y, p.y);
  });
  test('storm affects grounded slope contact only, not flat ground, jumping or ropes', () {
    final rules = AlpineMechanics(
      level([
        entity(ComponentKind.slope, 'snow-slope', 4, 10, width: 6, height: 3),
        entity(ComponentKind.blizzard, 'storm', 4, 10, width: 6, height: 8),
      ]),
    );
    final p = PlayerKinematicState(
      x: 160,
      y: 416 - (32 + tuning.playerHalfWidth) * .5 - tuning.playerHalfHeight,
      grounded: true,
    );
    void prepare(
      PlayerKinematicState player, {
      PlayerInputFrame input = PlayerInputFrame.idle,
    }) => rules.prepare(player, input, 0, sound(1, level: 700), 1, tuning);
    prepare(p);
    expect(rules.resisting, true);
    expect(
      rules.groundInput(const PlayerInputFrame(horizontal: 1)).horizontal,
      1,
    );
    prepare(p.copyWith(y: p.y + 60));
    expect(rules.storm, isNull);
    prepare(p.copyWith(grounded: false));
    expect(rules.resisting, false);
    prepare(p, input: const PlayerInputFrame(horizontal: 1, jumpPressed: true));
    expect(rules.storm, isNull);
    rules.ropeTaut = true;
    prepare(p);
    expect(rules.resisting, false);
  });
  test('blizzard requires maintained sound with breathing grace and clears on pause', () {
    final rules = AlpineMechanics(
      level([
        entity(ComponentKind.slope, 'snow-slope', 4, 10, width: 6, height: 3),
        entity(ComponentKind.blizzard, 'storm', 4, 10),
      ]),
    );
    final p = PlayerKinematicState(
      x: 160,
      y: 416 - (32 + tuning.playerHalfWidth) * .5 - tuning.playerHalfHeight,
      grounded: true,
    );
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
