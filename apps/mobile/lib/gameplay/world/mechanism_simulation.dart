import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../../levels/level_document_v1.dart' show LevelFormatException;
import '../input/world_input_frame.dart';
import '../movement/game_tuning.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';
import 'compass_bridge.dart';
import 'prism_bridge.dart';
import 'transport_motion.dart';
import 'level_checkpoint.dart';

enum RhythmFeedback { none, tooFast, timedOut }

class MechanismView {
  const MechanismView({
    required this.entity,
    required this.x,
    required this.y,
    required this.active,
    required this.enabled,
    required this.progress,
    required this.blocked,
    required this.seed,
    this.windStrength = 0,
    this.inputValue,
    this.remainingMs = 0,
    this.beats = 0,
    this.beatAgeMs = 0,
    this.rhythmFeedback = RhythmFeedback.none,
    this.materialized = false,
    this.foldProgress = 0,
    this.locked = false,
    this.bridgeAngle = CompassBridge.initialAngle,
    this.activationBounds,
    this.docked = false,
    this.departureReady = false,
    this.lockedAgeMs = 0,
    this.reboardRequired = false,
  });
  final LevelEntity entity;
  final double x;
  final double y;
  final bool active;
  final bool enabled;
  final double progress;
  final bool blocked;
  final int seed;

  /// Signed applied wind magnitude for presentation; never an input source.
  final double windStrength;

  /// Latest usable signed normalized input; null after sampling stops.
  final int? inputValue;
  final double remainingMs;
  final int beats;
  final double beatAgeMs;
  final RhythmFeedback rhythmFeedback;
  final bool materialized;

  /// Folding bridge pose: zero is upright, one is horizontal.
  final double foldProgress;
  final bool locked;
  final double bridgeAngle;
  final Aabb? activationBounds;
  final bool docked;
  final bool departureReady;
  final double lockedAgeMs;
  final bool reboardRequired;
  Aabb get bounds => _mechanismBounds(entity, x, y);
}

Aabb _mechanismBounds(LevelEntity entity, double x, double y) {
  if (entity.kind == ComponentKind.compassBridge) {
    return CompassBridge.deck(entity);
  }
  final deckY = entity.kind == ComponentKind.prismBridge
      ? y + (entity.height - 1) * 32
      : y;
  final thin =
      isRideableTransport(entity.kind) ||
      entity.kind == ComponentKind.railPlatform ||
      entity.kind == ComponentKind.pressureLift ||
      entity.kind == ComponentKind.stabilityBridge ||
      entity.kind == ComponentKind.foldingBridge ||
      entity.kind == ComponentKind.prismBridge;
  return Aabb(
    left: x,
    top: deckY,
    right: x + entity.width * 32,
    bottom: deckY + (thin ? 12 : entity.height * 32),
  );
}

class WorldEffects {
  const WorldEffects(
    this.player,
    this.accelerationX,
    this.accelerationY,
    this.shielded,
  );
  final PlayerKinematicState player;
  final double accelerationX;
  final double accelerationY;
  final bool shielded;
}

class _State {
  _State(this.entity)
    : x = entity.x * 32.0,
      y = entity.y * 32.0,
      transport = isRideableTransport(entity.kind)
          ? TransportMotion(entity)
          : null,
      gateOpen =
          entity.kind == ComponentKind.gate && entity.flag('initiallyOpen'),
      seed = entity.kind == ComponentKind.regionStar
          ? entity.integer('defaultSeed')
          : 0;
  final LevelEntity entity;
  double x;
  double y;
  double distance = 0;
  double charge = 0;
  double wobble = 0;
  double remaining = 0;
  double cooldown = 0;
  double beatAge = 0;
  int beats = 0;
  RhythmFeedback rhythmFeedback = RhythmFeedback.none;
  double rhythmFeedbackMs = 0;
  int lastSequence = -1;
  int seed;
  bool gateOpen;
  bool latched = false;
  bool satisfied = false;
  bool active = false;
  bool enabled = true;
  bool blocked = false;
  bool materialized = false;
  double progress = 0;
  double stationGrace = 0;
  double heldWindValue = 0;
  int? inputValue;
  double foldProgress = 0;
  double bridgeAngle = CompassBridge.initialAngle;
  double? compassHeadingAngle;
  double lockedAgeMs = 0;
  TransportMotion? transport;
  final Map<String, bool> outputs = {};
  _State clone() => _State(entity)
    ..x = x
    ..y = y
    ..distance = distance
    ..charge = charge
    ..wobble = wobble
    ..remaining = remaining
    ..cooldown = cooldown
    ..beatAge = beatAge
    ..beats = beats
    ..rhythmFeedback = rhythmFeedback
    ..rhythmFeedbackMs = rhythmFeedbackMs
    ..lastSequence = lastSequence
    ..seed = seed
    ..gateOpen = gateOpen
    ..latched = latched
    ..satisfied = satisfied
    ..active = active
    ..enabled = enabled
    ..blocked = blocked
    ..materialized = materialized
    ..progress = progress
    ..stationGrace = stationGrace
    ..heldWindValue = heldWindValue
    ..inputValue = inputValue
    ..foldProgress = foldProgress
    ..bridgeAngle = bridgeAngle
    ..compassHeadingAngle = compassHeadingAngle
    ..lockedAgeMs = lockedAgeMs
    ..transport = transport?.clone()
    ..outputs.addAll(outputs);
  Map<String, Object?> checkpointData() => {
    'x': x,
    'y': y,
    'distance': distance,
    'charge': charge,
    'wobble': wobble,
    'remaining': remaining,
    'cooldown': cooldown,
    'beatAge': beatAge,
    'progress': progress,
    'stationGrace': stationGrace,
    'heldWindValue': heldWindValue,
    'foldProgress': foldProgress,
    'bridgeAngle': bridgeAngle,
    'lockedAgeMs': lockedAgeMs,
    'gateOpen': gateOpen,
    'latched': latched,
    'satisfied': satisfied,
    'active': active,
    'enabled': enabled,
    'blocked': blocked,
    'materialized': materialized,
    'beats': beats,
    'seed': seed,
    'compassHeadingAngle': compassHeadingAngle,
    'outputs': Map<String, bool>.of(outputs),
    'transport': transport?.checkpointData(),
  };

