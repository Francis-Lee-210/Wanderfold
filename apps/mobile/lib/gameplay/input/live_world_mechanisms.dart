import 'dart:math' as math;

import '../../levels/component_catalogue.dart';
import '../glowworm/cavern_mechanics.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';

const liveWorldKinds = {
  ComponentKind.headlamp,
  ComponentKind.slideZone,
  ComponentKind.lightSwarm,
  ComponentKind.blizzard,
  ComponentKind.piton,
};

/// Physical world actions use their traversal context, independently of the
/// static grounded marked-shore rule retained by ordinary station puzzles.
List<MechanismView> eligibleWorldMechanisms(LevelSimulation simulation) {
  final mechanisms = simulation.mechanisms;
  if (mechanisms == null ||
      simulation.paused ||
      simulation.phase != LevelPhase.playing ||
      simulation.awaitingGoalLanding) {
    return const [];
  }
  final player = simulation.player;
  final body = player.hitbox(
    simulation.cavern?.movementTuning(simulation.tuning) ?? simulation.tuning,
  );
  bool eligible(MechanismView view) =>
      view.entity.binding != null &&
      switch (view.entity.kind) {
        ComponentKind.headlamp => cavernBounds(view.entity).overlaps(body),
        ComponentKind.slideZone =>
          (player.grounded || (simulation.cavern?.sliding ?? false)) &&
              cavernBounds(view.entity).overlaps(body),
        ComponentKind.lightSwarm =>
          view.activationBounds?.overlaps(body) ?? false,
        ComponentKind.blizzard =>
          simulation.alpine?.slopeUnder(player, simulation.playerTuning) !=
                  null &&
              cavernBounds(view.entity).overlaps(body),
        ComponentKind.piton =>
          (simulation.alpine?.climbing ?? false) &&
              simulation.alpine?.anchorId != view.entity.id &&
              math.pow((view.entity.x + .5) * 32 - player.x, 2) +
                      math.pow((view.entity.y + .5) * 32 - player.y, 2) <
                  56 * 56,
        _ => false,
      };
  int priority(ComponentKind kind) => switch (kind) {
    ComponentKind.piton => 0,
    ComponentKind.blizzard => 1,
    ComponentKind.slideZone => 2,
    ComponentKind.lightSwarm => 3,
    _ => 4,
  };
  final views = mechanisms.views.where(eligible).toList();
  views.sort((a, b) {
    final rank = priority(a.entity.kind).compareTo(priority(b.entity.kind));
    if (rank != 0) return rank;
    if (!mechanisms.level.officialRegion &&
        a.entity.kind == ComponentKind.slideZone &&
        b.entity.kind == ComponentKind.slideZone) {
      final owner = simulation.cavern?.slideOwnerId;
      if (a.entity.id == owner) return -1;
      if (b.entity.id == owner) return 1;
      // Overlap ownership follows authored order, not shifting centre distance.
      return simulation.cavern!.entities
          .indexOf(a.entity)
          .compareTo(simulation.cavern!.entities.indexOf(b.entity));
    }
    double distance(MechanismView view) =>
        math.pow((view.entity.x + .5) * 32 - player.x, 2).toDouble() +
        math.pow((view.entity.y + .5) * 32 - player.y, 2).toDouble();
    return distance(a).compareTo(distance(b));
  });
  return views;
}
