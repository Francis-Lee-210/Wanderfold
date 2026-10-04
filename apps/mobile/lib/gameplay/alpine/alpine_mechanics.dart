import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/cavern_mechanics.dart' show cavernBounds;
import '../input/world_input_frame.dart';
import '../movement/game_tuning.dart';
import '../movement/player_input_frame.dart';
import '../movement/player_kinematic_state.dart';
import '../movement/solid_collision_world.dart';

const alpineKinds = {
  ComponentKind.rockfall,
  ComponentKind.avalanche,
  ComponentKind.blizzard,
  ComponentKind.climbWall,
  ComponentKind.piton,
  ComponentKind.fallZone,
};

enum AlpineHazardPhase { dormant, warning, falling, clear }

class AlpineHazardView {
  const AlpineHazardView(this.entity, this.phase, this.front);
  final LevelEntity entity;
  final AlpineHazardPhase phase;
  final Aabb? front;
}

/// Fixed-step alpine rules. Theme selection never changes physical behaviour.
/// Climb intent is independent of ground movement and sound only sets anchors.
class AlpineMechanics {
  AlpineMechanics(this.level)
    : entities = level.entities
          .where((e) => alpineKinds.contains(e.kind))
          .toList(growable: false);
  final LevelDocumentV2 level;
  final List<LevelEntity> entities;
  bool get enabled => entities.isNotEmpty;
  final _hazardStarts = <String, int>{};
  final _confirmed = <String>{};
  Set<String> _saved = {};
  String? _savedAnchor;
  String? anchorId;
  LevelEntity? wall;
  LevelEntity? storm;
  int _minimumTick = 0, _lastPulse = -1;
  double _breath = 0;
  double? _fallTop;
  bool resisting = false, ropeTaut = false;
  double hammerSeconds = 0;
  double _wallJumpDirection = 0;
  String? _detachedWall;
  int _detachTicks = 0;
  List<AlpineHazardView> hazards = const [];
  bool get climbing => wall != null;
  Set<String> get confirmed => Set.unmodifiable(_confirmed);
  LevelEntity? get anchor {
    for (final e in entities) {
      if (e.id == anchorId) return e;
    }
    return null;
  }

  /// Contact with an authored slope, independent of its decorative theme.
  LevelEntity? slopeUnder(PlayerKinematicState player, GameTuning tuning) {
    if (!player.grounded || climbing || ropeTaut) return null;
    for (final e in level.entities) {
      if (e.kind != ComponentKind.slope) continue;
      final left = e.x * 32.0, right = (e.x + e.width) * 32.0;
      if (player.x + tuning.playerHalfWidth < left ||
          player.x - tuning.playerHalfWidth > right) {
        continue;
      }
      final edge = e.flag('risesRight')
          ? tuning.playerHalfWidth
          : -tuning.playerHalfWidth;
      final t = ((player.x + edge - left) / (right - left)).clamp(0.0, 1.0);
      final surface =
          (e.y + e.height * (e.flag('risesRight') ? 1 - t : t)) * 32;
      if ((player.y + tuning.playerHalfHeight - surface).abs() < 6) return e;
    }
    return null;
  }

  bool ownsSoundPulse(
    PlayerKinematicState player,
    double climbIntent,
    GameTuning tuning,
  ) {
    if (climbing || ropeTaut) return true;
    final body = player.hitbox(tuning);
    return entities.any(
      (e) =>
          (e.kind == ComponentKind.blizzard &&
                  slopeUnder(player, tuning) != null ||
              e.kind == ComponentKind.climbWall && climbIntent != 0) &&
          cavernBounds(e).overlaps(body),
    );
  }

  PlayerInputFrame groundInput(PlayerInputFrame input) {
    if (climbing) return PlayerInputFrame.idle;
    if (storm != null && !resisting) {
      return PlayerInputFrame(
        horizontal:
            (storm!.flag('blowsLeft') ? -1 : 1) *
            (storm!.integer('force') / 1200).clamp(.15, 1.0),
        jumpPressed: input.jumpPressed,
        jumpHeld: input.jumpHeld,
        jumpReleased: input.jumpReleased,
      );
    }
    return input;
  }