  factory _State.fromCheckpoint(LevelEntity entity, Object? value) {
    final row = checkpointMap(value);
    if (row.length != 26) {
      throw const FormatException('Invalid mechanism checkpoint.');
    }
    final state = _State(entity);
    state.x = checkpointNumber(row['x']);
    state.y = checkpointNumber(row['y']);
    state.distance = checkpointNumber(row['distance']);
    state.charge = checkpointNumber(row['charge']);
    state.wobble = checkpointNumber(row['wobble']);
    state.remaining = checkpointNumber(row['remaining']);
    state.cooldown = checkpointNumber(row['cooldown']);
    state.beatAge = checkpointNumber(row['beatAge']);
    state.progress = checkpointNumber(row['progress']);
    state.stationGrace = checkpointNumber(row['stationGrace']);
    state.heldWindValue = checkpointNumber(row['heldWindValue']);
    state.foldProgress = checkpointNumber(row['foldProgress']);
    state.bridgeAngle = checkpointNumber(row['bridgeAngle']);
    state.lockedAgeMs = checkpointNumber(row['lockedAgeMs']);
    state.gateOpen = checkpointBool(row['gateOpen']);
    state.latched = checkpointBool(row['latched']);
    state.satisfied = checkpointBool(row['satisfied']);
    state.active = checkpointBool(row['active']);
    state.enabled = checkpointBool(row['enabled']);
    state.blocked = checkpointBool(row['blocked']);
    state.materialized = checkpointBool(row['materialized']);
    state.beats = checkpointInt(row['beats'], 0, 1000000);
    state.seed = checkpointInt(row['seed'], 0, 2147483647);
    state.compassHeadingAngle = row['compassHeadingAngle'] == null
        ? null
        : checkpointNumber(row['compassHeadingAngle']);
    final outputs = checkpointMap(row['outputs']);
    if (outputs.length > 16) {
      throw const FormatException('Invalid signal outputs.');
    }
    for (final entry in outputs.entries) {
      state.outputs[entry.key] = checkpointBool(entry.value);
    }
    if (state.transport == null) {
      if (row['transport'] != null) {
        throw const FormatException('Unexpected transport.');
      }
    } else {
      state.transport!.restoreSavedCheckpoint(row['transport']);
    }
    // A newly opened sensor session starts a new sequence. Never restore its
    // old sequence number, live sample, or presentation feedback.
    state.lastSequence = -1;
    return state;
  }

  Aabb get bounds => _mechanismBounds(entity, x, y);
  Aabb? get activationBounds => entity.fieldWindControl
      ? bounds
      : entity.movingMarkedShore
      ? Aabb(
          left: x,
          top: y - 128,
          right: x + entity.width * 32,
          bottom: y + 32,
        )
      : entity.activation == null
      ? null
      : MechanismSimulation.area(entity.activation!).translated(
          transport == null ? 0 : x - entity.x * 32,
          transport == null ? 0 : y - entity.y * 32,
        );
  bool get moving =>
      transport != null ||
      entity.kind == ComponentKind.railPlatform ||
      entity.kind == ComponentKind.pressureLift;
  bool get solid =>
      moving ||
      (entity.kind == ComponentKind.gate && !active) ||
      (entity.kind == ComponentKind.stabilityBridge && materialized) ||
      (entity.kind == ComponentKind.compassBridge && materialized) ||
      (entity.kind == ComponentKind.prismBridge && materialized) ||
      (entity.kind == ComponentKind.foldingBridge && materialized);
  MechanismView get view => MechanismView(
    entity: entity,
    x: x,
    y: y,
    active: active,
    enabled: enabled,
    progress: progress,
    blocked: blocked,
    seed: seed,
    windStrength: active ? heldWindValue / 1000 : 0,
    inputValue: inputValue,
    remainingMs: remaining,
    beats: beats,
    beatAgeMs: beatAge,
    rhythmFeedback: rhythmFeedback,
    materialized: materialized,
    foldProgress: foldProgress,
    locked:
        (entity.kind == ComponentKind.foldingBridge ||
            entity.kind == ComponentKind.prismBridge ||
            entity.kind == ComponentKind.compassBridge) &&
        latched,
    bridgeAngle: bridgeAngle,
    activationBounds: activationBounds,
    docked: transport?.docked ?? false,
    departureReady: transport?.departureReady ?? false,
    lockedAgeMs: lockedAgeMs,
    reboardRequired: transport?.reboardRequired ?? false,
  );
}

