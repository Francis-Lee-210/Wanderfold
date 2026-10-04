import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../input/world_input_frame.dart';
import '../input/sound_pulse_trigger.dart';
import '../world/compass_bridge.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

const cavernKinds = {
  ComponentKind.slope,
  ComponentKind.slideZone,
  ComponentKind.headlamp,
  ComponentKind.lightSwarm,
  ComponentKind.glowThread,
  ComponentKind.sideCurrent,
  ComponentKind.crumblingLedge,
  ComponentKind.lowArch,
  ComponentKind.fixedLamp,
};

Aabb cavernBounds(LevelEntity e) => Aabb(
  left: e.x * 32.0,
  top: e.y * 32.0,
  right: (e.x + e.width) * 32.0,
  bottom: (e.y + e.height) * 32.0,
);

double hangingRockRoot(LevelEntity e) => e.y * 32.0 - 256;

/// Authored solid silhouette, independent of sprite pixels. Ceiling attachment
/// extends to the map top, so players cannot jump onto a floating block.
Iterable<Aabb> hangingRockSolids(LevelEntity e) sync* {
  const depths = [.18, .38, .56, .72, .86, .98, 1.0, .92, .81, .69, .48, .30];
  final b = cavernBounds(e), root = hangingRockRoot(e);
  final height = b.bottom - 20 - root;
  for (var i = 0; i < depths.length; i++) {
    yield Aabb(
      left: b.left + (b.right - b.left) * i / depths.length,
      right: b.left + (b.right - b.left) * (i + 1) / depths.length,
      top: 0,
      bottom: root + height * depths[i],
    );
  }
}

class GuidingSwarm {
  GuidingSwarm(this.entity);
  final LevelEntity entity;
  double offset = 0, remaining = 0;
  double get x => (entity.x + .5) * 32 + offset;
  double get y => (entity.y + .5) * 32;
  double get radius => entity.integer('radius').toDouble();
}

/// Additive V2 mechanics shared by mobile and the Dart desktop runtime.
/// Input clocks, light durations, collapse and water phases use fixed ticks.
class CavernMechanics {
  CavernMechanics(this.level)
    : entities = level.entities
          .where((e) => cavernKinds.contains(e.kind))
          .toList(growable: false) {
    for (final e in entities) {
      (_byKind[e.kind] ??= []).add(e);
    }
    _stations = level.entities
        .where(
          (e) => const {
            ComponentKind.foldingBridge,
            ComponentKind.compassBridge,
            ComponentKind.prismBridge,
          }.contains(e.kind),
        )
        .toList(growable: false);
    for (final e in entities.where((e) => e.kind == ComponentKind.lightSwarm)) {
      swarms.add(GuidingSwarm(e));
    }
  }
  final LevelDocumentV2 level;
  final List<LevelEntity> entities;
  final _byKind = <ComponentKind, List<LevelEntity>>{};
  late final List<LevelEntity> _stations;
  final List<GuidingSwarm> swarms = [];
  final Map<String, double> cracking = {};
  bool sliding = false;
  bool _slideArmed = false;
  int _slideDwell = 0;
  int slideDriveDirection = 0;
  String? slideOwnerId;
  int _slideVersion = 1, _slideCandidate = 0, _slideMinimumTick = 0;
  final _armedStations = <String>{};
  final _stationDwell = <String, int>{};
  final _prismOrigins = <String, int>{};
  double lampSeconds = 0, lampRadius = 160, currentForce = 0, _slideSpeed = 360;
  int facing = 1, _minimumTick = 0, _age = 0;
  final _soundPulse = SoundPulseTrigger();
  bool get enabled => entities.isNotEmpty;
  Iterable<LevelEntity> of(ComponentKind kind) =>
      _byKind[kind] ?? const <LevelEntity>[];

