import 'package:flame/components.dart';
import 'package:flame_test/flame_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/widgets.dart';
import 'package:journalocracy_mobile/gameplay/flame/flame_player_component.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/movement_test_layout.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('Flame adapter advances the controller at a fixed 120 Hz', () {
    final game = MovementTestGame(
      inputProvider: () => const PlayerInputFrame(horizontal: 1),
      onInputClear: () {},
    );

    game.update(1 / 60);

    expect(game.playerState.stepCount, 2);
    expect(game.playerState.x, greaterThan(game.initialPlayerState.x));
  });

  test('caps a render frame at eight fixed steps and drops excess time', () {
    final game = MovementTestGame(
      inputProvider: () => PlayerInputFrame.idle,
      onInputClear: () {},
    );

    game.update(1);
    expect(game.playerState.stepCount, 8);
    game.update(0);
    expect(game.playerState.stepCount, 8);
  });

  test('keeps a jump edge until a fixed simulation step consumes it', () {
    var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    final game = MovementTestGame(
      inputProvider: () => input,
      onInputClear: () {},
    );

    game.update(1 / 240);
    expect(game.playerState.stepCount, 0);

    input = const PlayerInputFrame(jumpHeld: true);
    game.update(1 / 240);
    expect(game.playerState.stepCount, 1);
    expect(game.playerState.velocityY, lessThan(0));
  });

  test('player remains supported by the solid test-room floor', () {
    final game = MovementTestGame(
      inputProvider: () => PlayerInputFrame.idle,
      onInputClear: () {},
    );

    for (var i = 0; i < 120; i++) {
      game.update(1 / 120);
    }

    expect(game.playerState.grounded, isTrue);
    expect(game.playerState.velocityY, 0);
    expect(game.playerState.y + 14, closeTo(MovementTestLayout.floorY, 0.01));
  });

  test('different render-delta patterns produce the same state', () {
    final steady = MovementTestGame(
      inputProvider: () => const PlayerInputFrame(horizontal: 1),
      onInputClear: () {},
    );
    final batched = MovementTestGame(
      inputProvider: () => const PlayerInputFrame(horizontal: 1),
      onInputClear: () {},
    );

    for (var i = 0; i < 120; i++) {
      steady.update(1 / 120);
    }
    for (var i = 0; i < 60; i++) {
      batched.update(1 / 60);
    }

    expect(
      (steady.playerState.x - batched.playerState.x).abs(),
      lessThan(0.01),
    );
    expect(
      (steady.playerState.y - batched.playerState.y).abs(),
      lessThan(0.01),
    );
  });

  testWithGame<MovementTestGame>(
    'mounts and synchronizes the bottom-centred Flame player with collision',
    () => MovementTestGame(
      inputProvider: () => PlayerInputFrame.idle,
      onInputClear: () {},
    ),
    (game) async {
      for (var i = 0; i < 120; i++) {
        game.update(1 / 120);
      }

      final player = game.world.children
          .whereType<FlamePlayerComponent>()
          .single;
      expect(player.isMounted, isTrue);
      expect(player.anchor, Anchor.bottomCenter);
      expect(game.playerState.grounded, isTrue);
      expect(player.position.x, game.playerState.x);
      expect(player.position.y, game.playerState.y + 14);
    },
  );

  test('game teardown clears input', () {
    var clearCount = 0;
    final game = MovementTestGame(
      inputProvider: () => PlayerInputFrame.idle,
      onInputClear: () => clearCount++,
    );

    game.onRemove();
    expect(clearCount, 1);
  });

  test('pause discards a pending jump and waits for fresh input on resume', () {
    var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    final game = MovementTestGame(
      inputProvider: () => input,
      onInputClear: () => input = PlayerInputFrame.idle,
    );
    game.update(1 / 240);
    game.pauseEngine();
    game.resumeEngine();
    game.update(1 / 120);
    expect(game.playerState.grounded, isTrue);
    expect(game.playerState.velocityY, 0);
    expect(game.lastInput.jumpHeld, isFalse);
    input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    game.update(1 / 120);
    expect(game.playerState.velocityY, isNegative);
  });

  test('inactive lifecycle clears buffered and pending jump input', () {
    var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    final game = MovementTestGame(
      inputProvider: () => input,
      onInputClear: () => input = PlayerInputFrame.idle,
    );
    game.update(1 / 240);
    game.lifecycleStateChange(AppLifecycleState.inactive);
    game.lifecycleStateChange(AppLifecycleState.resumed);
    game.update(1 / 120);
    expect(game.playerState.grounded, isTrue);
    expect(game.playerState.jumpBufferTimeRemaining, 0);
    expect(game.lastInput.jumpPressed, isFalse);
  });

  test('clearing input cancels an airborne buffered jump', () {
    var input = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
    final game = MovementTestGame(
      inputProvider: () => input,
      onInputClear: () => input = PlayerInputFrame.idle,
    );
    game.update(1 / 120);
    game.update(1 / 120);
    expect(game.playerState.jumpBufferTimeRemaining, greaterThan(0));
    game.clearInput();
    expect(game.playerState.jumpBufferTimeRemaining, 0);
    expect(game.lastInput.jumpHeld, isFalse);
    for (var i = 0; i < 120; i++) {
      game.update(1 / 120);
    }
    expect(game.playerState.grounded, isTrue);
  });

  test('leaving the room resets the harness and clears held input', () {
    var input = const PlayerInputFrame(horizontal: -1);
    final game = MovementTestGame(
      inputProvider: () => input,
      onInputClear: () => input = PlayerInputFrame.idle,
    );
    for (var i = 0; i < 240; i++) {
      game.update(1 / 120);
    }
    expect(game.playerState.x, game.initialPlayerState.x);
    expect(game.playerState.grounded, isTrue);
    expect(game.lastInput.horizontal, 0);
  });

  var playerRemovalClearCount = 0;
  testWithGame<MovementTestGame>(
    'player removal clears input',
    () => MovementTestGame(
      inputProvider: () => PlayerInputFrame.idle,
      onInputClear: () => playerRemovalClearCount++,
    ),
    (game) async {
      playerRemovalClearCount = 0;
      final player = game.world.children
          .whereType<FlamePlayerComponent>()
          .single;
      player.removeFromParent();
      game.updateTree(0);
      expect(playerRemovalClearCount, 1);
    },
  );

  var levelInput = PlayerInputFrame.idle;
  testWithGame<MovementTestGame>(
    'unloading the world clears pending input and stops movement',
    () => MovementTestGame(
      inputProvider: () => levelInput,
      onInputClear: () => levelInput = PlayerInputFrame.idle,
    ),
    (game) async {
      levelInput = const PlayerInputFrame(jumpPressed: true, jumpHeld: true);
      game.update(1 / 240);
      game.world.removeFromParent();
      game.updateTree(0);
      expect(game.lastInput.jumpHeld, isFalse);
      expect(game.playerState.jumpBufferTimeRemaining, 0);
      final lastStep = game.playerState.stepCount;
      game.update(1 / 60);
      expect(game.playerState.stepCount, lastStep);
    },
  );
}