/// Deterministic processed-input and signal-graph simulation. No Flutter,
/// native sensor subscriptions, wall clock, randomness or rendering calls.
class MechanismSimulation {
  MechanismSimulation(
    this.level,
    this.staticWorld, {
    this.remotelyControlledTransports = const {},
  }) {
    final issues = level.retiredCameraIssues;
    if (issues.isNotEmpty) throw LevelFormatException(issues);
    _states = {for (final entity in level.entities) entity.id: _State(entity)};
    for (final id in remotelyControlledTransports) {
      if (_states[id]?.transport == null) {
        throw ArgumentError(
          'Remote control requires an existing transport: $id',
        );
      }
    }
    for (final state in _states.values) {
      if (state.entity.kind == ComponentKind.gate) {
        state.active = state.gateOpen;
      }
    }
    _order = level.signalOrder
        .map((entity) => entity.id)
        .toList(growable: false);
    _channels = {
      for (final channel in level.channels) channel.id: channel.source,
    };
    _incoming = {
      for (final link in level.links) '${link.to}:${link.input}': link,
    };
    captureCheckpoint();
    collision = _MechanismCollision(this);
  }
  final LevelDocumentV2 level;
  final SolidCollisionWorld staticWorld;

  /// Official opt-in only. Ordinary editor transports still require boarding.
  final Set<String> remotelyControlledTransports;
  late final SolidCollisionWorld collision;
  late Map<String, _State> _states;
  late Map<String, _State> _checkpoint;
  late final List<String> _order;
  late final Map<String, ChannelSource> _channels;
  late final Map<String, SignalLink> _incoming;
  int _lastTick = 0;
  int _minimumSampleTick = 0;
  int _revision = 0;
  Iterable<MechanismView> get views => _order.map((id) => _states[id]!.view);
  MechanismView view(String id) => _states[id]!.view;

  /// Explicit story operation; ordinary gates still follow their signal graph.
  /// A closing gate cannot be placed through a protected actor.
  bool setGateOpen(
    String id,
    bool open, {
    Iterable<Aabb> protectedBodies = const [],
  }) {
    final state = _states[id];
    if (state == null || state.entity.kind != ComponentKind.gate) {
      throw ArgumentError('Story gate must exist: $id');
    }
    if (!open && protectedBodies.any(state.bounds.overlaps)) return false;
    if (state.gateOpen != open) _revision++;
    state.gateOpen = state.active = open;
    return true;
  }

  /// Release a clasp only when the entire crossing is clear. The usual folding
  /// update then raises the same board at its original rate, in reverse.
  /// No previous level calls this operation, so their clasps remain permanent.
  bool closeFoldingBridge(
    String id, {
    required Iterable<Aabb> protectedBodies,
  }) {
    final state = _states[id];
    if (state == null || state.entity.kind != ComponentKind.foldingBridge) {
      throw ArgumentError('Story crossing must be a folding bridge: $id');
    }
    final deck = state.bounds;
    final occupied = Aabb(
      left: deck.left,
      right: deck.right,
      top: deck.top - 120,
      bottom: deck.bottom + 1,
    );
    if (!state.latched || protectedBodies.any(occupied.overlaps)) return false;
    state.latched = state.active = state.materialized = false;
    state.charge = state.progress = state.lockedAgeMs = 0;
    state.outputs['active'] = false;
    _revision++;
    return true;
  }

  MechanismView? riddenTransport(
    PlayerKinematicState player,
    GameTuning tuning,
  ) {
    for (final state in _states.values) {
      if (state.transport != null && _riding(state, player, tuning)) {
        return state.view;
      }
    }
    return null;
  }

  MechanismView? riddenMovingMechanism(
    PlayerKinematicState player,
    GameTuning tuning,
  ) {
    for (final state in _states.values) {
      if ((state.transport != null || state.entity.movingMarkedShore) &&
          _riding(state, player, tuning)) {
        return state.view;
      }
    }
    return null;
  }

  /// Continuous control eligibility is independent of foot support. Jumping
  /// inside the same moving region keeps ownership, but never carries a body.
  Set<String> eligibleMovingIds(
    PlayerKinematicState player,
    GameTuning tuning,
  ) => {
    for (final state in _states.values)
      if (state.entity.movingMarkedShore &&
          state.activationBounds!.overlaps(player.hitbox(tuning)))
        state.entity.id,
  };

  /// Wind owns its whole authored field, including while the traveller jumps.
  /// It never becomes a platform or physically carries the traveller.
  Set<String> eligibleWindIds(PlayerKinematicState player, GameTuning tuning) =>
      {
        for (final state in _states.values)
          if (state.entity.fieldWindControl &&
              state.bounds.overlaps(player.hitbox(tuning)))
            state.entity.id,
      };

  bool _riding(_State state, PlayerKinematicState player, GameTuning tuning) {
    final body = player.hitbox(tuning), deck = state.bounds;
    return player.velocityY >= 0 &&
        (body.bottom - deck.top).abs() <= tuning.supportProbeDistance &&
        body.right > deck.left &&
        body.left < deck.right &&
        (state.activationBounds?.overlaps(body) ?? false);
  }

  bool output(String id, String port) => _states[id]?.outputs[port] ?? false;
  bool? _input(String id, String port) {
    final link = _incoming['$id:$port'];
    return link == null ? null : output(link.from, link.output);
  }

  static Aabb area(GridRect rect) => Aabb(
    left: rect.x * 32.0,
    top: rect.y * 32.0,
    right: (rect.x + rect.width) * 32.0,
    bottom: (rect.y + rect.height) * 32.0,
  );

