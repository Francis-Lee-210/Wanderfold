import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'approved_campaign_routes.dart';

void main() {
  for (final origin in WorldInputOrigin.values) {
    for (final id in ['prism-observatory', 'chime-relay']) {
      test('$id completes its focused lesson for ${origin.name}', () {
        ApprovedCampaignRoute(id, origin: origin).complete();
      });
    }
  }

  test('Observatory opens its own deck from relative rotation, without a remote gate', () {
    final route = ApprovedCampaignRoute('prism-observatory');
    route.walkTo(240);
    route.stop();
    final world = route.sim.mechanisms!;
    route.signal(ChannelSource.heading, 0, 180);
    expect(world.view('observatory-prism').active, false);
    route.signal(ChannelSource.relativeRotation, 250, 180);
    expect(world.view('observatory-prism').active, false);
    route.signal(ChannelSource.relativeRotation, -250, 180);
    expect(world.view('observatory-prism').active, true);
    route.signal(ChannelSource.relativeRotation, 750, 180);
    expect(world.view('observatory-prism').active, true);
    expect(
      route.document.entities.where(
        (e) =>
            e.kind == ComponentKind.compassBeacon ||
            e.kind == ComponentKind.gate,
      ),
      isEmpty,
    );
  });

  test(
    'Observatory far lantern restores the completed local prism crossing',
    () {
      final route = ApprovedCampaignRoute('prism-observatory');
      route.walkTo(240);
      route.activate('observatory-prism', -250);
      route.walkTo(828);
      for (var i = 0; i < 400 && route.sim.deaths == 0; i++) {
        route.step(horizontal: 1);
      }
      expect(route.sim.deaths, 1);
      for (var i = 0; i < 80; i++) {
        route.step();
      }
      expect(route.sim.player.x, closeTo(816, .02));
      expect(route.sim.mechanisms!.view('observatory-prism').active, true);
      route.walkTo(828);
      route.jumpForward();
      route.walkTo(974);
      route.jumpForward();
      route.walkTo(1104);
      expect(route.sim.phase, LevelPhase.completed);
      expect(route.sim.deaths, 1);
      expect(route.sim.player.grounded, true);
    },
  );

  test('Chime keeps the existing sound threshold and dwell after removing repeated heading', () {
    final route = ApprovedCampaignRoute('chime-relay')..reachChime();
    route.stop();
    final world = route.sim.mechanisms!;
    final sound = route.source('chime-bellows');
    route.signal(ChannelSource.heading, 0, 180);
    route.signal(sound, 119, 180);
    expect(world.view('chime-bellows').active, false);
    expect(world.view('chime-door').active, false);
    route.signal(sound, 200, 10);
    expect(world.view('chime-door').active, false);
    route.signal(sound, 200, 60);
    expect(world.view('chime-door').active, true);
    expect(
      route.document.entities.where(
        (e) => e.kind == ComponentKind.compassBeacon,
      ),
      isEmpty,
    );
  });
}
