import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/equivalent_world_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

void main() {
  test(
    'controls require explicit enable and clear held values on interruption',
    () {
      final input = EquivalentWorldInput(ChannelSource.values);
      expect(input.takeFrame(1).samples, isEmpty);
      for (final source in input.sources.where(
        (source) => !input.isPulse(source),
      )) {
        final max =
            ComponentCatalogue.standard.channels[source]!['max']! as int;
        input.setValue(source, max);
        input.setEnabled(source, true);
      }
      final frame = input.takeFrame(200);
      expect(frame.samples.length, 12);
      for (final source in frame.samples.keys) {
        expect(frame.usable(source, 200)?.origin, WorldInputOrigin.equivalent);
        expect(frame.usable(source, 200)?.tick, 200);
      }
      input.clear();
      expect(input.takeFrame(201).samples, isEmpty);
      expect(input.value(ChannelSource.tiltX), 0);
    },
  );

  test('pulse is one event per fixed tick with fresh idle heartbeat and monotonic sequence', () {
    final input = EquivalentWorldInput([ChannelSource.audioPulse]);
    const source = ChannelSource.audioPulse;
    input.pulse(source);
    input.setEnabled(source, true);
    expect(input.takeFrame(1).samples[source]!.value, 0);
    input.pulse(source);
    input.pulse(source);
    expect(input.takeFrame(2).samples[source]!.sequence, 1);
    expect(input.takeFrame(3).samples[source]!.sequence, 2);
    final idle = input.takeFrame(4).samples[source]!;
    expect(idle.value, 0);
    expect(idle.sequence, 2);
    input.pulse(source);
    input.clear();
    input.setEnabled(source, true);
    expect(input.takeFrame(5).samples[source]!.value, 0);
    input.pulse(source);
    expect(input.takeFrame(6).samples[source]!.sequence, 3);
    input.pulse(source);
    input.setEnabled(source, false);
    input.setEnabled(source, true);
    expect(input.takeFrame(7).samples[source]!.value, 0);
  });

  test('channel membership and normalized value boundaries fail closed', () {
    final input = EquivalentWorldInput([
      ChannelSource.tiltX,
      ChannelSource.motionPulse,
    ]);
    expect(
      () => input.setEnabled(ChannelSource.pitch, true),
      throwsArgumentError,
    );
    expect(
      () => input.setValue(ChannelSource.tiltX, 1001),
      throwsArgumentError,
    );
    expect(
      () => input.setValue(ChannelSource.motionPulse, 1),
      throwsArgumentError,
    );
    expect(() => input.pulse(ChannelSource.tiltX), throwsArgumentError);
  });
}
