import '../alpine/alpine_mechanics.dart';
import '../movement/game_tuning.dart';
import '../glowworm/cavern_mechanics.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/player_movement_controller.dart';
import '../movement/solid_collision_world.dart';
import '../input/world_input_frame.dart';
import '../../levels/level_document_v2.dart';
import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart' show LevelFormatException;
import 'level_geometry.dart';
import 'flame_mechanics.dart';
import 'mechanism_simulation.dart';
import 'transport_motion.dart';
import 'level_checkpoint.dart';

enum LevelPhase { playing, respawning, completed }

enum LevelEvent {
  died,
  respawned,
  checkpoint,
  completed,
  jumped,
  landed,
  gateOpened,
  mechanismActivated,
}

/// One call advances exactly one fixed step. Pauses do not consume game time.
/// The caller owns wall-clock accumulation, rendering and result delivery.
class LevelSimulation {
  LevelSimulation({
    required this.geometry,
    this.tuning = const GameTuning(),
    this.mechanisms,
    this.cavern,
    this.alpine,
    this.flames,
  }) : _player = geometry.spawn,
       _respawn = geometry.spawn,
       _controller = PlayerMovementController(tuning: tuning) {
    _openGates = _currentOpenGates();
    _successfulMechanisms = _currentSuccessfulMechanisms();
  }

  factory LevelSimulation.fromV2(
    LevelDocumentV2 level, {
    GameTuning tuning = const GameTuning(),
    Set<String> remotelyControlledTransports = const {},
  }) {
    final issues = level.validateForSimulation();
    if (issues.isNotEmpty) throw LevelFormatException(issues);
    final geometry = LevelGeometry.fromV2(level, tuning: tuning);
    final cavern = CavernMechanics(level);
    final alpine = AlpineMechanics(level);
    final flames = FlameMechanics(level);
    final mechanisms = MechanismSimulation(
      level,
      cavern.enabled
          ? CavernCollision(geometry.collision, cavern)
          : geometry.collision,
      remotelyControlledTransports: remotelyControlledTransports,
    );
    return LevelSimulation(
      geometry: geometry.withCollision(mechanisms.collision),
      tuning: tuning,
      mechanisms: mechanisms,
      cavern: cavern.enabled ? cavern : null,
      alpine: alpine.enabled ? alpine : null,
      flames: flames.enabled ? flames : null,
    );
  }

  static const rulesVersion = 'swaybound-1';
  static const respawnSeconds = 0.35;
  final LevelGeometry geometry;
  final GameTuning tuning;
  final MechanismSimulation? mechanisms;
  final CavernMechanics? cavern;
  final AlpineMechanics? alpine;
  final FlameMechanics? flames;
  GameTuning get playerTuning => cavern?.movementTuning(tuning) ?? tuning;
  final PlayerMovementController _controller;
  PlayerKinematicState _player;
  PlayerKinematicState _respawn;
  LevelPhase _phase = LevelPhase.playing;
  bool _paused = false;
  bool _jumpHeld = false;
  bool _goalTouched = false;
  int _ticks = 0;
  int _attempts = 1;
  int _deaths = 0;
  double _respawnTime = 0;
  final Set<int> _visitedCheckpoints = {};
  int? _lastCheckpoint;
  Set<String> _openGates = {};
  Set<String> _successfulMechanisms = {};
  Set<String> _currentOpenGates() => {
    for (final view in mechanisms?.views ?? <MechanismView>[])
      if (view.entity.kind == ComponentKind.gate && view.active) view.entity.id,
  };