  WorldEffects step({
    required PlayerKinematicState player,
    required WorldInputFrame input,
    required int tick,
    required GameTuning tuning,
  }) => _step(player: player, input: input, tick: tick, tuning: tuning);

  WorldEffects _step({
    required PlayerKinematicState player,
    required WorldInputFrame input,
    required int tick,
    required GameTuning tuning,
    Set<String>? stationEntities,
  }) {
    if (tick <= _lastTick) throw ArgumentError('Mechanism ticks must advance');
    _revision++;
    _lastTick = tick;
    final ms = tuning.fixedStep * 1000;
    var carried = player;
    var forceX = 0.0;
    var forceY = 0.0;
    var shielded = false;
    for (final id in _order) {
      final state = _states[id]!;
      final entity = state.entity;
      final body = carried.hitbox(tuning);
      if (stationEntities != null && !stationEntities.contains(id)) {
        // A pulse from the preceding gameplay tick has already been consumed.
        // Other timers, platforms and hazards remain frozen during sampling.
        state.outputs.remove('pulse');
        continue;
      }
      final source = _channels[entity.binding];
      final observed = source != null
          ? input.usable(
              source,
              tick,
              minimumTick: _minimumSampleTick,
              entityId: id,
            )
          : null;
      state.enabled = _input(id, 'enabled') ?? true;
      final inArea =
          (state.activationBounds?.overlaps(body) ?? false) &&
          (state.entity.movingMarkedShore ||
              state.transport == null ||
              _riding(state, carried, tuning) ||
              (remotelyControlledTransports.contains(id) && carried.grounded));
      state.inputValue =
          inArea &&
              state.enabled &&
              (entity.kind != ComponentKind.compassBridge ||
                  (observed != null &&
                      observed.quality >= entity.integer('minQuality')))
          ? observed?.value
          : null;
      if (stationEntities == null &&
          !entity.fieldWindControl &&
          state.stationGrace > 0 &&
          observed == null &&
          state.enabled) {
        state.stationGrace = math.max(0, state.stationGrace - ms);
        if (entity.kind == ComponentKind.windField &&
            state.active &&
            state.bounds.overlaps(body)) {
          final force = state.heldWindValue / 1000 * entity.integer('force');
          if (entity.choice('axis') == 'horizontal') {
            forceX += force;
          } else {
            forceY -= force;
          }
        }
        if (entity.kind == ComponentKind.proximityWard && state.active) {
          shielded = true;
        }
        continue;
      }
      state.stationGrace = 0;
      state.outputs.clear();
      state.blocked = false;
      state.cooldown = math.max(0, state.cooldown - ms);
      state.remaining = math.max(0, state.remaining - ms);
      if (state.latched) state.lockedAgeMs += ms;
      final sample = inArea && state.enabled ? observed : null;
      var pulse = false;
      if (source != null &&
          ComponentCatalogue.standard.channels[source]!['signal'] == 'pulse' &&
          observed != null &&
          observed.value == 1 &&
          observed.sequence > state.lastSequence) {
        state.lastSequence = observed.sequence;
        pulse = sample != null;
      }
      if (!state.enabled) {
        state.transport?.clearInput();
        state.active = false;
        state.charge = 0;
        state.beats = 0;
        state.progress = 0;
        state.materialized = false;
        state.satisfied = false;
        state.wobble = 0;
        state.beatAge = 0;
        state.rhythmFeedback = RhythmFeedback.none;
        state.rhythmFeedbackMs = 0;
        continue;
      }
      switch (entity.kind) {
        // Static world geometry and lifecycle implement these behaviours.
        case ComponentKind.slope:
        case ComponentKind.slideZone:
        case ComponentKind.headlamp:
        case ComponentKind.lightSwarm:
        case ComponentKind.glowThread:
        case ComponentKind.sideCurrent:
        case ComponentKind.crumblingLedge:
        case ComponentKind.lowArch:
        case ComponentKind.fixedLamp:
        case ComponentKind.rockfall:
        case ComponentKind.avalanche:
        case ComponentKind.blizzard:
        case ComponentKind.climbWall:
        case ComponentKind.piton:
        case ComponentKind.flameVent:
        case ComponentKind.fallZone:
        case ComponentKind.playerSpawn:
        case ComponentKind.goal:
        case ComponentKind.checkpoint:
        case ComponentKind.spikeUp:
        case ComponentKind.spikeDown:
        case ComponentKind.spikeLeft:
        case ComponentKind.spikeRight:
          break;
        case ComponentKind.gate:
          state.gateOpen = _input(id, 'open') ?? state.gateOpen;
          if (_input(id, 'toggle') ?? false) state.gateOpen = !state.gateOpen;
          state.blocked = !state.gateOpen && state.bounds.overlaps(body);
          state.active = state.gateOpen || state.blocked;
        case ComponentKind.railPlatform:
        case ComponentKind.pressureLift:
          final control = sample == null
              ? 0.0
              : ((sample.value -
                            (entity.kind == ComponentKind.pressureLift
                                ? entity.integer('ballast')
                                : 0)) /
                        1000)
                    .clamp(-1.0, 1.0);
          carried = _movePlatform(
            state,
            carried,
            control * entity.integer('speed') * tuning.fixedStep,
            tuning,
          );
          state.active = control != 0;
        case ComponentKind.ferryPlatform:
        case ComponentKind.tiltElevator:
          final transport = state.transport!;
          final before = state.distance;
          final amount = transport.requestDelta(
            distance: before,
            input: sample?.value,
            riding:
                (entity.movingMarkedShore && inArea) ||
                _riding(state, carried, tuning) ||
                (remotelyControlledTransports.contains(id) &&
                    inArea &&
                    carried.grounded),
            ashore:
                carried.grounded &&
                staticWorld
                    .queryLanding(
                      body.translated(0, tuning.supportProbeDistance),
                      body.bottom,
                    )
                    .any(
                      body.translated(0, tuning.supportProbeDistance).overlaps,
                    ),
            seconds: tuning.fixedStep,
          );
          if (amount != 0) {
            carried = _movePlatform(state, carried, amount, tuning);
          }
          transport.moved(before, state.distance);
          state.active = state.distance != before;
        case ComponentKind.windField:
          state.active = sample != null;
          state.heldWindValue = sample?.value.toDouble() ?? 0;
          if (sample != null && state.bounds.overlaps(body)) {
            final force = sample.value / 1000 * entity.integer('force');
            if (entity.choice('axis') == 'horizontal') {
              forceX += force;
            } else {
              forceY -= force;
            }
          }
          state.progress = sample == null ? 0 : sample.value.abs() / 1000;
        case ComponentKind.stabilityBridge:
          if (state.remaining == 0) {
            if (sample != null && sample.value >= entity.integer('threshold')) {
              state.wobble = 0;
              state.charge += ms;
            } else {
              state.wobble += ms;
              if (state.wobble > entity.integer('graceMs')) state.charge = 0;
            }
            if (state.charge + 1e-8 >= entity.integer('chargeMs')) {
              state.remaining = entity.integer('holdMs').toDouble();
              state.charge = 0;
            }
          }
          state.active = state.remaining > 1e-8;
          state.progress = state.active
              ? state.remaining / entity.integer('holdMs')
              : (state.charge / entity.integer('chargeMs')).clamp(0, 1);
          state.materialized =
              state.active &&
              (state.materialized || !state.bounds.overlaps(body));
          state.outputs['active'] = state.materialized;
        case ComponentKind.foldingBridge:
          final directed =
              (sample?.value ?? 0) *
              (entity.choice('foldDirection') == 'right' ? 1 : -1);
          final target = entity.integer('target');
          // Once the board reaches its stop, more tilt must still engage the
          // clasp. An upper alignment limit would show a flat, unlockable board.
          final loweredEnough =
              sample != null &&
              directed >= target - entity.integer('tolerance');
          final desired = loweredEnough
              ? 1.0
              : (directed / target).clamp(0.0, 1.0);
          // Full travel takes at least half a second, independent of frame rate.
          final change = (desired - state.foldProgress).clamp(
            -ms / 500,
            ms / 500,
          );
          state.foldProgress = state.latched ? 1 : state.foldProgress + change;
          final aligned = loweredEnough && state.foldProgress >= .98;
          state.charge = aligned ? state.charge + ms : 0;
          if (state.charge + 1e-8 >= entity.integer('dwellMs')) {
            state.latched = true;
          }
          if (state.latched) state.foldProgress = 1;
          state.progress = state.latched
              ? 1
              : (state.charge / entity.integer('dwellMs')).clamp(0.0, 1.0);
          // A board never materializes through an overlapping player.
          state.materialized =
              state.latched &&
              (state.materialized || !state.bounds.overlaps(body));
          state.blocked = state.latched && !state.materialized;
          state.active = state.materialized;
          state.outputs['active'] = state.active;
        case ComponentKind.resonanceSwitch:
          state.active = pulse && state.cooldown <= 1e-8;
          if (state.active) {
            state.cooldown = entity.integer('cooldownMs').toDouble();
          }
          state.outputs['pulse'] = state.active;
          state.progress = 1 - state.cooldown / entity.integer('cooldownMs');
        case ComponentKind.prismWheel:
          _station(
            state,
            sample != null &&
                (sample.value - entity.integer('target')).abs() <=
                    entity.integer('tolerance'),
            entity.integer('dwellMs'),
            ms,
          );
        case ComponentKind.prismBridge:
          final aligned =
              sample != null && PrismBridge.aligned(entity, sample.value);
          if (!state.latched) {
            state.charge = aligned ? state.charge + ms : 0;
            state.latched = state.charge + 1e-8 >= entity.integer('dwellMs');
          }
          state.foldProgress = state.latched
              ? math.min(1, state.foldProgress + ms / 450)
              : 0;
          state.progress = state.latched
              ? 1
              : (state.charge / entity.integer('dwellMs')).clamp(0, 1);
          state.materialized =
              state.foldProgress >= 1 &&
              (state.materialized || !state.bounds.overlaps(body));
          state.blocked = state.foldProgress >= 1 && !state.materialized;
          state.active = state.materialized;
          state.outputs['active'] = state.active;
        case ComponentKind.compassBeacon:
          _station(
            state,
            sample != null &&
                sample.quality >= entity.integer('minQuality') &&
                _circularDistance(sample.value, entity.integer('target')) <=
                    entity.integer('tolerance'),
            entity.integer('dwellMs'),
            ms,
          );
        case ComponentKind.compassBridge:
          _compassBridge(state, sample, body, ms);
        case ComponentKind.echoBellows:
          _station(
            state,
            sample != null && sample.value >= entity.integer('threshold'),
            entity.integer('chargeMs'),
            ms,
          );
        case ComponentKind.rhythmLock:
          state.beatAge += ms;
          state.rhythmFeedbackMs = math.max(0, state.rhythmFeedbackMs - ms);
          if (state.rhythmFeedbackMs == 0) {
            state.rhythmFeedback = RhythmFeedback.none;
          }
          if (sample == null) {
            // Losing capture or leaving the mark is not a timing mistake.
            state.beats = 0;
            state.rhythmFeedback = RhythmFeedback.none;
            state.rhythmFeedbackMs = 0;
          } else if (state.beats > 0 &&
              state.beatAge >
                  entity.integer('intervalMs') +
                      entity.integer('toleranceMs') +
                      1e-8) {
            state.beats = 0;
            state.rhythmFeedback = RhythmFeedback.timedOut;
            state.rhythmFeedbackMs = 1200;
          }
          if (pulse) {
            final tooFast =
                state.beats > 0 &&
                state.beatAge <
                    entity.integer('intervalMs') -
                        entity.integer('toleranceMs') -
                        1e-8;
            state.beats = state.beats == 0 || tooFast ? 1 : state.beats + 1;
            state.beatAge = 0;
            state.rhythmFeedback = tooFast
                ? RhythmFeedback.tooFast
                : RhythmFeedback.none;
            state.rhythmFeedbackMs = tooFast ? 1200 : 0;
          }
          state.active =
              state.latched || state.beats >= entity.integer('beats');
          if (state.active) {
            state.rhythmFeedback = RhythmFeedback.none;
            state.rhythmFeedbackMs = 0;
          }
          if (state.active && entity.flag('latch')) state.latched = true;
          state.progress = state.active
              ? 1
              : state.beats / entity.integer('beats');
          state.outputs['active'] = state.active;
        case ComponentKind.pitchBloom:
          _station(
            state,
            sample != null &&
                sample.confidence >= entity.integer('minConfidence') &&
                (sample.value - entity.integer('target')).abs() <=
                    entity.integer('tolerance'),
            entity.integer('dwellMs'),
            ms,
          );
        case ComponentKind.colourLens:
        case ComponentKind.shadowGate:
          throw StateError('Retired camera mechanism');
        case ComponentKind.quietCrystal:
          state.satisfied =
              sample != null &&
              (state.satisfied
                  ? sample.value <=
                        entity.integer('threshold') +
                            entity.integer('hysteresis')
                  : sample.value <= entity.integer('threshold'));
          _station(state, state.satisfied, entity.integer('dwellMs'), ms);
        case ComponentKind.ambientBloom:
          state.satisfied =
              sample != null &&
              (state.satisfied
                  ? sample.value >=
                        entity.integer('threshold') -
                            entity.integer('hysteresis')
                  : sample.value >= entity.integer('threshold'));
          _station(state, state.satisfied, entity.integer('dwellMs'), ms);
        case ComponentKind.proximityWard:
          if (pulse) state.remaining = entity.integer('durationMs').toDouble();
          state.active = state.remaining > 1e-8;
          state.progress = state.remaining / entity.integer('durationMs');
          state.outputs['active'] = state.active;
          shielded = shielded || state.active;
        case ComponentKind.regionStar:
          if (sample != null) {
            state.seed = sample.value;
            state.latched = true;
          }
          state.active = state.latched;
          state.progress = state.active ? 1 : 0;
          state.outputs['active'] = state.active;
      }
    }
    return WorldEffects(
      carried,
      forceX.clamp(-1200, 1200),
      forceY.clamp(-1200, 1200),
      shielded,
    );
  }

