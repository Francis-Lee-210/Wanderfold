import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/alpine_stage.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

Future<AlpineStage> loadStage() =>
    AlpineStage.load((p) => File(p).readAsString());

void main() {
  test('bounded ascent routes can be climbed using movement and author signals', () async {
    final stage = await loadStage();
    final timings = <Map<String, Object>>[];
    final routes = jsonDecode(
      File('../../art/alpine-ascent/production/route-anchors.json')
          .readAsStringSync(),
    ) as Map;
    for (final index in [0, 1, 3, 4]) {
      final section = stage.sections[index];
      final world = LevelSimulation.fromV2(section.document);
      final points = (routes[section.zone] as List).cast<Map>().toList();
      final goalX =
          (section.document.entities
                  .singleWhere((e) => e.kind == ComponentKind.goal)
                  .x +
              .5) *
          32;
      var target = 1, held = 0, stationTicks = 0;
      for (
        var i = 0;
        i < 36000 && world.phase != LevelPhase.completed && world.deaths == 0;
        i++
      ) {
        final p = world.player,
            feet = p.y + world.playerTuning.playerHalfHeight;
        if (p.grounded &&
            ((feet - (points[target]['feet'] as num)).abs() < 2 ||
                target + 1 < points.length &&
                    points[target + 1]['kind'] == 'slope' &&
                    world.alpine!.slopeUnder(p, world.playerTuning) != null) &&
            (p.x - (points[target]['x'] as num)).abs() <
                (points[target]['kind'] == 'wall' ||
                        target + 1 < points.length &&
                            points[target + 1]['kind'] == 'slope'
                    ? 100
                    : 18) &&
            target < points.length - 1) {
          target++;
        }
        final next = points[target];
        final dx =
            (target == points.length - 1 &&
                    p.grounded &&
                    (feet - (next['feet'] as num)).abs() < 2
                ? goalX
                : (next['x'] as num)) -
            p.x;
        final near = world.nearbyStations;
        final solving = near.any((id) => !world.mechanisms!.view(id).active);
        stationTicks = solving ? stationTicks + 1 : 0;
        final onWall = next['kind'] == 'wall';
        final climbing = onWall && (world.alpine!.climbing || dx.abs() < 8);
        final higher = (next['feet'] as num) < feet - 5;
        final waitForHazard =
            p.grounded &&
            world.alpine!.hazards.any((h) {
              final e = h.entity;
              final left = e.kind == ComponentKind.rockfall
                  ? (e.x + e.width / 2) * 32 - 24
                  : e.x * 32.0 - 12;
              final right = e.kind == ComponentKind.rockfall
                  ? left + 48
                  : (e.x + e.width) * 32.0 + 12;
              final crosses =
                  math.min(p.x, p.x + dx) < right &&
                  math.max(p.x, p.x + dx) > left &&
                  feet > e.y * 32 &&
                  (next['feet'] as num) < (e.y + e.height) * 32 + 40;
              return crosses &&
                  (h.phase == AlpineHazardPhase.warning ||
                      h.phase == AlpineHazardPhase.falling &&
                          h.front!.top < feet + 40);
            });
        final waiting = solving || waitForHazard;
        final ahead = p.x + dx.sign * 20;
        final gap = world.geometry.collision
            .queryLanding(
              Aabb(
                left: ahead - 2,
                top: feet - 1,
                right: ahead + 2,
                bottom: feet + 4,
              ),
              feet - 1,
            )
            .isEmpty;
        final launch =
            p.grounded &&
            next['kind'] != 'slope' &&
            (higher || gap) &&
            (gap || dx.abs() < 104) &&
            p.velocityX * dx.sign >= 100 &&
            !waiting;
        if (launch) held = 80;
        final tick = world.ticks + 1;
        world.step(
          PlayerInputFrame(
            horizontal: waiting || climbing
                ? 0
                : dx.abs() < 4
                ? 0
                : dx.sign.toDouble(),
            jumpPressed: launch,
            jumpHeld: held > 0,
          ),
          worldInput: WorldInputFrame({
            ChannelSource.tiltX: WorldSample(
              value: stationTicks <= 24 ? 0 : 650,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.relativeRotation: WorldSample(
              value: stationTicks <= 24 ? 0 : -250,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.audioLevel: WorldSample(
              value: 700,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.audioPulse: WorldSample(
              value: i % 60 == 0 ? 1 : 0,
              tick: tick,
              sequence: i ~/ 60,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
          climbIntent: climbing ? -1 : 0,
        );
        held = math.max(0, held - 1);
      }
      expect(
        world.deaths,
        0,
        reason:
            '${section.zone} target=$target x=${world.player.x} feet=${world.player.y + 14}',
      );
      expect(
        world.phase,
        LevelPhase.completed,
        reason:
            '${section.zone} target=$target x=${world.player.x} feet=${world.player.y + 14}',
      );
      if (index == 4) {
        expect(
          world.alpine!.confirmed,
          section.document.entities
              .where((e) => e.kind == ComponentKind.piton)
              .map((e) => e.id)
              .toSet(),
        );
      }
      timings.add({
        'region': section.zone,
        'seconds': world.ticks / 120,
        'deaths': world.deaths,
        'verticalGain': index == 4 ? 1760 : 1728,
      });
    }
    final directory = Platform.environment['ALPINE_CAPTURE_DIR'];
    if (directory != null) {
      await Directory(directory).create(recursive: true);
      await File('$directory/route-timing.json').writeAsString(
        const JsonEncoder.withIndent('  ').convert({
          'evidence': 'Synthetic ideal inputs through production physics; not human first-play timing or hardware evidence',
          'stageHash': stage.contentHash,
          'regions': timings,
          'campSceneSeconds': 30,
          'sunriseSeconds': 22,
        }),
      );
    }
  });
}