  /// Include the painted sign (centred 18 px before the zone, 70 px wide).
  /// Reading the sign, holding neutral and tilting must be one valid gesture,
  /// even before the player walks into the authored descent/arch rectangle.
  Iterable<LevelEntity> slideZonesAt(Aabb body) =>
      of(ComponentKind.slideZone).where((e) {
        final bounds = cavernBounds(e);
        return Aabb(
          left: bounds.left - (level.officialRegion ? 64 : 0),
          top: bounds.top,
          right: bounds.right,
          bottom: bounds.bottom,
        ).overlaps(body);
      });
  double currentStrength(LevelEntity e) {
    final period = e.integer('periodMs') / 1000;
    final phase = (_age / 120) % period / period;
    // Initial weak phase and smooth ramp provide a readable safe window.
    return phase < .45
        ? .12
        : phase < .6
        ? (phase - .45) / .15
        : phase < .85
        ? 1
        : (1 - phase) / .15;
  }

  double crackFraction(LevelEntity e) =>
      ((cracking[e.id] ?? 0) / (e.integer('warningMs') / 1000)).clamp(0, 1);
  bool collapsed(LevelEntity e) => crackFraction(e) >= 1;
  GameTuning movementTuning(GameTuning base) => sliding
      ? GameTuning(
          fixedStep: base.fixedStep,
          moveSpeed: _slideSpeed,
          groundAcceleration: 1200,
          groundDeceleration: 900,
          airAcceleration: base.airAcceleration,
          gravity: base.gravity,
          maxFallSpeed: base.maxFallSpeed,
          jumpVelocity: base.jumpVelocity,
          playerHalfHeight: 8,
          playerHalfWidth: base.playerHalfWidth,
        )
      : base;

  PlayerKinematicState prepare(
    PlayerKinematicState player,
    PlayerInputFrame input,
    WorldInputFrame world,
    int tick,
    GameTuning tuning,
    SolidCollisionWorld collision, {
    required bool transport,
    bool suppressSoundPulse = false,
  }) {
    _age++;
    final dt = tuning.fixedStep;
    final feet = player.y + (sliding ? 8 : tuning.playerHalfHeight);
    final body = player.hitbox(movementTuning(tuning));
    // Trusted campaign provenance selects the already-tested story gesture
    // before Workshop owner selection or versioned direction state can run.
    if (level.officialRegion) {
      player = _prepareOfficialSlide(
        player,
        world,
        tick,
        tuning,
        collision,
        body,
        feet,
        transport,
      );
      slideDriveDirection = sliding ? 1 : 0;
      if (input.horizontal.abs() > .05) facing = input.horizontal > 0 ? 1 : -1;
      if (sliding) facing = 1;
    } else {
      final slideAreas = of(ComponentKind.slideZone)
          .where(
            (e) =>
                cavernBounds(e).overlaps(body) &&
                (world.targets[ChannelSource.tiltX] == null ||
                    world.targets[ChannelSource.tiltX] == e.id),
          )
          .toList(growable: false);
      final owner = transport
          ? null
          : slideAreas.where((e) => e.id == slideOwnerId).firstOrNull ??
                slideAreas.firstOrNull;
      if (owner?.id != slideOwnerId) {
        if (_slideVersion == 2 || owner?.definitionVersion == 2) {
          _clearSlideGesture();
          // A slide-only barrier must never invalidate lamps or bridge input.
          _slideMinimumTick = tick;
        }
        slideOwnerId = owner?.id;
      }
      if (owner != null) _slideVersion = owner.definitionVersion;
      if (_slideVersion == 1) {
        player = _prepareLegacySlide(
          player,
          world,
          tick,
          tuning,
          collision,
          slideAreas,
          feet,
          transport,
        );
        slideDriveDirection = sliding ? 1 : 0;
        if (input.horizontal.abs() > .05) {
          facing = input.horizontal > 0 ? 1 : -1;
        }
        if (sliding) facing = 1;
      } else {
        player = _prepareDirectionalSlide(
          player,
          world,
          tick,
          tuning,
          collision,
          owner,
          feet,
          transport,
        );
        if (slideDriveDirection != 0) {
          facing = slideDriveDirection;
        } else if (!sliding && input.horizontal.abs() > .05) {
          facing = input.horizontal > 0 ? 1 : -1;
        }
      }
    }
    lampSeconds = math.max(0, lampSeconds - dt);
    final lampAreas = of(ComponentKind.headlamp)
        .where((e) => cavernBounds(e).overlaps(body));
    if (_soundPulse.take(world, tick, minimumTick: _minimumTick)) {
      final lamps = lampAreas.where(
        (lamp) =>
            world.usable(
              ChannelSource.audioPulse,
              tick,
              minimumTick: _minimumTick,
              entityId: lamp.id,
            ) !=
            null,
      );
      if (!suppressSoundPulse && lamps.isNotEmpty) {
        final lamp = lamps.first;
        lampSeconds = lamp.integer('durationMs') / 1000;
        lampRadius = lamp.integer('radius').toDouble();
      }
      for (final swarm in swarms) {
        if (suppressSoundPulse ||
            world.usable(
                  ChannelSource.audioPulse,
                  tick,
                  minimumTick: _minimumTick,
                  entityId: swarm.entity.id,
                ) ==
                null) {
          continue;
        }
        final activation = swarm.entity.activation;
        if (activation != null &&
            Aabb(
              left: activation.x * 32.0,
              top: activation.y * 32.0,
              right: (activation.x + activation.width) * 32.0,
              bottom: (activation.y + activation.height) * 32.0,
            ).overlaps(body)) {
          swarm.remaining = swarm.entity.integer('durationMs') / 1000;
        }
      }
    }
    for (final swarm in swarms) {
      swarm.remaining = math.max(0, swarm.remaining - dt);
      final target = swarm.remaining > 0
          ? swarm.entity.integer('travel').toDouble()
          : 0.0;
      swarm.offset += (target - swarm.offset).clamp(-100 * dt, 100 * dt);
    }
    for (final e in of(ComponentKind.crumblingLedge)) {
      final box = cavernBounds(e);
      final supported =
          player.grounded &&
          feet >= box.top - 1 &&
          feet <= box.top + 2 &&
          body.right > box.left &&
          body.left < box.right;
      if (supported || cracking.containsKey(e.id)) {
        cracking[e.id] = (cracking[e.id] ?? 0) + dt;
      }
    }
    // The rectangular body leads its centre on an uphill seam. Lift only the
    // final body-width onto the adjoining plateau before horizontal sweeping.
    for (final slope in of(ComponentKind.slope)) {
      final b = cavernBounds(slope);
      if (slope.flag('risesRight') &&
          player.grounded &&
          input.horizontal > 0 &&
          player.x >= b.right - tuning.playerHalfWidth - 4 &&
          player.x <= b.right &&
          (feet - slopeY(slope, player.x)).abs() < 8) {
        player = player.copyWith(
          y: b.top - (sliding ? 8 : tuning.playerHalfHeight),
        );
      }
    }
    currentForce = 0;
    for (final e in of(ComponentKind.sideCurrent)) {
      if (body.overlaps(cavernBounds(e))) {
        currentForce += e.integer('force') * currentStrength(e);
      }
    }
    return player;
  }