  /// Only completed interactions count. Continuous motion and receiving a
  /// sensor sample are not successes; rideable platforms succeed on arrival.
  Set<String> _currentSuccessfulMechanisms() => {
    for (final view in mechanisms?.views ?? <MechanismView>[])
      if (switch (view.entity.kind) {
        ComponentKind.ferryPlatform ||
        ComponentKind.tiltElevator => view.docked,
        ComponentKind.stabilityBridge => view.materialized,
        ComponentKind.foldingBridge ||
        ComponentKind.prismBridge ||
        ComponentKind.compassBridge ||
        ComponentKind.resonanceSwitch ||
        ComponentKind.prismWheel ||
        ComponentKind.compassBeacon ||
        ComponentKind.echoBellows ||
        ComponentKind.rhythmLock ||
        ComponentKind.pitchBloom ||
        ComponentKind.proximityWard ||
        ComponentKind.ambientBloom ||
        ComponentKind.regionStar ||
        ComponentKind.quietCrystal => view.active,
        _ => false,
      })
        view.entity.id,
  };

  PlayerKinematicState get player => _player;
  LevelPhase get phase => _phase;
  bool get paused => _paused;
  int get ticks => _ticks;
  int get attempts => _attempts;
  int get deaths => _deaths;
  bool get awaitingGoalLanding => _goalTouched && _phase == LevelPhase.playing;
  bool isCheckpointVisited(int index) => _visitedCheckpoints.contains(index);
  bool get hasCheckpoint => _visitedCheckpoints.isNotEmpty;
  double get elapsedSeconds => _ticks * tuning.fixedStep;
  MechanismView? get riddenTransport =>
      _phase == LevelPhase.playing && !awaitingGoalLanding
      ? mechanisms?.riddenTransport(_player, tuning)
      : null;

  MechanismView? get riddenMovingMechanism =>
      _phase == LevelPhase.playing && !awaitingGoalLanding
      ? mechanisms?.riddenMovingMechanism(_player, tuning)
      : null;

  Set<String> get eligibleMovingIds =>
      _phase == LevelPhase.playing && !awaitingGoalLanding
      ? mechanisms?.eligibleMovingIds(_player, tuning) ?? const {}
      : const {};

  Set<String> get eligibleWindIds =>
      _phase == LevelPhase.playing && !awaitingGoalLanding
      ? mechanisms?.eligibleWindIds(_player, tuning) ?? const {}
      : const {};

  /// Static support avoids freezing the player in midair or on a moving rail.
  List<String> get nearbyStations {
    final world = mechanisms;
    if (world == null ||
        _phase != LevelPhase.playing ||
        awaitingGoalLanding ||
        !_player.grounded) {
      return const [];
    }
    final body = _player.hitbox(tuning);
    if (geometry.hazards.any(body.overlaps) ||
        !world.staticWorld
            .queryLanding(
              body.translated(0, tuning.supportProbeDistance),
              body.bottom,
            )
            .any(body.translated(0, tuning.supportProbeDistance).overlaps)) {
      return const [];
    }
    return [
      for (final view in world.views)
        if (!cavernKinds.contains(view.entity.kind) &&
            !alpineKinds.contains(view.entity.kind) &&
            view.entity.binding != null &&
            !isRideableTransport(view.entity.kind) &&
            (view.entity.activation != null || view.entity.fieldWindControl) &&
            (view.entity.fieldWindControl
                ? view.activationBounds!.overlaps(body)
                : MechanismSimulation.area(view.entity.activation!)
                      .overlaps(body)))
          view.entity.id,
    ];
  }

  MechanismStation beginStation(String id) {
    if (!_paused || !nearbyStations.contains(id)) {
      throw StateError('Pause on a marked solid station first');
    }
    return mechanisms!.beginStation(id, _player, tuning);
  }