  static int _circularDistance(int value, int target) {
    final distance = (value - target).abs();
    return math.min(distance, 1000 - distance);
  }

  void _compassBridge(_State state, WorldSample? sample, Aabb body, double ms) {
    final entity = state.entity;
    final reliable =
        sample != null && sample.quality >= entity.integer('minQuality');
    if (!state.latched && entity.definitionVersion >= 2) {
      if (reliable) {
        state.compassHeadingAngle = CompassBridge.trackingAngle(
          sample.value,
          entity,
          state.compassHeadingAngle ?? state.bridgeAngle,
        );
      }
      final accepted =
          reliable &&
          CompassBridge.errorDegrees(sample.value, entity).abs() <=
              entity.integer('toleranceDegrees');
      final dwell = entity.integer('dwellMs').toDouble();
      state.charge = accepted ? math.min(state.charge + ms, dwell) : 0;
      final held = state.charge + 1e-8 >= dwell;
      final desired = held
          ? CompassBridge.horizontalAngle(state.bridgeAngle)
          : reliable
          ? state.compassHeadingAngle!
          : state.bridgeAngle;
      // Heading acceptance fills the dial while the board keeps following the
      // phone. Only a completed hold returns it to the nearest horizontal stop.
      state.bridgeAngle += (desired - state.bridgeAngle).clamp(
        -ms * math.pi / 500,
        ms * math.pi / 500,
      );
      state.latched = held && (desired - state.bridgeAngle).abs() < .001;
      if (state.latched) state.bridgeAngle = desired;
    } else if (!state.latched) {
      final desired = reliable
          ? CompassBridge.desiredAngle(sample.value, entity)
          : state.bridgeAngle;
      // The spindle moves at a bounded 120 degrees/second. The dwell begins
      // only once the deck has reached its stops, so visual and collision lock
      // cannot disagree even when a touch heading jumps straight to the target.
      final turn = (desired - state.bridgeAngle).clamp(
        -ms * math.pi / 1500,
        ms * math.pi / 1500,
      );
      state.bridgeAngle += turn;
      final aligned =
          reliable &&
          CompassBridge.errorDegrees(sample.value, entity).abs() <=
              entity.integer('toleranceDegrees') &&
          state.bridgeAngle.abs() < .001;
      state.charge = aligned ? state.charge + ms : 0;
      state.latched = state.charge + 1e-8 >= entity.integer('dwellMs');
    }
    if (state.latched && entity.definitionVersion == 1) state.bridgeAngle = 0;
    state.progress = state.latched
        ? 1
        : (state.charge / entity.integer('dwellMs')).clamp(0.0, 1.0);
    // A person falling through the gap never becomes trapped in a new deck.
    state.materialized =
        state.latched && (state.materialized || !state.bounds.overlaps(body));
    state.blocked = state.latched && !state.materialized;
    state.active = state.materialized;
    state.outputs['active'] = state.active;
  }

