import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/run_completion.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

void main() {
  test('run provenance records only used movement and usable world samples and freezes at completion', () {
    final usage = RunInputUsage();
    usage.movement(MovementInputMode.touch, PlayerInputFrame.idle);
    expect(usage.completed(attempts: 1, durationMs: 8).movement, isEmpty);
    usage.movement(
      MovementInputMode.keyboard,
      const PlayerInputFrame(horizontal: 1),
    );
    usage.movement(
      MovementInputMode.tapHold,
      const PlayerInputFrame(jumpPressed: true),
    );
    void sample(
      WorldInputOrigin origin, {
      int tick = 10,
      InputReadiness readiness = InputReadiness.ready,
    }) => usage.world(
      WorldInputFrame({
        ChannelSource.tiltX: WorldSample(
          value: 0,
          tick: tick,
          origin: origin,
          readiness: readiness,
        ),
      }),
      10,
      minimumTick: 5,
    );
    sample(WorldInputOrigin.native, readiness: InputReadiness.denied);
    sample(WorldInputOrigin.native, tick: 4);
    sample(WorldInputOrigin.native, tick: 11);
    sample(WorldInputOrigin.equivalent);
    sample(WorldInputOrigin.replay);
    final completion = usage.completed(attempts: 2, durationMs: 16800);
    expect(completion.movement, [
      MovementInputMode.keyboard,
      MovementInputMode.tapHold,
    ]);
    expect(completion.world, {
      ChannelSource.tiltX: [
        WorldInputOrigin.equivalent,
        WorldInputOrigin.replay,
      ],
    });
    sample(WorldInputOrigin.native);
    expect(completion.world[ChannelSource.tiltX], hasLength(2));
    expect(
      () => completion.world[ChannelSource.tiltX]!.clear(),
      throwsUnsupportedError,
    );
  });
}