  List<LevelEvent> step(
    PlayerInputFrame input, {
    WorldInputFrame? worldInput,
    double climbIntent = 0,
    double accelerationY = 0,
    double accelerationX = 0,
    GameTuning? movementTuning,
    Iterable<Aabb> encounterHazards = const [],
  }) {
    if (_paused || _phase == LevelPhase.completed) return const [];
    _ticks++;
    if (_phase == LevelPhase.respawning) {
      _respawnTime -= tuning.fixedStep;
      if (_respawnTime > 1e-12) return const [];
      _restoreCheckpoint();
      return const [LevelEvent.respawned];
    }
    final settlingAtGoal = awaitingGoalLanding;
    var movementInput = settlingAtGoal ? PlayerInputFrame.idle : input;
    flames?.step();
    final previousPlayer = _player;
    if (cavern != null && !settlingAtGoal) {
      _player = cavern!.prepare(
        _player,
        input,
        worldInput ?? WorldInputFrame.empty,
        _ticks,
        tuning,
        geometry.collision,
        transport: riddenTransport != null || nearbyStations.isNotEmpty,
        suppressSoundPulse:
            alpine?.ownsSoundPulse(_player, climbIntent, playerTuning) ?? false,
      );
      movementInput = cavern!.movementInput(input);
    }
    if (alpine != null && !settlingAtGoal) {
      alpine!.prepare(
        _player,
        input,
        climbIntent,
        worldInput ?? WorldInputFrame.empty,
        _ticks,
        playerTuning,
      );
      movementInput = alpine!.groundInput(movementInput);
    }
    _jumpHeld = movementInput.jumpHeld;
    final mechanismInput =
        cavern?.deliberateStations(
          worldInput ?? WorldInputFrame.empty,
          _ticks,
          _player.hitbox(playerTuning),
        ) ??
        worldInput ??
        WorldInputFrame.empty;
    final effects = mechanisms?.step(
      player: _player,
      input: mechanismInput,
      tick: _ticks,
      tuning: tuning,
    );
    if (effects != null) _player = effects.player;
    final movementController = movementTuning != null
        ? PlayerMovementController(tuning: movementTuning)
        : cavern == null
        ? _controller
        : PlayerMovementController(tuning: playerTuning);
    final beforeMovement = _player;
    final movement = movementController.stepWithEvents(
      state: _player,
      input: movementInput,
      world: geometry.collision,
      accelerationX: settlingAtGoal
          ? 0
          : (effects?.accelerationX ?? 0) +
                (cavern?.currentForce ?? 0) +
                accelerationX,
      accelerationY: settlingAtGoal
          ? 0
          : (effects?.accelerationY ?? 0) + accelerationY,
    );
    _player =
        cavern?.settleSlope(beforeMovement, movement.state, tuning) ??
        movement.state;
    if (alpine != null && !settlingAtGoal) {
      _player = alpine!.settle(
        beforeMovement,
        _player,
        climbIntent,
        tuning,
        geometry.collision,
        stormBodyTuning: playerTuning,
      );
    }
    final openGates = _currentOpenGates();
    final gateOpened = openGates.difference(_openGates).isNotEmpty;
    _openGates = openGates;
    final successful = _currentSuccessfulMechanisms();
    final mechanismActivated = successful
        .difference(_successfulMechanisms)
        .isNotEmpty;
    _successfulMechanisms = successful;
    final hitbox = _player.hitbox(playerTuning);
    // Death wins over a goal/checkpoint reached on the same tick.
    if (encounterHazards.any(hitbox.overlaps) ||
        (flames?.hits(hitbox) ?? false) ||
        (alpine?.fatal(
              previousPlayer,
              _player,
              playerTuning,
              geometry.collision,
            ) ??
            false) ||
        (cavern?.hitsThread(previousPlayer, _player, tuning) ?? false) ||
        hitbox.right < 0 ||
        hitbox.left > geometry.width ||
        hitbox.top > geometry.height ||
        (!(effects?.shielded ?? false) &&
            geometry.hazards.any(hitbox.overlaps))) {
      _deaths++;
      _goalTouched = false;
      _phase = LevelPhase.respawning;
      _respawnTime = respawnSeconds;
      clearInput();
      return const [LevelEvent.died];
    }
    if (!_goalTouched && hitbox.overlaps(geometry.goal)) {
      _goalTouched = true;
      // Catch the traveller at the exit without freezing or teleporting the
      // jump. Gravity and collision finish the landing before celebration.
      _player = _player.copyWith(
        velocityX: 0,
        coyoteTimeRemaining: 0,
        jumpBufferTimeRemaining: 0,
      );
      _jumpHeld = false;
    }
    // The support probe can mark grounded just above a surface. Wait for the
    // vertical collision to stop the descent before freezing the finish pose.
    if (_goalTouched && _player.grounded && _player.velocityY == 0) {
      _phase = LevelPhase.completed;
      clearInput();
      return const [LevelEvent.completed];
    }
    final events = <LevelEvent>[
      if (movement.jumped) LevelEvent.jumped,
      if (movement.landed) LevelEvent.landed,
      if (gateOpened) LevelEvent.gateOpened,
      if (mechanismActivated) LevelEvent.mechanismActivated,
    ];
    for (var index = 0; index < geometry.checkpoints.length; index++) {
      final checkpoint = geometry.checkpoints[index];
      if (hitbox.overlaps(checkpoint) && _visitedCheckpoints.add(index)) {
        _respawn = PlayerKinematicState(
          x: (checkpoint.left + checkpoint.right) / 2,
          y: checkpoint.bottom - tuning.playerHalfHeight,
        );
        _lastCheckpoint = index;
        mechanisms?.captureCheckpoint();
        alpine?.captureCheckpoint();
        events.add(LevelEvent.checkpoint);
      }
    }
    return events;
  }