  void _station(_State state, bool satisfied, int durationMs, double ms) {
    state.charge = satisfied ? state.charge + ms : 0;
    state.active = state.latched || state.charge + 1e-8 >= durationMs;
    if (state.active && state.entity.flag('latch')) state.latched = true;
    state.progress = state.active ? 1 : (state.charge / durationMs).clamp(0, 1);
    state.outputs['active'] = state.active;
  }

  PlayerKinematicState _movePlatform(
    _State state,
    PlayerKinematicState player,
    double amount,
    GameTuning tuning,
  ) {
    final track = state.entity.track;
    final lengths = <double>[];
    var total = 0.0;
    for (var i = 1; i < track.length; i++) {
      final length =
          ((track[i].x - track[i - 1].x).abs() +
              (track[i].y - track[i - 1].y).abs()) *
          32.0;
      lengths.add(length);
      total += length;
    }
    final next = (state.distance + amount).clamp(0.0, total);
    var offset = next;
    var index = 0;
    while (index < lengths.length - 1 && offset > lengths[index]) {
      offset -= lengths[index];
      index++;
    }
    final ratio = offset / lengths[index];
    final from = track[index];
    final to = track[index + 1];
    final x = (from.x + (to.x - from.x) * ratio) * 32;
    final y = (from.y + (to.y - from.y) * ratio) * 32;
    final dx = x - state.x;
    final dy = y - state.y;
    final old = state.bounds;
    final proposed = old.translated(dx, dy);
    final body = player.hitbox(tuning);
    final riding =
        player.velocityY >= 0 &&
        (body.bottom - old.top).abs() <= tuning.supportProbeDistance &&
        body.right > old.left &&
        body.left < old.right;
    final sweptPlatform = _union(old, proposed);
    bool blocked(Aabb box) =>
        staticWorld.overlaps(box) ||
        _states.values.any(
          (other) =>
              other != state && other.solid && other.bounds.overlaps(box),
        );
    var stop =
        blocked(sweptPlatform) || (!riding && sweptPlatform.overlaps(body));
    if (riding) {
      final sweptPlayer = _union(body, body.translated(dx, dy));
      stop =
          stop ||
          blocked(sweptPlayer) ||
          (dy > 0 &&
              staticWorld
                  .queryLanding(sweptPlayer, body.bottom)
                  .any(sweptPlayer.overlaps));
    }
    if (stop) {
      state.blocked = amount != 0;
      return player;
    }
    state.x = x;
    state.y = y;
    state.distance = next;
    state.progress = next / total;
    return riding
        ? player.copyWith(x: player.x + dx, y: player.y + dy)
        : player;
  }

