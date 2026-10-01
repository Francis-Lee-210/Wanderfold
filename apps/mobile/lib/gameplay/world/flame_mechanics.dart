import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../movement/solid_collision_world.dart';

enum FlamePhase { dormant, warning, active, cooling }

class FlameView {
  const FlameView(this.entity, this.phase, this.progress);
  final LevelEntity entity;
  final FlamePhase phase;
  final double progress;
  Aabb get bounds => Aabb(
    left: entity.x * 32.0 + 3,
    right: (entity.x + entity.width) * 32.0 - 3,
    top: entity.y * 32.0,
    bottom: (entity.y + entity.height) * 32.0,
  );
}

/// One deterministic hazard in both native and desktop LevelSimulation.
/// Retry/restore grants an explicit clear interval before authored phase offsets.
/// Warning and cooling never contain a damaging flame body.
class FlameMechanics {
  FlameMechanics(LevelDocumentV2 level)
    : entities = level.entities
          .where((e) => e.kind == ComponentKind.flameVent)
          .toList();
  final List<LevelEntity> entities;
  int ticks = 0;
  bool get enabled => entities.isNotEmpty;
  void step() => ticks++;
  final _transfers = <String, ({String redirected, int start, int end})>{};
  final _restarted = <String, int>{};
  final _burns = <String, ({int start, int hold})>{};

  /// Explicit official-route fire: warn once, burn for a bounded interval,
  /// then extinguish. Ordinary authored vent cycles are unchanged.
  void warnAndBurn(String id, {int holdTicks = 1200}) {
    if (!entities.any((e) => e.id == id) ||
        holdTicks < 120 ||
        holdTicks > 2400) {
      throw ArgumentError('Invalid protective fire.');
    }
    _burns.putIfAbsent(id, () => (start: ticks, hold: holdTicks));
  }

  bool isSealed(String id) => (_transfers[id]?.end ?? -1) > ticks;
  double sealProgress(String id) =>
      isSealed(id) ? ((ticks - _transfers[id]!.start) / 36).clamp(0.0, 1.0) : 0;

  /// Optional official-course linkage. Ordinary vents keep authored cycles.
  /// Redirected pressure always begins with a full warning; unsealing restarts
  /// at a clear phase rather than resuming in the middle of an active flame.
  void sealAndRedirect(
    String sealed,
    String redirected, {
    int holdTicks = 960,
  }) {
    if (sealed == redirected ||
        holdTicks < 360 ||
        !entities.any((e) => e.id == sealed) ||
        !entities.any((e) => e.id == redirected)) {
      throw ArgumentError('Pressure must connect two authored vents.');
    }
    if (isSealed(sealed)) return;
    _transfers[sealed] = (
      redirected: redirected,
      start: ticks,
      end: ticks + holdTicks,
    );
    _restarted[sealed] = ticks + holdTicks;
    _restarted[redirected] = ticks + holdTicks;
  }

  void reset() {
    ticks = 0;
    _transfers.clear();
    _restarted.clear();
    _burns.clear();
  }

  List<FlameView> get views => entities.map(view).toList(growable: false);
  FlameView view(LevelEntity entity) {
    if (_burns[entity.id] case final burn?) {
      final age = ticks - burn.start;
      final warning = entity.integer('warningMs') * 120 / 1000;
      if (age < warning) {
        return FlameView(entity, FlamePhase.warning, age / warning);
      }
      if (age < warning + burn.hold) {
        return FlameView(
          entity,
          FlamePhase.active,
          (age - warning) / burn.hold,
        );
      }
      if (age < warning + burn.hold + 60) {
        return FlameView(
          entity,
          FlamePhase.cooling,
          (age - warning - burn.hold) / 60,
        );
      }
      return FlameView(entity, FlamePhase.dormant, 0);
    }
    if (isSealed(entity.id)) return FlameView(entity, FlamePhase.dormant, 0);
    for (final link in _transfers.values) {
      if (link.redirected != entity.id || ticks >= link.end) continue;
      final ageMs = (ticks - link.start) * 1000;
      final warning = entity.integer('warningMs') * 120;
      final active = entity.integer('activeMs') * 120;
      final cooling = entity.integer('coolingMs') * 120;
      if (ageMs < warning) {
        return FlameView(entity, FlamePhase.warning, ageMs / warning);
      }
      if (ageMs < warning + active) {
        return FlameView(entity, FlamePhase.active, (ageMs - warning) / active);
      }
      if (ageMs < warning + active + cooling) {
        return FlameView(
          entity,
          FlamePhase.cooling,
          (ageMs - warning - active) / cooling,
        );
      }
      return FlameView(entity, FlamePhase.dormant, 0);
    }
    if (ticks < 180) return FlameView(entity, FlamePhase.dormant, ticks / 180);
    final p = entity.parameters;
    final durations = [
      'dormantMs',
      'warningMs',
      'activeMs',
      'coolingMs',
    ].map((key) => (p[key]! as int) * 120).toList();
    // Integer millisecond-ticks avoid boundary drift at 120 Hz.
    var phase =
        ((ticks - (_restarted[entity.id] ?? 180)) * 1000 +
            (_restarted.containsKey(entity.id)
                ? 0
                : (p['phaseMs']! as int) * 120)) %
        durations.reduce((a, b) => a + b);
    for (var i = 0; i < durations.length; i++) {
      if (phase < durations[i]) {
        return FlameView(entity, FlamePhase.values[i], phase / durations[i]);
      }
      phase -= durations[i];
    }
    throw StateError('Unreachable flame phase');
  }

  bool hits(Aabb player) => views.any(
    (v) => v.phase == FlamePhase.active && v.bounds.overlaps(player),
  );
}