  LevelCheckpoint? exportCheckpoint({Iterable<String> inputModes = const []}) {
    final world = mechanisms;
    if (_lastCheckpoint == null ||
        world == null ||
        _phase == LevelPhase.completed) {
      return null;
    }
    return LevelCheckpoint.decode({
      'version': LevelCheckpoint.formatVersion,
      'rules': LevelCheckpoint.rulesVersion,
      'contentHash': world.level.contentHash,
      'checkpoint': _lastCheckpoint,
      'visited': _visitedCheckpoints.toList()..sort(),
      'ticks': _ticks,
      'attempts': _attempts,
      'deaths': _deaths,
      'mechanisms': world.exportCheckpoint(),
      if (alpine != null) 'alpine': alpine!.exportCheckpoint(),
      'inputModes': inputModes.toList(),
    });
  }

  /// A cinematic may finish while paused. Save only at an authored marker
  /// occupied on safe ground, using the ordinary checkpoint codec. Official
  /// broad crank stations may extend horizontal reach without moving the actor;
  /// the saved respawn remains the original authored safe marker.
  bool captureScenicCheckpoint({double horizontalReach = 0}) {
    if (horizontalReach < 0 || horizontalReach > 64) {
      throw RangeError.range(horizontalReach, 0, 64, 'horizontalReach');
    }
    if (!_player.grounded || _phase != LevelPhase.playing) return false;
    final body = _player.hitbox(tuning);
    for (var index = 0; index < geometry.checkpoints.length; index++) {
      final marker = geometry.checkpoints[index];
      final activation = Aabb(
        left: marker.left - horizontalReach,
        right: marker.right + horizontalReach,
        top: marker.top,
        bottom: marker.bottom,
      );
      if (!body.overlaps(activation)) continue;
      _respawn = PlayerKinematicState(
        x: (marker.left + marker.right) / 2,
        y: marker.bottom - tuning.playerHalfHeight,
      );
      _lastCheckpoint = index;
      _visitedCheckpoints.add(index);
      mechanisms?.captureCheckpoint();
      alpine?.captureCheckpoint();
      return true;
    }
    return false;
  }

