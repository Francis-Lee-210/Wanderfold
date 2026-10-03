import '../../levels/component_catalogue.dart';
import 'world_input_frame.dart';

/// One fresh short-sound onset per sequence, shared by headlamps and echo stones.
/// Capture owns calibration/detection; this consumes only its derived pulse.
class SoundPulseTrigger {
  int _lastSequence = -1;
  bool take(WorldInputFrame frame, int tick, {int minimumTick = 0}) {
    final pulse = frame.usable(
      ChannelSource.audioPulse,
      tick,
      minimumTick: minimumTick,
    );
    if (pulse == null || pulse.value != 1 || pulse.sequence <= _lastSequence) {
      return false;
    }
    _lastSequence = pulse.sequence;
    return true;
  }

  void reset() => _lastSequence = -1;
}
