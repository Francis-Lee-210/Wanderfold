import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'approved_campaign_routes.dart';

void main() {
  for (final origin in WorldInputOrigin.values) {
    for (final id in [
      'wind-and-colour',
      'needle-walk',
      'resonant-isles',
      'homeward-light',
    ]) {
      test('$id combines approved mechanisms for ${origin.name}', () {
        ApprovedCampaignRoute(id, origin: origin).complete();
      });
    }
  }

  test('Colour and Lift retains hue and saturation checks before enabling its elevator', () {
    final route = ApprovedCampaignRoute('wind-and-colour');
    route.walkTo(144);
    route.stop();
    final world = route.sim.mechanisms!;
    final colour = route.source('colour-lock');
    route.signal(colour, 650, 80);
    expect(world.view('colour-door').active, false);
    expect(world.view('coloured-elevator').enabled, false);
    route.signal(colour, 330, 80, saturation: 299);
    expect(world.view('colour-door').active, false);
    route.signal(colour, 330, 80);
    expect(world.view('colour-door').active, true);
    expect(world.view('coloured-elevator').enabled, true);
  });

  test('Needle keeps its existing temporary stability bridge behind the local prism deck', () {
    final route = ApprovedCampaignRoute('needle-walk');
    route.step();
    final world = route.sim.mechanisms!;
    expect(world.view('needle-bridge').enabled, false);
    route.reachNeedleBridge();
    route.stop();
    expect(world.view('needle-bridge').enabled, true);
    final steady = route.source('needle-bridge');
    route.signal(steady, 1000, 40);
    expect(world.view('needle-bridge').active, false);
    route.signal(steady, 1000, 80);
    expect(world.view('needle-bridge').active, true);
    for (var i = 0; i < 1200; i++) {
      route.step();
    }
    expect(world.view('needle-bridge').active, false);
    expect(world.view('needle-prism').active, true);
    expect(route.sim.deaths, 0);
    route.signal(steady, 1000, 80);
    expect(world.view('needle-bridge').active, true);
    route.walkTo(1156);
    route.jumpForward();
    route.walkTo(1232);
    route.finish();
  });

  test('Resonant Isles keeps the existing rhythm interval before its ferry can launch', () {
    final route = ApprovedCampaignRoute('resonant-isles');
    route.walkTo(272);
    route.stop();
    final world = route.sim.mechanisms!;
    final beat = route.source('island-rhythm');
    route.signal(ChannelSource.tiltX, 1000, 180);
    expect(world.view('island-ferry').enabled, false);
    route.signal(beat, 1, 1);
    route.signal(beat, 0, 9);
    route.signal(beat, 1, 1);
    expect(world.view('island-rhythm').active, false);
    expect(world.view('island-ferry').enabled, false);
    route.signal(beat, 0, 180);
    route.rhythm('island-rhythm');
    expect(world.view('island-ferry').enabled, true);
    expect(world.view('island-ferry').x, 384);
  });

  test('Homeward harbour restores prior results and the caught upper elevator after a fall', () {
    final route = ApprovedCampaignRoute('homeward-light')..reachHomeRhythm();
    route.rhythm('home-rhythm');
    route.walkTo(1524);
    route.jumpForward();
    route.walkTo(1680);
    route.activate('home-colour', 650, ticks: 80);
    route.walkTo(2060);
    for (var i = 0; i < 400 && route.sim.deaths == 0; i++) {
      route.step(horizontal: 1);
    }
    expect(route.sim.deaths, 1);
    for (var i = 0; i < 80; i++) {
      route.step();
    }
    expect(route.sim.player.x, closeTo(2032, .02));
    for (final id in ['home-prism', 'home-rhythm', 'home-colour']) {
      expect(route.sim.mechanisms!.view(id).active, true, reason: id);
    }
    expect(route.sim.mechanisms!.view('home-elevator').y, closeTo(640, .02));
    expect(route.sim.mechanisms!.view('home-elevator').docked, true);
    route.walkTo(2060);
    route.jumpForward();
    route.walkTo(2172);
    route.jumpForward();
    route.walkTo(2288);
    expect(route.sim.phase, LevelPhase.completed);
    expect(route.sim.deaths, 1);
    expect(route.sim.player.grounded, true);
  });
}
