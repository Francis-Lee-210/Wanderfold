import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'approved_campaign_routes.dart';

void main() {
  test('The lower elevator requires riding input; an ordinary jump cannot reach its upper floor', () {
    final route = ApprovedCampaignRoute('windridge-walk');
    route.walkTo(224);
    route.stop();
    var highest = route.feet;
    route.step(jump: true);
    for (var i = 0; i < 180 && !route.sim.player.grounded; i++) {
      route.step(jump: true);
      if (route.feet < highest) highest = route.feet;
    }
    route.step();
    expect(highest, greaterThan(576));
    expect(route.feet, closeTo(704, .02));
    expect(route.sim.mechanisms!.view('ridge-elevator').y, 704);
    expect(route.sim.deaths, 0);
  });
  test(
    'Foldlift stops on missing input and needs a fresh neutral grip to resume',
    () {
      final route = ApprovedCampaignRoute('windridge-walk');
      route.walkTo(224);
      route.stop();
      route.signal(ChannelSource.tiltY, 0, 30);
      route.signal(ChannelSource.tiltY, 1000, 90);
      final y = route.sim.mechanisms!.view('ridge-elevator').y;
      expect(y, inExclusiveRange(576, 704));
      for (var i = 0; i < 240; i++) {
        route.step();
      }
      expect(route.sim.mechanisms!.view('ridge-elevator').y, y);
      route.signal(ChannelSource.tiltY, 1000, 60);
      expect(route.sim.mechanisms!.view('ridge-elevator').y, y);
      route.ride('ridge-elevator', 1000);
      expect(route.feet, closeTo(576, .02));
      route.ride('ridge-elevator', -1000);
      expect(route.feet, closeTo(704, .02));
      expect(route.sim.deaths, 0);
    },
  );
  for (final pit in [1, 2]) {
    test(
      'Ridge pit $pit retains its spike floor and upper-checkpoint recovery',
      () {
        final route = ApprovedCampaignRoute('windridge-walk')
          ..reachWindridgeRidge();
        if (pit == 2) {
          route.jumpForward();
          route.walkTo(554);
        }
        for (var i = 0; i < 500 && route.sim.deaths == 0; i++) {
          route.step(horizontal: 1);
        }
        expect(route.sim.deaths, 1);
        for (var i = 0; i < 80; i++) {
          route.step();
        }
        expect(route.sim.player.x, closeTo(400, .02));
        expect(route.feet, closeTo(576, .02));
        expect(
          route.sim.mechanisms!.view('ridge-elevator').y,
          closeTo(576, .02),
        );
        expect(route.sim.mechanisms!.view('ridge-elevator').docked, true);
      },
    );
  }
}