  // Preserve official 5-1's sign approach, fresh-neutral requirement and
  // blocked-standing drive. Workshop V1 compatibility stays separate below.
  PlayerKinematicState _prepareOfficialSlide(
    PlayerKinematicState player,
    WorldInputFrame world,
    int tick,
    GameTuning tuning,
    SolidCollisionWorld collision,
    Aabb body,
    double feet,
    bool transport,
  ) {
    final slideAreas = slideZonesAt(body).where(
      (e) =>
          world.usable(
            ChannelSource.tiltX,
            tick,
            minimumTick: _minimumTick,
            entityId: e.id,
          ) !=
          null,
    );
    final tilt =
        world
            .usable(ChannelSource.tiltX, tick, minimumTick: _minimumTick)
            ?.value ??
        0;
    if (slideAreas.isEmpty || transport) {
      _slideArmed = false;
      _slideDwell = 0;
    }
    if (slideAreas.isNotEmpty && !transport && tilt.abs() < 120) {
      _slideArmed = true;
    }
    _slideDwell = _slideArmed && tilt > 420 ? _slideDwell + 1 : 0;
    var wantsSlide =
        !transport &&
        slideAreas.isNotEmpty &&
        _slideArmed &&
        (sliding ? tilt > 220 : _slideDwell >= 15) &&
        (player.grounded || sliding);
    if (sliding && !wantsSlide) {
      final standing = Aabb(
        left: player.x - tuning.playerHalfWidth,
        right: player.x + tuning.playerHalfWidth,
        top: feet - tuning.playerHalfHeight * 2,
        bottom: feet - .1,
      );
      // Do not stand into a low ceiling when tilt becomes neutral.
      wantsSlide = collision.overlaps(standing);
    }
    if (wantsSlide && slideAreas.isNotEmpty) {
      _slideSpeed = slideAreas.first.integer('speed').toDouble();
    }
    if (wantsSlide != sliding) {
      sliding = wantsSlide;
      player = player.copyWith(
        y: feet - (sliding ? 8 : tuning.playerHalfHeight),
      );
    }
    return player;
  }

