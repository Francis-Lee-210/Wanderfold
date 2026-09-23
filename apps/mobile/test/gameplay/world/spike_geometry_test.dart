import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import '../../support/v2_room.dart';

V2Room _room(
  ComponentKind kind, {
  bool embedded = false,
  int definitionVersion = 2,
}) {
  final room = V2Room()..add(kind, 'spike', 8, 16);
  room.entity('spike')['definitionVersion'] = definitionVersion;
  if (embedded) room.data['terrain'][16 * 32 + 8] = 'solid';
  return room;
}

LevelDocumentV1 _v1(V2Room room) => LevelDocumentV1.parse({
  'schemaVersion': 1,
  'dimensions': {'width': 32, 'height': 18, 'tileSize': 32},
  'terrain': room.data['terrain'],
  'objects': [
    for (final entity in room.data['entities'])
      {'kind': entity['kind'], 'x': entity['x'], 'y': entity['y']},
  ],
});

List<LevelGeometry> _geometries(V2Room room) => [
  LevelGeometry.fromV1(_v1(room)),
  LevelGeometry.fromV2(room.level),
];

// Probe relative to the authored cell without depending on its generated box.
Aabb _probe(double x, double y) => Aabb(
  left: 256 + x - .25,
  top: 512 + y - .25,
  right: 256 + x + .25,
  bottom: 512 + y + .25,
);

void main() {
  for (final (kind, base, outsideTip, transverse) in [
    (ComponentKind.spikeUp, (16.0, 28.0), (16.0, -1.0), (2.0, 16.0)),
    (ComponentKind.spikeDown, (16.0, 4.0), (16.0, 33.0), (30.0, 16.0)),
    (ComponentKind.spikeLeft, (28.0, 16.0), (-1.0, 16.0), (16.0, 2.0)),
    (ComponentKind.spikeRight, (4.0, 16.0), (33.0, 16.0), (16.0, 30.0)),
  ]) {
    test(
      '${kind.name} definition 2 catches base-half contact while preserving safe clearance',
      () {
        final hazard = LevelGeometry.fromV2(_room(kind).level).hazards.single;
        final vertical =
            kind == ComponentKind.spikeUp || kind == ComponentKind.spikeDown;
        expect((
          hazard.right - hazard.left,
          hazard.bottom - hazard.top,
        ), vertical ? (22.0, 32.0) : (32.0, 22.0));
        expect(hazard.overlaps(_probe(base.$1, base.$2)), isTrue);
        expect(hazard.overlaps(_probe(outsideTip.$1, outsideTip.$2)), isFalse);
        expect(hazard.overlaps(_probe(transverse.$1, transverse.$2)), isFalse);
        // Both transverse edges retain the five-pixel forgiving margin.
        expect(
          hazard.overlaps(_probe(32 - transverse.$1, 32 - transverse.$2)),
          isFalse,
        );
      },
    );
    test(
      '${kind.name} legacy V1 and definition 1 preserve the original half-cell hazard',
      () {
        final geometries = _geometries(_room(kind, definitionVersion: 1));
        for (final geometry in geometries) {
          final hazard = geometry.hazards.single;
          expect(hazard.overlaps(_probe(base.$1, base.$2)), isFalse);
          expect(
            hazard.overlaps(_probe(outsideTip.$1, outsideTip.$2)),
            isFalse,
          );
          final vertical =
              kind == ComponentKind.spikeUp || kind == ComponentKind.spikeDown;
          expect((
            hazard.right - hazard.left,
            hazard.bottom - hazard.top,
          ), vertical ? (22.0, 16.0) : (16.0, 22.0));
        }
        final v1 = geometries.first.hazards.single;
        final v2 = geometries.last.hazards.single;
        expect(
          (v1.left, v1.top, v1.right, v1.bottom),
          (v2.left, v2.top, v2.right, v2.bottom),
        );
      },
    );
  }

  for (final (kind, expected) in [
    (ComponentKind.spikeUp, (261.0, 502.0, 283.0, 528.0)),
    (ComponentKind.spikeDown, (261.0, 528.0, 283.0, 554.0)),
    (ComponentKind.spikeLeft, (246.0, 517.0, 272.0, 539.0)),
    (ComponentKind.spikeRight, (272.0, 517.0, 298.0, 539.0)),
  ]) {
    test(
      'embedded ${kind.name} retains its ten-pixel protrusion and sixteen-pixel interior',
      () {
        for (final geometry in [
          ..._geometries(_room(kind, embedded: true, definitionVersion: 1)),
          LevelGeometry.fromV2(_room(kind, embedded: true).level),
        ]) {
          final hazard = geometry.hazards.single;
          expect((
            hazard.left,
            hazard.top,
            hazard.right,
            hazard.bottom,
          ), expected);
        }
      },
    );
  }

  for (final version in [1, 2]) {
    LevelSimulation simulation() {
      final room = _room(ComponentKind.spikeUp);
      return version == 1
          ? LevelSimulation(geometry: LevelGeometry.fromV1(_v1(room)))
          : LevelSimulation.fromV2(room.level);
    }

    test(
      'V$version ordinary walking into a ground spike kills and restores spawn',
      () {
        final sim = simulation();
        for (
          var tick = 0;
          tick < 240 && sim.phase == LevelPhase.playing;
          tick++
        ) {
          sim.step(const PlayerInputFrame(horizontal: 1));
        }
        expect(sim.phase, LevelPhase.respawning);
        expect(sim.deaths, 1);
        expect(sim.player.x, lessThan(256));
        for (var tick = 0; tick < 42; tick++) {
          sim.step(PlayerInputFrame.idle);
        }
        expect(sim.phase, LevelPhase.playing);
        expect(sim.player.x, 80);
        expect(sim.attempts, 2);
      },
    );

    test(
      'V$version an ordinary held jump clears the ground spike and reaches the goal',
      () {
        final sim = simulation();
        while (sim.player.x < 208 && sim.ticks < 240) {
          sim.step(const PlayerInputFrame(horizontal: 1));
        }
        expect(sim.player.grounded, isTrue);
        sim.step(
          const PlayerInputFrame(
            horizontal: 1,
            jumpPressed: true,
            jumpHeld: true,
          ),
        );
        for (var tick = 0; tick < 180 && !sim.player.grounded; tick++) {
          sim.step(const PlayerInputFrame(horizontal: 1, jumpHeld: true));
        }
        expect(sim.deaths, 0);
        expect(sim.player.grounded, isTrue);
        expect(sim.player.x, greaterThan(288 + sim.tuning.playerHalfWidth));
        sim.step(const PlayerInputFrame(horizontal: 1, jumpReleased: true));
        for (
          var tick = 0;
          tick < 600 && sim.phase == LevelPhase.playing;
          tick++
        ) {
          sim.step(const PlayerInputFrame(horizontal: 1));
        }
        expect(sim.phase, LevelPhase.completed);
        expect(sim.deaths, 0);
      },
    );
  }
}
