import '../support/game_audio.dart' show CaptureCueProbe;

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;
import '../sensors/sensor_session_test.dart' show FakeDevice;

void main() {
  test('cold two-slot restore survives a damaged newest file at every scenic anchor', () async {
    final stage = await fixture.legacyStage();
    for (final mark in [0, 1, 2, 3]) {
      final directory = await Directory.systemTemp.createTemp('glowworm-save-');
      try {
        final saved = await fixture.rest(stage, 24, scenic: mark);
        final storage = FileCampaignStorage(directory);
        final first = CampaignProgress().checkpointSaved(stage.id, saved);
        await storage.write(first);
        await storage.write(first.checkpointSaved(stage.id, saved));
        await File('${directory.path}/progress-1.json')
            .writeAsString('{broken');
        final cold = await FileCampaignStorage(directory).read();
        expect(cold.recovered, true);
        final run = SectionedRun(stage)
          ..restore(cold.progress.resumes[stage.id]!);
        expect(run.paused, true);
        expect(run.npcAboard, true);
        expect(run.completed, false);
        expect(run.scenicStorySeconds, [0, 40, 100, 120][mark]);
        expect(
          run.ferryPhase,
          mark == 3 ? FerryPhase.shore : FerryPhase.cruise,
        );
      } finally {
        await directory.delete(recursive: true);
      }
    }
  });
  test(
    'save failures remain visible until an explicit successful retry',
    () async {
      final stage = await fixture.legacyStage();
      var fail = true;
      final controller = GlowwormController(
        stage: stage,
        checkpoint: await fixture.rest(stage, 10),
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        saveCheckpoint: (_) async => !fail,
        onCompleted: (_) {},
      );
      await controller.persist();
      expect(controller.saveError, isNotNull);
      fail = false;
      await controller.persist();
      expect(controller.saveError, isNull);
      await controller.close();
    },
  );
  test(
    'death returns to the last visible rest across a section boundary',
    () async {
      final stage = await fixture.legacyStage();
      final run = SectionedRun(stage)
        ..restore(await fixture.rest(stage, 10))
        ..setPaused(false);
      run.world.placeAtSafeSupport(
        x: run.world.geometry.goal.left - 12,
        feet: 768,
      );
      for (var i = 0; i < 60 && run.sectionIndex == 10; i++) {
        run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
      }
      expect(run.sectionIndex, 11);
      // Walk into a real authored pit, then let the death animation finish.
      for (var i = 0; i < 5000 && run.deaths == 0; i++) {
        run.step(const PlayerInputFrame(horizontal: 1), WorldInputFrame.empty);
      }
      expect(run.deaths, 1);
      for (var i = 0; i < 60; i++) {
        run.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(run.sectionIndex, 10);
      expect(run.restNumber, 3);
      expect(run.world.cavern!.lampSeconds, greaterThan(5));
      run.restart();
      expect(run.snapshot(), isNull);
      expect(run.usage.modes, isEmpty);
      expect(run.deathSeconds, 0);
    },
  );
  test('level-ground prism materializes a necessary crossing and holds after leaving', () async {
    final stage = await fixture.legacyStage();
    final world = LevelSimulation.fromV2(stage.sections[15].document);
    world.placeAtSafeSupport(x: 31 * 32.0, feet: 768);
    expect(world.player.y + 14, closeTo(768, .1));
    world.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame({
        ChannelSource.relativeRotation: WorldSample(
          value: 0,
          tick: world.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
    );
    final prism = world.mechanisms!.views.singleWhere(
      (v) => v.entity.kind == ComponentKind.prismBridge,
    );
    for (var i = 0; i < 160; i++) {
      world.step(
        PlayerInputFrame.idle,
        worldInput: WorldInputFrame({
          ChannelSource.relativeRotation: WorldSample(
            value: -250,
            tick: world.ticks + 1,
            origin: WorldInputOrigin.synthetic,
          ),
        }),
      );
    }
    expect(world.mechanisms!.view(prism.entity.id).active, true);
    for (var i = 0; i < 360; i++) {
      world.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(world.player.x, greaterThan(42 * 32));
    expect(world.deaths, 0);
  });
}