  /// Restore into a fresh simulation. The world is paused until the player
  /// explicitly continues; returning counts an attempt, never a death.
  void restoreSavedCheckpoint(LevelCheckpoint saved) {
    if (_ticks != 0 ||
        mechanisms == null ||
        saved.contentHash != mechanisms!.level.contentHash ||
        saved.visited.any((index) => index >= geometry.checkpoints.length)) {
      throw const FormatException('Checkpoint does not match this level.');
    }
    mechanisms!.importCheckpoint(saved.mechanisms, throughTick: saved.ticks);
    if (saved.alpine != null) {
      if (alpine == null) {
        throw const FormatException('Unexpected alpine state.');
      }
      alpine!.importCheckpoint(saved.alpine!);
    }
    final marker = geometry.checkpoints[saved.checkpoint];
    _respawn = PlayerKinematicState(
      x: (marker.left + marker.right) / 2,
      y: marker.bottom - tuning.playerHalfHeight,
    );
    _lastCheckpoint = saved.checkpoint;
    _visitedCheckpoints.addAll(saved.visited);
    _ticks = saved.ticks;
    _attempts = saved.attempts;
    _deaths = saved.deaths;
    _restoreCheckpoint();
    _paused = true;
  }

  /// Stage-owned cinematic disembark. Reject unsupported or obstructed anchors.
  void placeAtSafeSupport({required double x, required double feet}) {
    final candidate = PlayerKinematicState(
      x: x,
      y: feet - tuning.playerHalfHeight,
      grounded: true,
    );
    final box = candidate.hitbox(tuning);
    if (geometry.collision.overlaps(box) ||
        !geometry.collision
            .queryLanding(box.translated(0, .5), feet)
            .any(box.translated(0, .5).overlaps)) {
      throw const FormatException('Disembark anchor is not safe.');
    }
    clearInput();
    _player = candidate;
    _phase = LevelPhase.playing;
    _goalTouched = false;
  }

  /// Official actors use the same death/retry ownership as terrain hazards.
  bool defeatByActor() {
    if (_paused || _phase != LevelPhase.playing) return false;
    _deaths++;
    _goalTouched = false;
    _phase = LevelPhase.respawning;
    _respawnTime = respawnSeconds;
    clearInput();
    return true;
  }

  void clearInput() {
    mechanisms?.discardInput(throughTick: _ticks);
    cavern?.discardInput(_ticks);
    alpine?.discardInput(_ticks);
    _player = _player.copyWith(
      jumpBufferTimeRemaining: 0,
      velocityY: _jumpHeld && _player.velocityY < 0
          ? _player.velocityY * tuning.jumpCutMultiplier
          : _player.velocityY,
    );
    _jumpHeld = false;
  }

  void setPaused(bool value) {
    if (value) clearInput();
    _paused = value;
  }

  /// A voluntary return restores the saved world, not just the player anchor.
  /// It counts another attempt without inventing a death or resetting run time.
  /// The caller retains pause ownership while capture is being closed.
  bool returnToCheckpoint() {
    if (!hasCheckpoint || _phase == LevelPhase.completed) return false;
    clearInput();
    _restoreCheckpoint();
    return true;
  }

  void _restoreCheckpoint() {
    _player = _respawn;
    _attempts++;
    _phase = LevelPhase.playing;
    _goalTouched = false;
    _respawnTime = 0;
    mechanisms?.restoreCheckpoint(throughTick: _ticks);
    cavern?.reset(_ticks);
    flames?.reset();
    alpine?.reset(_ticks);
    _openGates = _currentOpenGates();
    _successfulMechanisms = _currentSuccessfulMechanisms();
  }

  /// Manual retry restarts the room, clears checkpoints, and counts an attempt.
  void restart() {
    clearInput();
    _respawn = geometry.spawn;
    _player = geometry.spawn;
    _visitedCheckpoints.clear();
    _lastCheckpoint = null;
    _goalTouched = false;
    _phase = LevelPhase.playing;
    _paused = false;
    _respawnTime = 0;
    _attempts++;
    mechanisms?.reset();
    flames?.reset();
    cavern?.reset(_ticks, replenish: false);
    alpine?.reset(_ticks, restart: true);
    _openGates = _currentOpenGates();
    _successfulMechanisms = _currentSuccessfulMechanisms();
  }
}
