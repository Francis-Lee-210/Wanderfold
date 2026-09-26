import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/media_features.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';

import '../sensors/media_sensor_device_test.dart'
    show FixtureNative, FixtureRecorder;
import 'approved_campaign_routes.dart';

// Only the platform recorder and clock are fixtures. PCM extraction, noise
// calibration, onset detection, session buffering, gameplay targeting and the
// unchanged campaign map all use their production implementations.
class _MicrophoneRun {
  _MicrophoneRun(this.route, this.target) {
    final device = MediaSensorDevice(
      native: native,
      clockUs: () => native.time,
      recorderFactory: () => recorder,
    );
    input = GameplaySensorInput(
      device: () => device,
      clockUs: () => native.time,
    );
  }

  final ApprovedCampaignRoute route;
  final String target;
  final native = FixtureNative();
  final recorder = FixtureRecorder();
  late final GameplaySensorInput input;
  final _quiet = _pcmWindow(0.0004);
  final _loud = _pcmWindow(0.01);
  int _ticks = 0;
  int pulses = 0;

  Future<void> start() async {
    await input.start(target, route.source(target), requestAccess: false);
    expect(input.running, isTrue);
    expect(route.sim.nearbyStations, contains(target));
    quiet(2100);
    expect(input.signalState, SensorSignalState.ready);
    expect(pulses, 0);
    expect(route.sim.mechanisms!.view(target).active, isFalse);
  }

  void window({bool loud = false}) {
    // One 50 ms PCM window spans six ordinary 120 Hz gameplay steps.
    for (var tick = 0; tick < 6; tick++) {
      native.time = (++_ticks * route.sim.tuning.fixedStep * 1000000).round();
      if (tick == 5) recorder.audio.add(loud ? _loud : _quiet);
      final frame = input.takeFrame(
        route.sim.ticks + 1,
        target,
        WorldInputFrame.empty,
      );
      if (frame.samples[ChannelSource.audioPulse]?.value == 1) pulses++;
      route.sim.step(PlayerInputFrame.idle, worldInput: frame);
    }
  }

  void quiet(int milliseconds) {
    for (var elapsed = 0; elapsed < milliseconds; elapsed += 50) {
      window();
    }
  }

  void twoBeats(int intervalMs) {
    window(loud: true);
    quiet(intervalMs - 50);
    window(loud: true);
    window();
  }

  Future<void> close() async {
    await input.stop();
    await recorder.close();
  }
}

Uint8List _pcmWindow(double amplitude) {
  final bytes = ByteData(PcmFeatureExtractor.windowSamples * 2);
  for (var sample = 0; sample < PcmFeatureExtractor.windowSamples; sample++) {
    final value =
        amplitude *
        math.sin(2 * math.pi * 440 * sample / PcmFeatureExtractor.sampleRate);
    bytes.setInt16(sample * 2, (value * 32767).round(), Endian.little);
  }
  return bytes.buffer.asUint8List();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (final (level, target, linked) in [
    ('resonant-isles', 'island-rhythm', 'island-ferry'),
    ('homeward-light', 'home-rhythm', 'rhythm-door'),
  ]) {
    group('$level PCM microphone rhythm', () {
      late _MicrophoneRun run;
      setUp(() async {
        final route = ApprovedCampaignRoute(level);
        if (level == 'resonant-isles') {
          route.walkTo(272);
        } else {
          // Earlier non-audio mechanisms use the existing route fixture.
          // Every input delivered to this rhythm lock comes from PCM below.
          route.reachHomeRhythm();
        }
        route.stop();
        final entity = route.sim.mechanisms!.view(target).entity;
        expect(entity.integer('beats'), 2);
        expect(entity.integer('intervalMs'), 500);
        expect(entity.integer('toleranceMs'), 200);
        expect(route.source(target), ChannelSource.audioPulse);
        run = _MicrophoneRun(route, target);
        addTearDown(run.close);
        await run.start();
      });

      bool linkedOpen() {
        final view = run.route.sim.mechanisms!.view(linked);
        return level == 'resonant-isles' ? view.enabled : view.active;
      }

      for (final interval in [300, 500, 700]) {
        test(
          'two PCM beats $interval ms apart open the linked mechanism',
          () async {
            expect(linkedOpen(), isFalse);
            run.twoBeats(interval);
            expect(run.pulses, 2);
            expect(run.route.sim.mechanisms!.view(target).active, isTrue);
            expect(linkedOpen(), isTrue);
            await run.input.stop();
            for (var tick = 0; tick < 120; tick++) {
              run.route.sim.step(PlayerInputFrame.idle);
            }
            expect(
              linkedOpen(),
              isTrue,
              reason: 'The authored latch survives capture ending.',
            );
            expect(run.route.sim.deaths, 0);
          },
        );
      }

      for (final interval in [250, 750]) {
        test(
          'rejects $interval ms spacing and accepts a later correct rhythm',
          () {
            run.twoBeats(interval);
            expect(
              run.pulses,
              2,
              reason: 'Detection must leave timing rejection to the map.',
            );
            expect(run.route.sim.mechanisms!.view(target).active, isFalse);
            expect(linkedOpen(), isFalse);
            run.quiet(1000);
            run.twoBeats(500);
            expect(run.pulses, 4);
            expect(linkedOpen(), isTrue);
          },
        );
      }

      test('a sustained sound cannot supply both beats', () {
        for (var window = 0; window < 20; window++) {
          run.window(loud: true);
        }
        expect(run.pulses, 1);
        expect(linkedOpen(), isFalse);
        run.quiet(1000);
        run.twoBeats(500);
        expect(run.pulses, 3);
        expect(linkedOpen(), isTrue);
      });
    });
  }
}