  void prepare(
    PlayerKinematicState player,
    PlayerInputFrame input,
    double climbIntent,
    WorldInputFrame world,
    int tick,
    GameTuning tuning,
  ) {
    final body = player.hitbox(tuning);
    _wallJumpDirection = 0;
    if (_detachTicks > 0) _detachTicks--;
    hammerSeconds = math.max(0, hammerSeconds - tuning.fixedStep);
    storm = null;
    for (final e in entities) {
      if (e.kind == ComponentKind.blizzard &&
          !input.jumpPressed &&
          slopeUnder(player, tuning) != null &&
          !entities.any(
            (candidate) =>
                candidate.kind == ComponentKind.climbWall &&
                climbIntent != 0 &&
                cavernBounds(candidate).overlaps(body),
          ) &&
          cavernBounds(e).overlaps(body)) {
        storm = e;
        final sound = world.usable(
          ChannelSource.audioLevel,
          tick,
          minimumTick: _minimumTick,
          entityId: e.id,
        );
        if (sound != null && sound.value >= e.integer('threshold')) {
          _breath = e.integer('graceMs') / 1000;
        }
        break;
      }
    }
    resisting = storm != null && _breath > 0;
    _breath = math.max(0, _breath - tuning.fixedStep);
    if (storm == null) _breath = 0;
    if (wall == null && climbIntent != 0 && !input.jumpPressed) {
      for (final e in entities) {
        if (e.kind == ComponentKind.climbWall &&
            (e.id != _detachedWall || _detachTicks == 0) &&
            cavernBounds(e).overlaps(body)) {
          wall = e;
          _fallTop = null;
          break;
        }
      }
    }
    if (input.jumpPressed && wall != null) {
      _detachedWall = wall!.id;
      _detachTicks = 48;
      _wallJumpDirection = input.horizontal.sign;
      wall = null;
    }
    if (wall != null) {
      final pulse = world.usable(
        ChannelSource.audioPulse,
        tick,
        minimumTick: _minimumTick,
      );
      if (pulse != null && pulse.value > 0 && pulse.sequence > _lastPulse) {
        _lastPulse = pulse.sequence;
        LevelEntity? nearest;
        double nearestDistance = 56;
        for (final e in entities) {
          if (e.kind != ComponentKind.piton ||
              e.id == anchorId ||
              world.usable(
                    ChannelSource.audioPulse,
                    tick,
                    minimumTick: _minimumTick,
                    entityId: e.id,
                  ) ==
                  null) {
            continue;
          }
          final dx = (e.x + .5) * 32 - player.x;
          final dy = (e.y + .5) * 32 - player.y;
          final distance = math.sqrt(dx * dx + dy * dy);
          if (distance < nearestDistance) {
            nearest = e;
            nearestDistance = distance;
          }
        }
        if (nearest != null) {
          _confirmed.add(nearest.id);
          anchorId = nearest.id;
          hammerSeconds = .45;
        }
      }
    }
    hazards = [
      for (final e in entities)
        if (e.kind == ComponentKind.rockfall ||
            e.kind == ComponentKind.avalanche)
          _hazard(e, body, tick, tuning),
    ];
  }

  AlpineHazardView _hazard(
    LevelEntity e,
    Aabb body,
    int tick,
    GameTuning tuning,
  ) {
    final bounds = cavernBounds(e);
    if (!_hazardStarts.containsKey(e.id) &&
        bounds.expanded(160).overlaps(body)) {
      _hazardStarts[e.id] = tick;
    }
    final start = _hazardStarts[e.id];
    if (start == null) {
      return AlpineHazardView(e, AlpineHazardPhase.dormant, null);
    }
    // A discrete packed snowball replaces the old powder front, retaining
    // the stable avalanche identifier and authored timing in saved V2 maps.
    final depth = e.kind == ComponentKind.rockfall ? 28.0 : 72.0;
    final flight = (bounds.bottom - bounds.top + depth) / e.integer('speed');
    final warning = e.integer('warningMs') / 1000;
    // Always leave a safe crossing interval, even with extreme editor values.
    final cycle = math.max(e.integer('periodMs') / 1000, warning + flight + 3);
    final age = ((tick - start) * tuning.fixedStep) % cycle;
    if (age < warning) {
      return AlpineHazardView(e, AlpineHazardPhase.warning, null);
    }
    if (age >= warning + flight) {
      return AlpineHazardView(e, AlpineHazardPhase.clear, null);
    }
    final y = bounds.top + (age - warning) * e.integer('speed');
    final center = (bounds.left + bounds.right) / 2;
    return AlpineHazardView(
      e,
      AlpineHazardPhase.falling,
      Aabb(
        left: center - depth / 2,
        right: center + depth / 2,
        top: y - depth,
        bottom: y,
      ),
    );
  }

