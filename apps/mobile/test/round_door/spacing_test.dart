import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_encounters.dart';

import 'route_test.dart' show loadStage;

void main() {
  test('round-door maps within the public budget retain explicit official identity', () async {
    final stage = await loadStage();
    final data = stage.sections
        .firstWhere((s) => s.zone == 'companions')
        .document
        .toJson();
    expect(LevelDocumentV2.officialRoundDoorRegion(data).width, 180);
    expect(LevelDocumentV2.parse(data).width, 180);
    expect(LevelDocumentV2.parse(data).officialRegion, false);
    expect(LevelDocumentV2.officialRoundDoorRegion(data).officialRegion, true);
    expect(
      () => LevelDocumentV2.officialGlowwormRegion(data),
      throwsA(isA<LevelFormatException>()),
    );
    for (final invalid in [
      {...data, 'officialRegion': true},
      {...data, 'assetPackId': 'glowworm-gouache-v1'},
      {
        ...data,
        'dimensions': {...data['dimensions']! as Map, 'width': 513},
      },
      {
        ...data,
        'dimensions': {...data['dimensions']! as Map, 'height': 49},
      },
    ]) {
      expect(
        () => LevelDocumentV2.officialRoundDoorRegion(invalid),
        throwsA(isA<LevelFormatException>()),
      );
    }
  });

  test(
    'all four long orchard refuges are jumpable and safe for a delivery cycle',
    () async {
      final s = (await loadStage()).sections.first;
      for (final tile in [41, 51, 82, 95]) {
        final w = LevelSimulation.fromV2(s.document)
          ..placeAtSafeSupport(x: tile * 32 - 35, feet: 480);
        w.step(PlayerInputFrame.idle);
        for (var i = 0; i < 120; i++) {
          w.step(
            PlayerInputFrame(
              horizontal: i < 48 ? 1 : 0,
              jumpPressed: i == 0,
              jumpHeld: true,
            ),
          );
        }
        expect(w.player.grounded, true);
        expect(w.player.y + 14, 416, reason: 'refuge $tile');
        final encounters = RoundDoorEncounters(s.course);
        for (var i = 0; i < 1120; i++) {
          encounters.step();
          w.step(PlayerInputFrame.idle, encounterHazards: encounters.hazards);
        }
        expect(w.deaths, 0, reason: 'refuge $tile');
        expect(w.player.y + 14, 416);
      }
    },
  );

  test(
    'both delivery lanes leave a distinct safe checkpoint approach',
    () async {
      final s = (await loadStage()).sections.first;
      expect(s.document.width, 130);
      final checkpoints = s.document.entities
          .where((e) => e.kind == ComponentKind.checkpoint)
          .toList();
      for (final route in s.course.deliveries) {
        final checkpoint = checkpoints.lastWhere(
          (e) => (e.x + 1) * 32 < route.left,
        );
        // Painted cellar extends 60 units before its route, lamp is 31 units wide.
        expect(route.left - 60 - (checkpoint.x * 32 + 31), greaterThan(190));
        final w = LevelSimulation.fromV2(s.document)
          ..placeAtSafeSupport(x: checkpoint.x * 32 + 16, feet: 480);
        final encounters = RoundDoorEncounters(s.course);
        for (var i = 0; i < 1200; i++) {
          encounters.step();
          w.step(PlayerInputFrame.idle, encounterHazards: encounters.hazards);
        }
        expect(w.deaths, 0);
        expect(w.player.grounded, true);
        expect(w.exportCheckpoint(), isNotNull);
      }
    },
  );

  test(
    'every orchard cellar has ground beneath its complete painted footprint',
    () async {
      final s = (await loadStage()).sections.first;
      final world = LevelSimulation.fromV2(s.document);
      for (final route in s.course.deliveries) {
        for (final mouth in [route.left, route.right]) {
          // Include a 16-unit soil margin outside the 120-unit-wide cellar.
          for (var x = mouth - 76; x <= mouth + 76; x += 4) {
            expect(
              world.geometry.collision.overlaps(
                Aabb(left: x, right: x + 1, top: 480, bottom: 481),
              ),
              true,
              reason: '${route.id} mouth=$mouth unsupported x=$x',
            );
          }
        }
      }
    },
  );

  test(
    'final fire mouth is unobstructed and the upper escape shelf remains',
    () async {
      final s = (await loadStage()).sections.firstWhere(
        (s) => s.zone == 'companions',
      );
      final rescue = s.course.rescue!;
      final vent = s.document.entities.firstWhere(
        (e) => e.id == rescue.protectionVent,
      );
      final w = LevelSimulation.fromV2(s.document);
      expect(vent.height, 2);
      expect(
        rescue.fireShelf.left - (vent.x + vent.width) * 32,
        greaterThanOrEqualTo(32),
      );
      final bridge = w.mechanisms!.view(rescue.rescueBridge);
      expect(
        bridge.activationBounds!.left - rescue.fireShelf.right,
        greaterThanOrEqualTo(240),
      );
      expect(
        w.geometry.collision.overlaps(
          Aabb(
            left: vent.x * 32.0,
            right: (vent.x + vent.width) * 32.0,
            top: 416,
            bottom: 479,
          ),
        ),
        false,
      );
      expect(
        w.geometry.collision.queryLanding(
          Aabb(
            left: rescue.fireShelf.left + 10,
            right: rescue.fireShelf.right - 10,
            top: rescue.fireShelf.top - 1,
            bottom: rescue.fireShelf.top + 1,
          ),
          rescue.fireShelf.top - 1,
        ),
        isNotEmpty,
      );
    },
  );

  for (final zone in ['causeway', 'companions']) {
    test(
      '$zone has consecutive independently cracking stones; running beats collapse',
      () async {
        final s = (await loadStage()).sections.firstWhere(
          (s) => s.zone == zone,
        );
        final rocks = s.document.entities
            .where((e) => e.kind == ComponentKind.crumblingLedge)
            .toList();
        expect(rocks.length, inInclusiveRange(3, 4));
        for (var i = 1; i < rocks.length; i++) {
          expect(rocks[i].x, rocks[i - 1].x + rocks[i - 1].width);
        }
        final first = rocks.first, last = rocks.last;
        final w = LevelSimulation.fromV2(s.document)
          ..placeAtSafeSupport(x: first.x * 32 - 40, feet: 480);
        for (
          var i = 0;
          i < 300 && w.player.x < (last.x + last.width) * 32 - 22;
          i++
        ) {
          w.step(const PlayerInputFrame(horizontal: 1));
        }
        expect(w.deaths, 0);
        expect(w.player.y + 14, 480);
        expect(w.player.x, greaterThan(last.x * 32));
        expect(w.cavern!.collapsed(first), true);
        expect(w.cavern!.collapsed(last), false);
        final idle = LevelSimulation.fromV2(s.document)
          ..placeAtSafeSupport(x: first.x * 32 + 32, feet: 480);
        for (var i = 0; i < 100; i++) {
          idle.step(PlayerInputFrame.idle);
        }
        expect(idle.cavern!.collapsed(first), true);
        expect(idle.player.y + 14, greaterThan(480));
      },
    );
  }

  test(
    'irregular lava stays below its ceiling and contacts every flooded stance',
    () async {
      final s = (await loadStage()).sections.firstWhere(
        (s) => s.zone == 'causeway',
      );
      final e = RoundDoorEncounters(s.course);
      final w = LevelSimulation.fromV2(s.document)
        ..placeAtSafeSupport(x: 2450, feet: 416);
      e.prepareTide(w);
      e.ticks = 500;
      final surface = e.tideSurface;
      expect(surface.map((b) => b.top).toSet().length, greaterThan(3));
      expect(surface.every((b) => b.top >= e.tideBounds!.top), true);
      for (var x = e.tideBounds!.left; x < e.tideBounds!.right - 20; x++) {
        final body = Aabb(left: x, right: x + 20, top: 388, bottom: 416);
        expect(
          surface.any((b) => b.overlaps(body)),
          true,
          reason: 'flooded x=$x',
        );
      }
    },
  );
}
