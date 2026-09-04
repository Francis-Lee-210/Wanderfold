import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_game.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

void main() {
  test('Flame adapter advances the controller at a fixed 120 Hz', () {
    final game = MovementTestGame(
      inputProvider: () => const PlayerInputFrame(horizontal: 1),
    );

    game.update(1 / 60);

    expect(game.playerState.stepCount, 2);
    expect(game.playerState.x, greaterThan(game.initialPlayerState.x));
  });

  test('caps a render frame at eight fixed steps and drops excess time', () {
    final game = MovementTestGame(inputProvider: () => PlayerInputFrame.idle);

    game.update(1);
    expect(game.playerState.stepCount, 8);
    game.update(0);
    expect(game.playerState.stepCount, 8);
  });

  test('keeps a jump edge until a fixed simulation step consumes it', () {
    var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    final game = MovementTestGame(inputProvider: () => input);

    game.update(1 / 240);
    expect(game.playerState.stepCount, 0);

    input = const PlayerInputFrame(jumpHeld: true);
    game.update(1 / 240);
    expect(game.playerState.stepCount, 1);
    expect(game.playerState.velocityY, lessThan(0));
  });

  test('player remains supported by the solid test-room floor', () {
    final game = MovementTestGame(inputProvider: () => PlayerInputFrame.idle);

    for (var i = 0; i < 120; i++) {
      game.update(1 / 120);
    }

    expect(game.playerState.grounded, isTrue);
    expect(game.playerState.velocityY, 0);
    expect(game.playerState.y + 14, lessThanOrEqualTo(512.01));
  });
}
