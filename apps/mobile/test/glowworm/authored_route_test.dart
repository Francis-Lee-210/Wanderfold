import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  test('author inputs traverse every authored walking section without teleporting', () async {
    final stage = await fixture.load();
    final times = <Map<String, Object>>[];
    for (var index = 0; index < stage.sections.length - 1; index++) {
      final world = LevelSimulation.fromV2(stage.sections[index].document);
      var held = 0, stationTicks = 0, slideTicks = 0;
      for (
        var i = 0;
        i < 24000 && world.phase != LevelPhase.completed && world.deaths == 0;
        i++
      ) {
        final p = world.player,
            feet = p.y + world.playerTuning.playerHalfHeight;
        final nearby = world.nearbyStations;
        final solving = nearby.any((id) => !world.mechanisms!.view(id).active);
        stationTicks = solving ? stationTicks + 1 : 0;
        final inSlide = world.cavern!
            .of(ComponentKind.slideZone)
            .any((e) => p.x > e.x * 32 && p.x < (e.x + e.width) * 32);
        slideTicks = inSlide ? slideTicks + 1 : 0;
        // Inspect only the next foothold, not hidden puzzle solutions or player state mutation.
        final ahead = p.x + (world.cavern!.sliding ? 48 : 20);
        final ground = world.geometry.collision
            .queryLanding(
              Aabb(
                left: ahead - 2,
                top: feet - 1,
                right: ahead + 2,
                bottom: feet + 4,
              ),
              feet - 1,
            )
            .isNotEmpty;
        final onSlope = world.cavern!
            .of(ComponentKind.slope)
            .any((e) => p.x >= e.x * 32 && p.x <= (e.x + e.width) * 32);
        final spikeAhead = world.geometry.hazards.any(
          (b) =>
              b.left - p.x < 62 &&
              b.right > p.x &&
              b.bottom > feet - 45 &&
              b.top < feet + 5,
        );
        final jump =
            p.grounded &&
            (!ground || spikeAhead) &&
            !onSlope &&
            !solving &&
            held == 0;
        if (jump) held = 75;
        final tick = world.ticks + 1;
        world.step(
          PlayerInputFrame(
            horizontal: solving ? 0 : 1,
            jumpPressed: jump,
            jumpHeld: held > 0,
          ),
          worldInput: WorldInputFrame({
            ChannelSource.tiltX: WorldSample(
              value: solving
                  ? (stationTicks <= 24 ? 0 : 650)
                  : slideTicks > 20
                  ? 1000
                  : 0,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.relativeRotation: WorldSample(
              value: stationTicks <= 24 ? 0 : -250,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.heading: WorldSample(
              value: stationTicks <= 24 ? 200 : 0,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
            ChannelSource.audioPulse: WorldSample(
              value: i % 150 == 0 ? 1 : 0,
              tick: tick,
              sequence: i ~/ 150,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
        );
        if (held > 0) held--;
      }
      times.add({
        'section': index + 1,
        'label': stage.sections[index].label,
        'seconds': world.ticks / 120,
      });
      expect(
        world.deaths,
        0,
        reason:
            '${index + 1} ${stage.sections[index].label} x=${world.player.x} y=${world.player.y}',
      );
      expect(
        world.phase,
        LevelPhase.completed,
        reason: '${index + 1} stalled x=${world.player.x} y=${world.player.y}',
      );
    }
    final directory = Platform.environment['GLOWWORM_CAPTURE_DIR'];
    if (directory != null) {
      await Directory(directory).create(recursive: true);
      final walking = times.fold<double>(
        0,
        (total, row) => total + (row['seconds'] as double),
      );
      await File('$directory/route-timing.json').writeAsString(
        const JsonEncoder.withIndent('  ').convert({
          'evidence': 'Synthetic ideal traversal, not human first-play or hardware evidence',
          'stageHash': stage.contentHash,
          'sections': times,
          'walkingSeconds': walking,
          'manualFerryMinimumSeconds': 1080 / 76.8,
          'boardingSeconds': 3,
          'scenicSeconds': stage.scenicSeconds,
          'idealTotalSeconds': walking + 1080 / 76.8 + 3 + stage.scenicSeconds,
          'historicalHumanFirstPlayTargetSeconds': [720, 900],
          'humanTimingStatus': 'Pending revised native playtest; do not pad the route to meet the historical target',
        }),
      );
    }
  });
}