  PlayerKinematicState _prepareLegacySlide(
    PlayerKinematicState player,
    WorldInputFrame world,
    int tick,
    GameTuning tuning,
    SolidCollisionWorld collision,
    List<LevelEntity> slideAreas,
    double feet,
    bool transport,
  ) {
    final tilt =
        world
            .usable(ChannelSource.tiltX, tick, minimumTick: _minimumTick)
            ?.value ??
        0;
    if (slideAreas.isEmpty || transport) {
      _slideArmed = false;
      _slideDwell = 0;
    }
    if (slideAreas.isNotEmpty && tilt.abs() < 120) _slideArmed = true;
    _slideDwell = _slideArmed && tilt > 420 ? _slideDwell + 1 : 0;
    var wantsSlide =
        !transport &&
        slideAreas.isNotEmpty &&
        (sliding ? tilt > 220 : _slideDwell >= 15) &&
        (player.grounded || sliding);
    if (sliding && !wantsSlide) {
      final standing = Aabb(
        left: player.x - tuning.playerHalfWidth,
        right: player.x + tuning.playerHalfWidth,
        top: feet - tuning.playerHalfHeight * 2,
        bottom: feet - .1,
      );
      // Do not stand into a low ceiling when tilt becomes neutral.
      wantsSlide = collision.overlaps(standing);
    }
    if (wantsSlide && slideAreas.isNotEmpty) {
      _slideSpeed = slideAreas.first.integer('speed').toDouble();
    }
    if (wantsSlide != sliding) {
      sliding = wantsSlide;
      player = player.copyWith(
        y: feet - (sliding ? 8 : tuning.playerHalfHeight),
      );
    }
    return player;
  }

  void _clearSlideGesture() {
    slideDriveDirection = 0;
    _slideArmed = false;
    _slideCandidate = 0;
    _slideDwell = 0;
  }

  PlayerKinematicState _prepareDirectionalSlide(
    PlayerKinematicState player,
    WorldInputFrame world,
    int tick,
    GameTuning tuning,
    SolidCollisionWorld collision,
    LevelEntity? owner,
    double feet,
    bool transport,
  ) {
    final sample = owner == null || transport
        ? null
        : world.usable(
            ChannelSource.tiltX,
            tick,
            minimumTick: math.max(_minimumTick, _slideMinimumTick),
            entityId: owner.id,
          );
    if (sample == null || (!player.grounded && !sliding)) {
      _clearSlideGesture();
    } else {
      final tilt = sample.value;
      final sign = tilt.sign;
      final direction = owner!.choice('direction');
      final allowed =
          direction == 'both' || direction == (sign < 0 ? 'left' : 'right');
      if (tilt.abs() < 120) {
        _clearSlideGesture();
        _slideArmed = true;
      } else if (slideDriveDirection != 0) {
        if (tilt * slideDriveDirection <= 220) _clearSlideGesture();
      } else if (_slideArmed && allowed && tilt.abs() > 420) {
        if (_slideCandidate != 0 && _slideCandidate != sign) {
          _clearSlideGesture();
        } else {
          _slideCandidate = sign;
          _slideDwell++;
          if (_slideDwell >= 15) {
            slideDriveDirection = sign;
            _slideArmed = false;
            _slideCandidate = 0;
            _slideDwell = 0;
          }
        }
      } else {
        _slideCandidate = 0;
        _slideDwell = 0;
      }
    }
    var crouched = slideDriveDirection != 0;
    if (sliding && !crouched) {
      crouched = collision.overlaps(
        Aabb(
          left: player.x - tuning.playerHalfWidth,
          right: player.x + tuning.playerHalfWidth,
          top: feet - tuning.playerHalfHeight * 2,
          bottom: feet - .1,
        ),
      );
    }
    if (owner != null) _slideSpeed = owner.integer('speed').toDouble();
    if (crouched != sliding) {
      sliding = crouched;
      player = player.copyWith(
        y: feet - (sliding ? 8 : tuning.playerHalfHeight),
      );
    }
    return player;
  }

