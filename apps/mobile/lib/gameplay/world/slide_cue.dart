import 'level_simulation.dart';

/// Derives a visual cue from the existing rightward slide. It never selects an
/// input target or modifies the slide gesture, collision, or saved state.
String? activeSlideCueId(LevelSimulation world) {
  final cavern = world.cavern;
  if (world.paused ||
      world.phase != LevelPhase.playing ||
      cavern == null ||
      !cavern.sliding) {
    return null;
  }
  return cavern
      .slideZonesAt(world.player.hitbox(world.playerTuning))
      .firstOrNull
      ?.id;
}
