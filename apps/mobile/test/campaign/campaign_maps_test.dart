import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import 'campaign_test.dart' show CampaignFileBundle;
import 'approved_campaign_routes.dart';

void walkTo(LevelSimulation sim, double x) {
  for (
    var tick = 0;
    tick < 3000 && sim.player.x < x && sim.phase != LevelPhase.completed;
    tick++
  ) {
    sim.step(const PlayerInputFrame(horizontal: 1));
  }
  if (sim.phase == LevelPhase.completed) return;
  expect(
    sim.player.x,
    greaterThanOrEqualTo(x - 2),
    reason:
        'Walking to $x ended at ${sim.player.x}, ${sim.player.y}, ${sim.phase}',
  );
}

void jumpForward(LevelSimulation sim) {
  expect(
    sim.player.grounded,
    true,
    reason: 'Jump start at ${sim.player.x}, ${sim.player.y}',
  );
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
  sim.step(const PlayerInputFrame(horizontal: 1, jumpReleased: true));
}

void main() {
  late CampaignLibrary library;
  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
  });
  test('official fixed sensor marks provide uniform clear standing room on solid ground', () {
    var fixedMarks = 0;
    for (final stage in library.levels.where(
      (stage) => stage.sectioned == null && stage.alpine == null,
    )) {
      final document = stage.document;
      final sim = LevelSimulation.fromV2(document);
      for (final entity in document.entities) {
        final area = entity.activation;
        if (area == null ||
            entity.kind == ComponentKind.ferryPlatform ||
            entity.kind == ComponentKind.tiltElevator) {
          continue;
        }
        fixedMarks++;
        final label = '${stage.id}/${entity.id}';
        expect((area.width, area.height), (3, 2), reason: label);
        final floor = area.y + area.height;
        for (var x = area.x; x < area.x + area.width; x++) {
          expect(
            document.terrain[floor * document.width + x],
            TerrainKind.solid,
            reason: '$label must remain on a solid shore at $x,$floor',
          );
          for (var y = area.y; y < floor; y++) {
            expect(
              document.terrain[y * document.width + x],
              TerrainKind.empty,
              reason: '$label needs clear standing room at $x,$y',
            );
          }
        }
        final bounds = sim.mechanisms!.view(entity.id).activationBounds!;
        expect(
          sim.geometry.hazards.any(bounds.overlaps),
          false,
          reason: '$label cannot ask the traveller to stand in a hazard',
        );
      }
    }
    // Four colour and two brightness stations, then four standalone labs,
    // were retired. All fourteen remaining official fixed marks stay protected.
    expect(fixedMarks, 14);
  });
  test('editor-authored Firstlight Quay supports a grounded route across obstacles and one-way ledges', () {
    final sim = LevelSimulation.fromV2(
      library.byId('firstlight-quay').document,
    );
    walkTo(sim, 228);
    jumpForward(sim);
    walkTo(sim, 364);
    jumpForward(sim);
    expect(sim.player.y + sim.tuning.playerHalfHeight, closeTo(448, .02));
    walkTo(sim, 600);
    jumpForward(sim);
    walkTo(sim, 720);
    jumpForward(sim);
    walkTo(sim, 935);
    expect(sim.phase, LevelPhase.completed);
    expect(sim.deaths, 0);
  });
  test('Firstlight hazards really kill and the authored lantern restores a short retry', () {
    final sim = LevelSimulation.fromV2(
      library.byId('firstlight-quay').document,
    );
    walkTo(sim, 228);
    jumpForward(sim);
    walkTo(sim, 606);
    for (var tick = 0; tick < 80 && sim.deaths == 0; tick++) {
      sim.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(sim.deaths, 1);
    for (var tick = 0; tick < 80; tick++) {
      sim.step(PlayerInputFrame.idle);
    }
    expect(sim.attempts, 2);
    expect(sim.player.x, closeTo(560, .02));
  });
  for (final origin in WorldInputOrigin.values) {
    test(
      'Sway ferry carries the rider to a caught berth for ${origin.name}',
      () {
        final route = ApprovedCampaignRoute('sway-channel', origin: origin)
          ..complete();
        expect(route.sim.mechanisms!.view('channel-ferry').docked, true);
      },
    );
    test(
      'Foldlift ascent and the original ridge jumps complete for ${origin.name}',
      () {
        ApprovedCampaignRoute('windridge-walk', origin: origin).complete();
      },
    );
  }
  test('Sway requires a rider and neutral grip, follows its deck, and stays when the rider leaves', () {
    final route = ApprovedCampaignRoute('sway-channel');
    final world = route.sim.mechanisms!;
    route.walkTo(350);
    route.stop();
    route.signal(ChannelSource.tiltX, 1000, 120);
    expect(world.view('channel-ferry').x, 384);
    final originalArea = world.view('channel-ferry').activationBounds!;
    route.walkTo(432);
    route.stop();
    route.signal(ChannelSource.tiltX, 1000, 120);
    expect(world.view('channel-ferry').x, 384);
    route.ride('channel-ferry', 1000);
    final docked = world.view('channel-ferry');
    expect(docked.x, closeTo(544, .02));
    expect(
      docked.activationBounds!.left - originalArea.left,
      closeTo(160, .02),
    );
    expect(docked.reboardRequired, true);
    route.walkTo(720);
    route.stop();
    route.signal(ChannelSource.tiltX, -1000, 120);
    expect(world.view('channel-ferry').x, closeTo(544, .02));
    route.walkTo(935);
    route.finish();
  });
  test(
    'Falling from an unlaunched ferry restores the safe shore and saved berth',
    () {
      final route = ApprovedCampaignRoute('sway-channel');
      route.walkTo(432);
      route.stop();
      for (var i = 0; i < 500 && route.sim.deaths == 0; i++) {
        route.step(horizontal: 1);
      }
      expect(route.sim.deaths, 1);
      for (var i = 0; i < 80; i++) {
        route.step();
      }
      expect(route.sim.player.x, closeTo(272, .02));
      expect(route.sim.mechanisms!.view('channel-ferry').x, 384);
      expect(route.sim.mechanisms!.view('channel-ferry').docked, true);
    },
  );
}