  PlayerInputFrame movementInput(PlayerInputFrame input) => sliding
      ? PlayerInputFrame(
          horizontal: level.officialRegion ? 1 : slideDriveDirection.toDouble(),
          jumpPressed: input.jumpPressed,
          jumpHeld: input.jumpHeld,
          jumpReleased: input.jumpReleased,
        )
      : input;

  double slopeY(LevelEntity e, double x) {
    final t = ((x - e.x * 32) / (e.width * 32)).clamp(0, 1);
    return (e.y + e.height * (e.flag('risesRight') ? 1 - t : t)) * 32;
  }

  PlayerKinematicState settleSlope(
    PlayerKinematicState previous,
    PlayerKinematicState next,
    GameTuning tuning,
  ) {
    final half = movementTuning(tuning).playerHalfHeight;
    // A rectangular foot rests on the highest surface under its full width.
    // Lowering its centre as soon as it enters a descent embeds its rear edge
    // in the preceding flat tile, which the horizontal sweep pushes backwards.
    final footEdge = tuning.playerHalfWidth;
    for (final e in of(ComponentKind.slope)) {
      final box = cavernBounds(e);
      if (next.x + footEdge < box.left || next.x - footEdge > box.right) {
        continue;
      }
      final edge = e.flag('risesRight') ? footEdge : -footEdge;
      final y = slopeY(e, next.x + edge);
      final oldY = slopeY(e, previous.x + edge);
      final onSlope = (previous.y + half - oldY).abs() < 6 && previous.grounded;
      if ((onSlope && next.velocityY >= 0) ||
          (previous.y + half <= oldY + 3 &&
              next.y + half >= y &&
              next.velocityY >= 0)) {
        return next.copyWith(y: y - half, velocityY: 0, grounded: true);
      }
    }
    return next;
  }

  bool hitsThread(
    PlayerKinematicState old,
    PlayerKinematicState next,
    GameTuning tuning,
  ) {
    final half = movementTuning(tuning).playerHalfHeight;
    for (final e in of(ComponentKind.glowThread)) {
      final x = (e.x + .5) * 32;
      final box = Aabb(
        left: x - 2 - tuning.playerHalfWidth,
        right: x + 2 + tuning.playerHalfWidth,
        top: e.y * 32 + e.integer('inset') - half,
        bottom: (e.y + e.height) * 32 - e.integer('clearance') + half,
      );
      // Slab segment intersection prevents tunnelling through two-pixel silk.
      var enter = 0.0, leave = 1.0;
      for (final axis in [
        (old.x, next.x - old.x, box.left, box.right),
        (old.y, next.y - old.y, box.top, box.bottom),
      ]) {
        if (axis.$2.abs() < 1e-9) {
          if (axis.$1 <= axis.$3 || axis.$1 >= axis.$4) {
            enter = 2;
            break;
          }
        } else {
          final a = (axis.$3 - axis.$1) / axis.$2;
          final b = (axis.$4 - axis.$1) / axis.$2;
          enter = math.max(enter, math.min(a, b));
          leave = math.min(leave, math.max(a, b));
        }
      }
      if (enter <= leave && enter <= 1 && leave >= 0) return true;
    }
    return false;
  }

  /// Read-only view of the same arming state that admits the player's gesture.
  /// Presentation must not guess readiness from proximity or elapsed wall time.
  bool stationReady(String id) =>
      _armedStations.contains(id) || _prismOrigins.containsKey(id);

