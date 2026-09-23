import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../../support/v2_room.dart';

void main() {
  for (final version in [1, 2]) {
    test(
      'prism definition $version preserves its authored angular target semantics',
      () {
        final room = V2Room()
          ..add(
            ComponentKind.prismBridge,
            'prism',
            5,
            10,
            parameters: {'target': 990, 'tolerance': 20, 'dwellMs': 100},
          );
        room.entity('prism')['definitionVersion'] = version;
        final level = LevelSimulation.fromV2(room.level);
        for (var frame = 0; frame < 100; frame++) {
          level.step(
            PlayerInputFrame.idle,
            worldInput: WorldInputFrame({
              ChannelSource.relativeRotation: WorldSample(
                value: -995,
                tick: level.ticks + 1,
                origin: WorldInputOrigin.equivalent,
              ),
            }),
          );
        }
        expect(
          level.mechanisms!.view('prism').locked,
          version == 2,
          reason: 'Only v2 treats +180 and -180 as adjacent directions.',
        );
        expect(level.mechanisms!.view('prism').active, version == 2);
      },
    );
  }
}
