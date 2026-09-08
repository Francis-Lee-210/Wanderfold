import 'dart:async';

import 'package:flame/components.dart';
import 'package:flame/game.dart';
import 'package:flutter/widgets.dart';

import '../gameplay_assets.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/player_movement_controller.dart';
import '../movement/solid_collision_world.dart';
import 'flame_player_component.dart';
import 'movement_room_markers.dart';
import 'movement_test_layout.dart';
import 'player_sprite.dart';

class MovementTestGame extends FlameGame {
  MovementTestGame({required this.inputProvider, required this.onInputClear})
    : worldCollision = MovementTestLayout.createCollisionWorld(),
      super(
        camera: CameraComponent.withFixedResolution(
          width: MovementTestLayout.width,
          height: MovementTestLayout.height,
        ),
      ) {
    camera.viewfinder.anchor = Anchor.topLeft;
  }

  static const tuning = GameTuning();
  static const maxStepsPerFrame = 8;

  final PlayerInputFrame Function() inputProvider;
  final VoidCallback onInputClear;
  final SolidTileCollisionWorld worldCollision;
  final ValueNotifier<PlayerKinematicState> stateNotifier = ValueNotifier(
    MovementTestLayout.spawn,
  );
  final PlayerMovementController _controller = const PlayerMovementController(
    tuning: tuning,
  );

  FlamePlayerComponent? _player;
  double _accumulator = 0;
  PlayerInputFrame _pendingInput = PlayerInputFrame.idle;
  PlayerInputFrame lastInput = PlayerInputFrame.idle;
  bool _removed = false;

  PlayerKinematicState get initialPlayerState => MovementTestLayout.spawn;
  PlayerKinematicState get playerState => stateNotifier.value;

  @override
  FutureOr<void> onLoad() async {
    await super.onLoad();
    images.prefix = '';
    final background = await images.load(GameplayAssets.testRoomBackground);
    final terrain = await images.load(GameplayAssets.solidTerrain);
    final playerImage = await images.load(GameplayAssets.player);

    world.add(
      SpriteComponent.fromImage(
        background,
        size: Vector2(
          tuning.worldWidthTiles * tuning.tileSize,
          tuning.worldHeightTiles * tuning.tileSize,
        ),
        anchor: Anchor.topLeft,
        priority: -10,
      ),
    );
    for (final tile in worldCollision.solidTiles) {
      world.add(
        SpriteComponent.fromImage(
          terrain,
          position: Vector2(tile.x * tuning.tileSize, tile.y * tuning.tileSize),
          size: Vector2.all(tuning.tileSize),
          anchor: Anchor.topLeft,
        ),
      );
    }
    world.add(MovementRoomMarkers());
    _player = FlamePlayerComponent(
      sprite: await playerSprite(playerImage),
      tuning: tuning,
      onPlayerRemoved: () {
        clearInput();
        _player = null;
      },
    )..sync(playerState);
    world.add(_player!);
  }

  @override
  void update(double dt) {
    if (_removed) return;
    if (paused || (isLoaded && (_player == null || !_player!.isMounted))) {
      super.update(dt);
      return;
    }
    final current = inputProvider();
    lastInput = current;
    _pendingInput = PlayerInputFrame(
      horizontal: current.horizontal,
      jumpPressed: _pendingInput.jumpPressed || current.jumpPressed,
      jumpHeld: current.jumpHeld,
      jumpReleased: _pendingInput.jumpReleased || current.jumpReleased,
    );
    var sampled = _pendingInput;
    _accumulator += dt;
    var steps = 0;
    while (_accumulator + 1e-12 >= tuning.fixedStep &&
        steps < maxStepsPerFrame) {
      final next = _controller.step(
        state: playerState,
        input: sampled,
        world: worldCollision,
      );
      stateNotifier.value = next;
      _player?.sync(next);
      sampled = PlayerInputFrame(
        horizontal: sampled.horizontal,
        jumpHeld: sampled.jumpHeld,
      );
      _accumulator -= tuning.fixedStep;
      steps++;
      if (next.x + tuning.playerHalfWidth < 0 ||
          next.x - tuning.playerHalfWidth > MovementTestLayout.width ||
          next.y - tuning.playerHalfHeight > MovementTestLayout.height) {
        resetRoom();
        sampled = PlayerInputFrame.idle;
        break;
      }
    }
    _pendingInput = sampled;
    if (steps == maxStepsPerFrame && _accumulator >= tuning.fixedStep) {
      _accumulator = 0;
    }
    super.update(dt);
  }

  void resetRoom() {
    clearInput();
    if (_removed) return;
    stateNotifier.value = MovementTestLayout.spawn;
    _player?.sync(playerState);
  }

  /// Releases adapter state and input already sampled by the fixed-step loop.
  void clearInput() {
    if (_removed) return;
    _accumulator = 0;
    _pendingInput = PlayerInputFrame.idle;
    final state = playerState;
    stateNotifier.value = state.copyWith(
      jumpBufferTimeRemaining: 0,
      velocityY: lastInput.jumpHeld && state.velocityY < 0
          ? state.velocityY * tuning.jumpCutMultiplier
          : state.velocityY,
    );
    lastInput = PlayerInputFrame.idle;
    onInputClear();
  }

  @override
  void pauseEngine() {
    clearInput();
    super.pauseEngine();
  }

  @override
  void lifecycleStateChange(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) clearInput();
    super.lifecycleStateChange(state);
  }

  @override
  void onRemove() {
    if (_removed) return;
    clearInput();
    _removed = true;
    stateNotifier.dispose();
    super.onRemove();
  }
}