  PlayerKinematicState settle(
    PlayerKinematicState before,
    PlayerKinematicState moved,
    double climbIntent,
    GameTuning tuning,
    SolidCollisionWorld collision, {
    GameTuning? stormBodyTuning,
  }) {
    ropeTaut = false;
    if (_wallJumpDirection != 0) {
      // A deliberate direction + Jump pushes off the wall. Ordinary ground
      // jumping still belongs to the shared movement controller.
      moved = before.copyWith(
        velocityX: _wallJumpDirection * tuning.moveSpeed,
        velocityY: tuning.jumpVelocity,
        grounded: false,
        coyoteTimeRemaining: 0,
        jumpBufferTimeRemaining: 0,
        stepCount: moved.stepCount,
      );
      _wallJumpDirection = 0;
    }
    if (wall != null) {
      final bounds = cavernBounds(wall!);
      final intent = climbIntent.clamp(-1.0, 1.0);
      final dy = intent * wall!.integer('speed') * tuning.fixedStep;
      final candidate = before.copyWith(
        x: before.x.clamp(
          bounds.left + tuning.playerHalfWidth + 1,
          bounds.right - tuning.playerHalfWidth - 1,
        ),
        y: before.y + dy,
        velocityX: 0,
        velocityY: dy / tuning.fixedStep,
        grounded: false,
        coyoteTimeRemaining: 0,
        jumpBufferTimeRemaining: 0,
        stepCount: moved.stepCount,
      );
      moved = collision.overlaps(candidate.hitbox(tuning))
          ? candidate.copyWith(y: before.y, velocityY: 0)
          : candidate;
      if (moved.y - tuning.playerHalfHeight <= bounds.top + 2 && intent < 0) {
        // Mantle only when the head reaches the top and adjacent footing exists.
        for (final x in [
          bounds.left - tuning.playerHalfWidth - 1,
          bounds.right + tuning.playerHalfWidth + 1,
        ]) {
          final top = moved.copyWith(
            x: x,
            y: bounds.top - tuning.playerHalfHeight,
            velocityY: 0,
            grounded: true,
          );
          final box = top.hitbox(tuning);
          if ((x - moved.x).abs() <= 100 &&
              !collision.overlaps(box) &&
              collision
                  .queryLanding(box.translated(0, 1), box.bottom)
                  .any(box.translated(0, 1).overlaps)) {
            wall = null;
            _fallTop = null;
            return top;
          }
        }
      }
      if (!bounds.expanded(16).overlaps(moved.hitbox(tuning))) wall = null;
    }
    final pin = anchor;
    if (pin != null && !moved.grounded) {
      final ax = (pin.x + .5) * 32, ay = (pin.y + .5) * 32;
      if (!climbing && climbIntent < 0 && before.y > ay + 24) {
        // Recover along the attached rope, so a missed cross-peak jump is
        // retryable even when the hanging body no longer touches the wall.
        final dx = ax - before.x, dy = ay - before.y;
        final distance = math.sqrt(dx * dx + dy * dy);
        final step = math.min(distance, 96 * tuning.fixedStep);
        final hauled = before.copyWith(
          x: before.x + dx / distance * step,
          y: before.y + dy / distance * step,
          velocityX: 0,
          velocityY: 0,
          grounded: false,
          stepCount: moved.stepCount,
        );
        if (!collision.overlaps(hauled.hitbox(tuning))) moved = hauled;
        ropeTaut = true;
        _fallTop = null;
      }
      final dx = moved.x - ax, dy = moved.y - ay;
      final distance = math.sqrt(dx * dx + dy * dy);
      // Rope can pay out while climbing above a pin. It arrests downward falls.
      final length = pin.integer('ropeLength').toDouble();
      if (!climbing && dy > 0 && distance > length) {
        final caught = moved.copyWith(
          x: ax + dx / distance * length,
          y: ay + dy / distance * length,
          velocityX: 0,
          velocityY: 0,
        );
        // Never pull the body through authored rock. Keep the previous safe body.
        final swept = Aabb(
          left: math.min(before.x, caught.x) - tuning.playerHalfWidth,
          top: math.min(before.y, caught.y) - tuning.playerHalfHeight,
          right: math.max(before.x, caught.x) + tuning.playerHalfWidth,
          bottom: math.max(before.y, caught.y) + tuning.playerHalfHeight,
        );
        moved = collision.overlaps(swept)
            ? before.copyWith(velocityX: 0, velocityY: 0)
            : caught;
        ropeTaut = true;
        _fallTop = null;
      }
    }
    // Slide posture changes storm contact, not Alpine wall-jump or rope tuning.
    final contactTuning = stormBodyTuning ?? tuning;
    if (storm != null &&
        (slopeUnder(moved, contactTuning) == null ||
            !cavernBounds(storm!).overlaps(moved.hitbox(contactTuning)))) {
      storm = null;
      resisting = false;
      _breath = 0;
    }
    return moved;
  }

