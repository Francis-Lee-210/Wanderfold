import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/sectioned_stage.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

Future<SectionedStage> legacyStage() => SectionedStage.load(
  File('test/fixtures/glowworm-sections-v1/glowworm-cavern.stage.json')
      .readAsStringSync(),
  (asset) => File('test/fixtures/glowworm-sections-v1/$asset').readAsString(),
);
Future<SectionedStage> load() => SectionedStage.load(
  File('assets/levels/glowworm-cavern.stage.json').readAsStringSync(),
  (asset) => File('assets/levels/$asset').readAsString(),
);
WorldInputFrame signal(
  int tick, {
  int tilt = 0,
  bool pulse = false,
  int sequence = 1,
}) => WorldInputFrame({
  ChannelSource.tiltX: WorldSample(
    value: tilt,
    tick: tick,
    origin: WorldInputOrigin.synthetic,
  ),
  if (pulse)
    ChannelSource.audioPulse: WorldSample(
      value: 1,
      tick: tick,
      sequence: sequence,
      origin: WorldInputOrigin.synthetic,
    ),
});
Future<LevelCheckpoint> rest(
  SectionedStage stage,
  int section, {
  int? scenic,
}) async {
  final world = LevelSimulation.fromV2(stage.sections[section].document);
  for (var i = 0; i < 100; i++) {
    world.step(const PlayerInputFrame(horizontal: 1));
    if (world.hasCheckpoint) break;
  }
  expect(world.hasCheckpoint, true);
  return LevelCheckpoint.decode({
    'version': 2,
    'rules': 'swaybound-1/section-checkpoint-1',
    'contentHash': stage.contentHash,
    'section': section,
    'ticks': 100,
    'attempts': 1,
    'deaths': 0,
    'inputModes': <String>[],
    'local': world.exportCheckpoint()!.toJson(),
    'scenicMark': scenic,
  });
}

void main() {
  late SectionedStage stage;
  setUp(() async {
    stage = await legacyStage();
  });
  test('manifest binds all maps and exactly six visible rests', () {
    expect(stage.sections.length, 25);
    expect(stage.sections.map((s) => s.checkpoint).whereType<int>(), [
      1,
      2,
      3,
      4,
      5,
      6,
    ]);
    expect(stage.contentHash, hasLength(64));
    for (final s in stage.sections) {
      expect(() => LevelSimulation.fromV2(s.document), returnsNormally);
    }
  });
  test('changed section hash rejects the entire manifest', () async {
    final raw = jsonDecode(
      File('test/fixtures/glowworm-sections-v1/glowworm-cavern.stage.json')
          .readAsStringSync(),
    );
    raw['sections'][1]['hash'] = '0' * 64;
    await expectLater(
      SectionedStage.load(
        jsonEncode(raw),
        (asset) =>
            File('test/fixtures/glowworm-sections-v1/$asset').readAsString(),
      ),
      throwsFormatException,
    );
  });
  test('slope raises actual feet continuously', () {
    final w = LevelSimulation.fromV2(stage.sections.first.document);
    double? first, last;
    for (var i = 0; i < 500; i++) {
      w.step(const PlayerInputFrame(horizontal: 1));
      if (w.player.x >= 270 && first == null) first = w.player.y;
      if (w.player.x >= 650) {
        last = w.player.y;
        break;
      }
    }
    expect(first, isNotNull);
    expect(last, isNotNull);
    expect(first! - last!, greaterThan(75));
    expect(w.deaths, 0);
  });
  test('sound fans out locally, repeated sequence cannot refill the lamp', () {
    final w = LevelSimulation.fromV2(stage.sections[10].document);
    w.placeAtSafeSupport(x: 600, feet: 768);
    w.step(PlayerInputFrame.idle, worldInput: signal(1, pulse: true));
    expect(w.cavern!.lampSeconds, 6);
    expect(w.cavern!.swarms.first.remaining, greaterThan(23));
    expect(w.cavern!.swarms.last.remaining, 0);
    for (var i = 0; i < 100; i++) {
      w.step(
        PlayerInputFrame.idle,
        worldInput: signal(w.ticks + 1, pulse: true),
      );
    }
    expect(w.cavern!.lampSeconds, lessThan(5.3));
  });
  test('slide clears a twenty pixel arch while retaining sound input', () {
    final w = LevelSimulation.fromV2(stage.sections[13].document);
    final arch = w.cavern!.of(ComponentKind.lowArch).first;
    w.placeAtSafeSupport(x: (arch.x - 1) * 32.0, feet: 768);
    w.step(PlayerInputFrame.idle, worldInput: signal(w.ticks + 1));
    for (var i = 0; i < 125; i++) {
      w.step(
        const PlayerInputFrame(horizontal: 1),
        worldInput: signal(w.ticks + 1, tilt: 800, pulse: i == 10),
      );
    }
    expect(w.cavern!.sliding, true);
    expect(w.player.x, greaterThan((arch.x + arch.width) * 32));
    expect(w.deaths, 0);
    expect(w.cavern!.lampSeconds, greaterThan(4));
  });
  test('thin silk uses a swept test, including fast crossing', () {
    final c = CavernMechanics(stage.sections[13].document);
    final silk = c.of(ComponentKind.glowThread).first;
    final x = (silk.x + .5) * 32;
    expect(
      c.hitsThread(
        PlayerKinematicState(x: x - 35, y: 745),
        PlayerKinematicState(x: x + 35, y: 745),
        const GameTuning(),
      ),
      true,
    );
  });
  test(
    'restore is paused, bound to stage hash, and replenishes lamp',
    () async {
      final saved = await rest(stage, 10);
      final run = SectionedRun(stage)..restore(saved);
      expect(run.paused, true);
      expect(run.sectionIndex, 10);
      expect(run.world.cavern!.lampSeconds, 6);
      final bad = LevelCheckpoint.decode({
        ...saved.toJson(),
        'contentHash': 'a' * 64,
      });
      expect(() => run.restore(bad), throwsFormatException);
    },
  );
  test(
    'scenic cruise follows its authored duration; dock is not completion',
    () async {
      final run = SectionedRun(stage)
        ..restore(await rest(stage, 24, scenic: 0))
        ..setPaused(false);
      for (var i = 0; i < stage.scenicSeconds * 120 - 1; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.ferryPhase, FerryPhase.cruise);
      expect(run.completed, false);
      for (var i = 0; i < 2; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.ferryPhase, FerryPhase.shore);
      expect(run.completed, false);
      for (var i = 0; i < 400 && !run.completed; i++) {
        run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
      }
      expect(run.completed, true);
    },
  );
  test(
    'skip pauses on safe shore, returns without NPC boarding again',
    () async {
      final run = SectionedRun(stage)
        ..restore(await rest(stage, 24, scenic: 1));
      run.skipToDock();
      expect(run.paused, true);
      expect(run.ferryPhase, FerryPhase.shore);
      expect(run.completed, false);
      final fresh = SectionedRun(stage)..restore(run.snapshot()!);
      expect(fresh.npcAboard, true);
      expect(fresh.ferryPhase, FerryPhase.shore);
      expect(fresh.cruiseSeconds, stage.scenicSeconds);
    },
  );
}