  static Aabb _union(Aabb a, Aabb b) => Aabb(
    left: math.min(a.left, b.left),
    top: math.min(a.top, b.top),
    right: math.max(a.right, b.right),
    bottom: math.max(a.bottom, b.bottom),
  );
  Map<String, Object?> exportCheckpoint() => {
    for (final entry in _checkpoint.entries)
      entry.key: entry.value.checkpointData(),
  };

  void importCheckpoint(Map<String, Object?> rows, {required int throughTick}) {
    if (rows.length != _states.length ||
        rows.keys.any((id) => !_states.containsKey(id))) {
      throw const FormatException(
        'Checkpoint mechanisms do not match this map.',
      );
    }
    final restored = {
      for (final entity in level.entities)
        entity.id: _State.fromCheckpoint(entity, rows[entity.id]),
    };
    _checkpoint = restored;
    _lastTick = throughTick;
    restoreCheckpoint(throughTick: throughTick);
  }

  void captureCheckpoint() {
    _checkpoint = {
      for (final entry in _states.entries) entry.key: entry.value.clone(),
    };
  }

  void restoreCheckpoint({int? throughTick}) {
    _revision++;
    _states = {
      for (final entry in _checkpoint.entries) entry.key: entry.value.clone(),
    };
    discardInput(throughTick: throughTick);
  }

  void reset() {
    _revision++;
    _states = {for (final entity in level.entities) entity.id: _State(entity)};
    for (final state in _states.values) {
      if (state.entity.kind == ComponentKind.gate) {
        state.active = state.gateOpen;
      }
    }
    captureCheckpoint();
    discardInput();
  }

