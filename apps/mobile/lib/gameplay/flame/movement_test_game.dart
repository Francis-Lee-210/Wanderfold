import 'dart:async';

import 'package:flame/components.dart';
import 'package:flame/game.dart';
import 'package:flutter/foundation.dart';

import '../gameplay_assets.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/player_movement_controller.dart';
import '../movement/solid_collision_world.dart';
import 'flame_player_component.dart';

class MovementTestGame extends FlameGame {
  MovementTestGame({required this.inputProvider, required this.onInputClear})
    : worldCollision = _buildWorld(),
      super(
        camera: CameraComponent.withFixedResolution(
          width: tuning.worldWidthTiles * tuning.tileSize,
          height: tuning.worldHeightTiles * tuning.tileSize,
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
    _spawnState(),
  );
  final PlayerMovementController _controller = const PlayerMovementController(
    tuning: tuning,
  );

  FlamePlayerComponent? _player;
  double _accumulator = 0;
  PlayerInputFrame _pendingInput = PlayerInputFrame.idle;
  PlayerInputFrame lastInput = PlayerInputFrame.idle;

  PlayerKinematicState get initialPlayerState => _spawnState();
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
    _player = FlamePlayerComponent(
      sprite: Sprite(playerImage),
      tuning: tuning,
      onPlayerRemoved: onInputClear,
    )..sync(playerState);
    world.add(_player!);
  }

  @override
  void update(double dt) {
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
    }
    _pendingInput = sampled;
    if (steps == maxStepsPerFrame && _accumulator >= tuning.fixedStep) {
      _accumulator = 0;
    }
    super.update(dt);
  }

  void resetRoom() {
    onInputClear();
    _accumulator = 0;
    _pendingInput = PlayerInputFrame.idle;
    stateNotifier.value = _spawnState();
    _player?.sync(playerState);
  }

  @override
  void onRemove() {
    onInputClear();
    stateNotifier.dispose();
    super.onRemove();
  }

  static PlayerKinematicState _spawnState() => PlayerKinematicState(
    x: 4.5 * tuning.tileSize,
    y: 16 * tuning.tileSize - tuning.playerHalfHeight,
    grounded: true,
  );

  static SolidTileCollisionWorld _buildWorld() {
    final tiles = <TileCoordinate>{};
    for (var x = 0; x < tuning.worldWidthTiles; x++) {
      if (x != 12 && x != 13) tiles.add(TileCoordinate(x, 16));
      tiles.add(TileCoordinate(x, 17));
    }
    for (var y = 12; y < 16; y++) {
      tiles.add(TileCoordinate(8, y));
    }
    for (var x = 19; x <= 23; x++) {
      tiles.add(TileCoordinate(x, 11));
    }
    for (var x = 13; x <= 15; x++) {
      tiles.add(TileCoordinate(x, 14));
    }
    return SolidTileCollisionWorld(
      tileSize: tuning.tileSize,
      solidTiles: tiles,
    );
  }
}
