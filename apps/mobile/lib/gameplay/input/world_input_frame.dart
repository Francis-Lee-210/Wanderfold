import '../../levels/component_catalogue.dart';

enum WorldInputOrigin { native, equivalent, replay, synthetic }

enum InputReadiness { ready, unavailable, denied, calibrating, unreliable }

/// Derived values only: never raw media, physical coordinates or permission
/// prompts. Adapters map sensor time into the simulation's fixed-step clock.
class WorldSample {
  WorldSample({
    required this.value,
    required this.tick,
    this.sequence = 0,
    this.quality = 1000,
    this.confidence = 1000,
    this.saturation = 1000,
    this.readiness = InputReadiness.ready,
    required this.origin,
  }) {
    if (tick < 0 ||
        sequence < 0 ||
        quality < 0 ||
        quality > 1000 ||
        confidence < 0 ||
        confidence > 1000 ||
        saturation < 0 ||
        saturation > 1000) {
      throw ArgumentError(
        'Invalid sample clock or normalized quality metadata',
      );
    }
  }
  final int value;
  final int tick;
  final int sequence;
  final int quality;
  final int confidence;
  final int saturation;
  final InputReadiness readiness;
  final WorldInputOrigin origin;
}

class WorldInputFrame {
  WorldInputFrame(
    Map<ChannelSource, WorldSample> samples, {
    Map<ChannelSource, String> targets = const {},
    Set<String> excludedEntityIds = const {},
  }) : samples = Map.unmodifiable(samples),
       targets = Map.unmodifiable(targets),
       excludedEntityIds = Set.unmodifiable(excludedEntityIds) {
    if (targets.keys.any((source) => !samples.containsKey(source)) ||
        targets.values.any((id) => id.isEmpty)) {
      throw ArgumentError(
        'Input targets must name a sampled channel and entity',
      );
    }
    for (final entry in samples.entries) {
      final definition = ComponentCatalogue.standard.channels[entry.key]!;
      if (entry.value.value < (definition['min']! as int) ||
          entry.value.value > (definition['max']! as int)) {
        throw ArgumentError(
          'Sample outside ${entry.key.name} normalized range',
        );
      }
    }
  }
  static final empty = WorldInputFrame({});
  static const staleAfterTicks = 60;
  final Map<ChannelSource, WorldSample> samples;

  /// Explicit live control can own one mechanism instead of broadcasting to
  /// every mechanism with the same channel. Unscoped fixtures remain unchanged.
  final Map<ChannelSource, String> targets;

  /// A moving Marked shore may require a new user action without interrupting
  /// other mechanisms that legitimately share its channel.
  final Set<String> excludedEntityIds;
  WorldSample? usable(
    ChannelSource source,
    int tick, {
    int minimumTick = 0,
    String? entityId,
  }) {
    final sample = samples[source];
    if (sample == null ||
        (entityId != null && excludedEntityIds.contains(entityId)) ||
        (entityId != null &&
            targets[source] != null &&
            targets[source] != entityId) ||
        sample.readiness != InputReadiness.ready ||
        sample.quality == 0 ||
        sample.tick < minimumTick ||
        sample.tick > tick ||
        tick - sample.tick > staleAfterTicks) {
      return null;
    }
    return sample;
  }
}
