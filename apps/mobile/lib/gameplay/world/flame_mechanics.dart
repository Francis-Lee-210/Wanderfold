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
  void reset() => ticks = 0;
  List<FlameView> get views => entities.map(view).toList(growable: false);
  FlameView view(LevelEntity entity) {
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
        ((ticks - 180) * 1000 + (p['phaseMs']! as int) * 120) %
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
