import '../levels/component_catalogue.dart';
import 'input/world_input_frame.dart';
import 'movement/player_input_frame.dart';

enum MovementInputMode { touch, keyboard, tapHold, replay }

/// Records input delivered during play, including its real adapter origin.
/// It contains no device identifiers, physical coordinates or raw media.
class RunInputUsage {
  RunInputUsage();
  factory RunInputUsage.fromModes(Iterable<String> modes) {
    final usage = RunInputUsage();
    final allowed = {
      for (final mode in MovementInputMode.values) 'movement:${mode.name}',
      for (final source in ChannelSource.values)
        for (final origin in WorldInputOrigin.values)
          '${source.name}:${origin.name}',
    };
    final values = modes.toList();
    if (values.length > allowed.length ||
        values.toSet().length != values.length ||
        values.any((value) => !allowed.contains(value))) {
      throw const FormatException('Invalid checkpoint input modes.');
    }
    for (final mode in MovementInputMode.values) {
      if (values.contains('movement:${mode.name}')) usage._movement.add(mode);
    }
    for (final source in ChannelSource.values) {
      for (final origin in WorldInputOrigin.values) {
        if (values.contains('${source.name}:${origin.name}')) {
          (usage._world[source] ??= {}).add(origin);
        }
      }
    }
    return usage;
  }
  List<String> get modes => <String>[
    for (final mode in _movement) 'movement:${mode.name}',
    for (final entry in _world.entries)
      for (final origin in entry.value) '${entry.key.name}:${origin.name}',
  ]..sort();

  final Set<MovementInputMode> _movement = {};
  final Map<ChannelSource, Set<WorldInputOrigin>> _world = {};
  void include(RunInputUsage other) {
    _movement.addAll(other._movement);
    for (final entry in other._world.entries) {
      (_world[entry.key] ??= {}).addAll(entry.value);
    }
  }

  void movement(MovementInputMode mode, PlayerInputFrame frame) {
    if (frame.horizontal != 0 ||
        frame.jumpPressed ||
        frame.jumpHeld ||
        frame.jumpReleased) {
      _movement.add(mode);
    }
  }

  void world(WorldInputFrame frame, int tick, {int minimumTick = 0}) {
    for (final source in frame.samples.keys) {
      final sample = frame.usable(source, tick, minimumTick: minimumTick);
      if (sample != null) (_world[source] ??= {}).add(sample.origin);
    }
  }

  RunCompletion completed({required int attempts, required int durationMs}) =>
      RunCompletion(
        attempts: attempts,
        durationMs: durationMs,
        movement: MovementInputMode.values.where(_movement.contains),
        world: {
          for (final source in ChannelSource.values.where(_world.containsKey))
            source: WorldInputOrigin.values.where(_world[source]!.contains),
        },
      );
}

class RunCompletion {
  RunCompletion({
    required this.attempts,
    required this.durationMs,
    required Iterable<MovementInputMode> movement,
    required Map<ChannelSource, Iterable<WorldInputOrigin>> world,
  }) : movement = List.unmodifiable(movement),
       world = Map.unmodifiable({
         for (final entry in world.entries)
           entry.key: List<WorldInputOrigin>.unmodifiable(entry.value),
       });
  final int attempts, durationMs;
  final List<MovementInputMode> movement;
  final Map<ChannelSource, List<WorldInputOrigin>> world;
}
