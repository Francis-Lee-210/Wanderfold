import '../../levels/component_catalogue.dart';
import '../input/world_input_frame.dart';

/// Ignores our bounded musical/haptic output and its queued pulse tail, while
/// preserving motion and restoring sustained voice immediately after the tail.
class FeedbackSoundGuard {
  int _remaining = 0, _mutedPulse = -1;
  void suppress(int ticks) {
    if (ticks > _remaining) _remaining = ticks;
  }

  void reset() {
    _remaining = 0;
    _mutedPulse = -1;
  }

  WorldInputFrame filter(WorldInputFrame frame) {
    final pulse = frame.samples[ChannelSource.audioPulse];
    final guarding = _remaining > 0;
    if (guarding) {
      _remaining--;
      if (pulse != null && pulse.sequence > _mutedPulse) {
        _mutedPulse = pulse.sequence;
      }
    } else if (pulse == null || pulse.sequence > _mutedPulse) {
      return frame;
    }
    return WorldInputFrame(
      {
        for (final e in frame.samples.entries)
          if (e.key != ChannelSource.audioPulse &&
              (!guarding || e.key != ChannelSource.audioLevel))
            e.key: e.value,
      },
      targets: {
        for (final e in frame.targets.entries)
          if (e.key != ChannelSource.audioPulse &&
              (!guarding || e.key != ChannelSource.audioLevel))
            e.key: e.value,
      },
    );
  }
}