  /// Preserve legacy bridge simulation, but require a deliberate gesture in
  /// this continuous-input stage. Ordinary levels do this via Start aiming.
  WorldInputFrame deliberateStations(
    WorldInputFrame frame,
    int tick,
    Aabb body,
  ) {
    final samples = {...frame.samples};
    for (final e in _stations) {
      final a = e.activation;
      if (a == null) continue;
      final inside = Aabb(
        left: a.x * 32.0,
        top: a.y * 32.0,
        right: (a.x + a.width) * 32.0,
        bottom: (a.y + a.height) * 32.0,
      ).overlaps(body);
      final source = e.kind == ComponentKind.prismBridge
          ? ChannelSource.relativeRotation
          : e.kind == ComponentKind.foldingBridge
          ? ChannelSource.tiltX
          : ChannelSource.heading;
      final value = frame
          .usable(source, tick, minimumTick: _minimumTick)
          ?.value;
      if (!inside) {
        _armedStations.remove(e.id);
        _stationDwell.remove(e.id);
        _prismOrigins.remove(e.id);
        continue;
      }
      if (e.kind == ComponentKind.prismBridge) {
        final sample = frame.usable(source, tick, minimumTick: _minimumTick);
        if (sample != null) {
          final origin = _prismOrigins.putIfAbsent(e.id, () => sample.value);
          samples[source] = WorldSample(
            value: (sample.value - origin + 1000) % 2000 - 1000,
            tick: sample.tick,
            sequence: sample.sequence,
            quality: sample.quality,
            confidence: sample.confidence,
            saturation: sample.saturation,
            readiness: sample.readiness,
            origin: sample.origin,
          );
        }
        continue;
      }
      if (!_armedStations.contains(e.id)) {
        final ready =
            value != null &&
            (source == ChannelSource.tiltX
                ? value.abs() < 120
                : CompassBridge.errorDegrees(value, e).abs() > 32);
        _stationDwell[e.id] = ready ? (_stationDwell[e.id] ?? 0) + 1 : 0;
        if (_stationDwell[e.id]! >= 18) _armedStations.add(e.id);
        samples.remove(source);
      }
    }
    return WorldInputFrame(
      samples,
      targets: {
        for (final e in frame.targets.entries)
          if (samples.containsKey(e.key)) e.key: e.value,
      },
    );
  }

  void discardInput(int tick) {
    _clearSlideGesture();
    slideOwnerId = null;
    _slideMinimumTick = tick + 1;
    _armedStations.clear();
    _stationDwell.clear();
    _prismOrigins.clear();
    _minimumTick = tick + 1;
    _soundPulse.reset();
  }

  void reset(int tick, {bool replenish = true}) {
    sliding = false;
    cracking.clear();
    _age = 0;
    currentForce = 0;
    lampSeconds = replenish && of(ComponentKind.headlamp).isNotEmpty
        ? of(ComponentKind.headlamp).first.integer('durationMs') / 1000
        : 0;
    for (final s in swarms) {
      s.offset = 0;
      s.remaining = 0;
    }
    discardInput(tick);
  }
}

class CavernCollision extends SolidCollisionWorld {
  CavernCollision(this.base, this.cavern)
    : _rocks = cavern
          .of(ComponentKind.lowArch)
          .expand(hangingRockSolids)
          .toList(growable: false);
  final SolidCollisionWorld base;
  final CavernMechanics cavern;
  final List<Aabb> _rocks;
  @override
  Iterable<Aabb> query(Aabb bounds) sync* {
    yield* base.query(bounds);
    for (final rock in _rocks) {
      if (bounds.overlaps(rock)) yield rock;
    }
  }

  @override
  Iterable<Aabb> queryLanding(Aabb bounds, double previousFeet) sync* {
    yield* base.queryLanding(bounds, previousFeet);
    for (final rock in _rocks) {
      if (bounds.overlaps(rock)) yield rock;
    }
    for (final e in cavern.of(ComponentKind.crumblingLedge)) {
      if (cavern.collapsed(e)) continue;
      final b = cavernBounds(e);
      final ledge = Aabb(
        left: b.left,
        top: b.top,
        right: b.right,
        bottom: b.top + 8,
      );
      if (previousFeet <= b.top + .5 && bounds.overlaps(ledge)) yield ledge;
    }
  }
}
