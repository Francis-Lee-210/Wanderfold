import '../../levels/component_catalogue.dart';
import 'world_input_frame.dart';

/// Explicit, held virtual controls. Unlike hardware samples, these represent
/// current UI state, so sampling them at each simulation tick is intentional.
class EquivalentWorldInput {
  EquivalentWorldInput(Iterable<ChannelSource> sources)
    : sources = Set.unmodifiable(sources);

  final Set<ChannelSource> sources;
  final _values = <ChannelSource, int>{};
  final _enabled = <ChannelSource>{};
  final _pulses = <ChannelSource, int>{};
  final _sequences = <ChannelSource, int>{};

  bool enabled(ChannelSource source) => _enabled.contains(source);
  int value(ChannelSource source) => _values[source] ?? 0;
  int get enabledCount => _enabled.length;
  bool isPulse(ChannelSource source) =>
      ComponentCatalogue.standard.channels[source]!['signal'] == 'pulse';

  void setEnabled(ChannelSource source, bool enabled) {
    _requireSource(source);
    if (enabled) {
      _enabled.add(source);
    } else {
      _enabled.remove(source);
      _pulses.remove(source);
    }
  }

  void setValue(ChannelSource source, int value) {
    _requireSource(source);
    final definition = ComponentCatalogue.standard.channels[source]!;
    if (isPulse(source) ||
        value < (definition['min']! as int) ||
        value > (definition['max']! as int)) {
      throw ArgumentError('Invalid equivalent value for ${source.name}');
    }
    _values[source] = value;
  }

  void pulse(ChannelSource source) {
    _requireSource(source);
    if (!isPulse(source)) throw ArgumentError('Not a pulse channel');
    if (enabled(source)) _pulses[source] = (_pulses[source] ?? 0) + 1;
  }

  WorldInputFrame takeFrame(int tick) => WorldInputFrame({
    for (final source in _enabled) source: _sample(source, tick),
  });

  WorldSample _sample(ChannelSource source, int tick) {
    final pending = _pulses[source] ?? 0;
    if (pending > 0) {
      _pulses[source] = pending - 1;
      _sequences[source] = (_sequences[source] ?? 0) + 1;
    }
    return WorldSample(
      value: isPulse(source) ? (pending > 0 ? 1 : 0) : value(source),
      tick: tick,
      sequence: _sequences[source] ?? 0,
      origin: WorldInputOrigin.equivalent,
    );
  }

  void clear() {
    _enabled.clear();
    _values.clear();
    _pulses.clear();
    // Sequence numbers remain monotonic across pause, death and retry.
  }

  void _requireSource(ChannelSource source) {
    if (!sources.contains(source)) throw ArgumentError('Unused channel');
  }
}