  bool fatal(
    PlayerKinematicState before,
    PlayerKinematicState player,
    GameTuning tuning,
    SolidCollisionWorld collision,
  ) {
    final body = player.hitbox(tuning);
    for (final view in hazards) {
      if (view.front == null || !view.front!.overlaps(body)) continue;
      if (view.entity.kind == ComponentKind.avalanche) {
        final f = view.front!;
        final cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2;
        final dx = cx - cx.clamp(body.left, body.right);
        final dy = cy - cy.clamp(body.top, body.bottom);
        if (dx * dx + dy * dy >= 36 * 36) continue;
      }
      final bounds = cavernBounds(view.entity);
      final overhead = Aabb(
        left: body.left,
        right: body.right,
        top: bounds.top,
        bottom: body.top,
      );
      final roofs = collision.query(overhead).toList()
        ..sort((a, b) => a.left.compareTo(b.left));
      var coveredTo = body.left;
      for (final roof in roofs) {
        if (roof.left <= coveredTo && roof.right > coveredTo) {
          coveredTo = roof.right;
        }
      }
      final sheltered =
          overhead.bottom > overhead.top && coveredTo >= body.right;
      if (!sheltered) return true;
    }
    if (player.grounded && !climbing && anchor != null) {
      final dx = player.x - (anchor!.x + .5) * 32;
      final dy = player.y - (anchor!.y + .5) * 32;
      // Keep the last clip on its departure shelf for the cross-peak leap.
      // A safe landing elsewhere releases it instead of granting immunity.
      if (dx * dx + dy * dy > 96 * 96) anchorId = null;
    }
    if (climbing || ropeTaut || anchor != null) {
      _fallTop = null;
      return false;
    }
    if (before.grounded || _fallTop == null || player.y < _fallTop!) {
      _fallTop = player.y;
    }
    for (final e in entities) {
      if (e.kind == ComponentKind.fallZone &&
          cavernBounds(e).overlaps(body) &&
          player.y - _fallTop! > e.integer('distance')) {
        return true;
      }
    }
    if (player.grounded) {
      _fallTop = null;
      anchorId = null;
    }
    return false;
  }

  void captureCheckpoint() {
    _saved = {..._confirmed};
    _savedAnchor = anchorId;
  }

  Map<String, Object?> exportCheckpoint() => {
    'pins': _saved.toList()..sort(),
    'anchor': _savedAnchor,
  };
  void importCheckpoint(Map<String, Object?> data) {
    final pins = data['pins'];
    final anchor = data['anchor'];
    final available = {
      for (final e in entities)
        if (e.kind == ComponentKind.piton) e.id,
    };
    if (data.length != 2 ||
        pins is! List ||
        pins.toSet().length != pins.length ||
        pins.any((id) => !available.contains(id)) ||
        (anchor != null && !pins.contains(anchor))) {
      throw const FormatException('Invalid alpine checkpoint protection.');
    }
    _saved = pins.cast<String>().toSet();
    _savedAnchor = anchor as String?;
  }

  void discardInput(int tick) {
    _minimumTick = tick + 1;
    _lastPulse = -1;
    _wallJumpDirection = 0;
    _detachedWall = null;
    _detachTicks = 0;
    _breath = 0;
  }

  void reset(int tick, {bool restart = false}) {
    if (restart) {
      _saved.clear();
      _savedAnchor = null;
    }
    _confirmed
      ..clear()
      ..addAll(_saved);
    anchorId = _savedAnchor;
    wall = null;
    storm = null;
    hazards = const [];
    _hazardStarts.clear();
    _fallTop = null;
    ropeTaut = false;
    resisting = false;
    hammerSeconds = 0;
    discardInput(tick);
  }
}