  void discardInput({int? throughTick}) {
    for (final state in _states.values) {
      state.inputValue = null;
      state.rhythmFeedback = RhythmFeedback.none;
      state.rhythmFeedbackMs = 0;
      state.transport?.clearInput();
      if (state.entity.fieldWindControl) _clearWind(state);
    }
    // Room time advances during respawn while mechanism timers stay frozen.
    // Never lower an existing barrier when resetting/restoring mechanism state.
    _minimumSampleTick = math.max(
      _minimumSampleTick,
      math.max(_lastTick, throughTick ?? 0) + 1,
    );
  }

  /// Releasing one live field cannot retain a station setting or a late force,
  /// and must not stop unrelated mechanisms sharing its input source.
  void releaseWind(String id) {
    final state = _states[id];
    if (state != null && state.entity.fieldWindControl) _clearWind(state);
  }

  void _clearWind(_State state) {
    state.inputValue = null;
    state.heldWindValue = 0;
    state.stationGrace = 0;
    state.active = false;
    state.progress = 0;
    state.outputs['active'] = false;
  }

  /// A stationary fork advances the selected mechanism and its direct gates.
  /// Its caller pauses LevelSimulation; confirm commits only simulated state.
  MechanismStation beginStation(
    String id,
    PlayerKinematicState player,
    GameTuning tuning,
  ) {
    final state = _states[id];
    if (state == null ||
        state.transport != null ||
        _channels[state.entity.binding] == null ||
        (state.entity.activation == null && !state.entity.fieldWindControl) ||
        !(state.activationBounds?.overlaps(player.hitbox(tuning)) ?? false)) {
      throw StateError('Enter the marked mechanism area first');
    }
    final changed = {
      id,
      for (final link in level.links)
        if (link.from == id &&
            _states[link.to]!.entity.kind == ComponentKind.gate)
          link.to,
    };
    final fork = MechanismSimulation(level, staticWorld)
      .._states = {for (final e in _states.entries) e.key: e.value.clone()}
      .._lastTick = math.max(_lastTick, WorldInputFrame.staleAfterTicks);
    fork._minimumSampleTick = fork._lastTick + 1;
    fork._states[id]!.lastSequence = -1;
    fork._states[id]!.stationGrace = 0;
    return MechanismStation._(
      this,
      ++_revision,
      fork,
      id,
      changed,
      player,
      tuning,
    );
  }
}

/// Fixed-step safe-station transaction. No device ownership or Flutter timing.
class MechanismStation {
  MechanismStation._(
    this._owner,
    this._revision,
    this._fork,
    this.entityId,
    this._changed,
    this._player,
    this._tuning,
  );
  static const rulesVersion = 'swaybound-1.station-1';
  final MechanismSimulation _owner, _fork;
  final int _revision;
  final String entityId;
  final Set<String> _changed;
  final PlayerKinematicState _player;
  final GameTuning _tuning;
  bool _closed = false;
  bool _received = false;
  int get tick => _fork._lastTick;
  ChannelSource get source => _fork._channels[view.entity.binding]!;
  MechanismView get view => _fork.view(entityId);

  /// Read-only presentation of the authoritative station fork and linked gates.
  /// Callers must not advance or mutate this simulation.
  MechanismSimulation get preview => _fork;
  bool get canConfirm => !_closed && _received && _owner._revision == _revision;

  void step(WorldInputFrame input) {
    if (_closed || _owner._revision != _revision) {
      throw StateError('Station is no longer active');
    }
    final next = tick + 1;
    if (input.usable(source, next, minimumTick: _fork._minimumSampleTick) !=
        null) {
      _received = true;
    }
    _fork._step(
      player: _player,
      input: input,
      tick: next,
      tuning: _tuning,
      stationEntities: _changed,
    );
  }

  void confirm() {
    if (!canConfirm) throw StateError('No valid station result to confirm');
    for (final id in _changed) {
      final state = _fork._states[id]!.clone();
      state.outputs.remove('pulse');
      state.lastSequence = -1;
      if (id == entityId &&
          !state.entity.fieldWindControl &&
          state.entity.kind != ComponentKind.resonanceSwitch &&
          state.entity.kind != ComponentKind.foldingBridge &&
          state.entity.kind != ComponentKind.prismBridge &&
          state.entity.kind != ComponentKind.compassBridge) {
        // Confirmed environment remains available while the player regains grip.
        // A fresh equivalent input overrides this hold. Movement timers are frozen.
        state.stationGrace = 3000;
      }
      _owner._states[id] = state;
    }
    _owner._revision++;
    _owner.discardInput();
    _closed = true;
  }

  void cancel() {
    _closed = true;
  }
}

class _MechanismCollision extends SolidCollisionWorld {
  _MechanismCollision(this.simulation);
  final MechanismSimulation simulation;
  @override
  Iterable<Aabb> query(Aabb bounds) sync* {
    yield* simulation.staticWorld.query(bounds);
    for (final state in simulation._states.values) {
      if (state.solid &&
          state.entity.kind != ComponentKind.stabilityBridge &&
          state.bounds.overlaps(bounds)) {
        yield state.bounds;
      }
    }
  }

  @override
  Iterable<Aabb> queryLanding(Aabb bounds, double previousFeet) sync* {
    yield* simulation.staticWorld.queryLanding(bounds, previousFeet);
    for (final state in simulation._states.values) {
      if (state.solid &&
          state.bounds.overlaps(bounds) &&
          (state.entity.kind != ComponentKind.stabilityBridge ||
              previousFeet <= state.y + .01)) {
        yield state.bounds;
      }
    }
  }
}
