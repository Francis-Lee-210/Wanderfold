import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../gameplay/audio/game_audio_test.dart' show PlayerProbe;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show CaptureCueProbe;

class _Music extends PlayerProbe {
  @override
  PlayerState get state => audible ? PlayerState.playing : PlayerState.stopped;
}

class _Rig {
  _Rig({bool music = true}) {
    capture =
        CavernCapture(
            device: device,
            clockUs: () => device.time,
            ambienceFactory: () => player,
            feedbackFactory: () => cue,
          )
          ..audible = music
          ..backgroundVolume = .4;
  }
  final device = FakeDevice();
  final player = _Music();
  final cue = CaptureCueProbe();
  late final CavernCapture capture;
  var tick = 0;
  Future<void> start() => capture.start(
    microphone: true,
    tilt: false,
    checkpointSound: 'audio/chapter5-checkpoint-5-1-entrance.wav',
  );
  Future<void> sample(
    WidgetTester tester, {
    double? rms,
    double clipped = 0,
  }) async {
    device.time += 50000;
    device.emit(SensorReadingKind.audioFeatures, [
      rms ?? (player.volumes.isEmpty ? .001 : .12 * player.volumes.last / .4),
      clipped,
      0,
      0,
    ]);
    await tester.pump(const Duration(milliseconds: 50));
  }

  Future<void> frames(WidgetTester tester, int count, {double? rms}) async {
    for (var i = 0; i < count; i++) {
      await sample(tester, rms: rms);
    }
  }
}

void main() {
  for (final platform in [TargetPlatform.iOS, TargetPlatform.android]) {
    testWidgets(
      '${platform.name} music fades, recalibrates and cannot trigger during restoration',
      (tester) async {
        final r = _Rig();
        addTearDown(() async {
          final closing = r.capture.close();
          await tester.pump();
          await closing;
        });
        await r.start();
        expect(r.player.volumes, [.1]);
        await r.capture.checkpointMusic();
        await r.capture.checkpointMusic();
        expect(r.cue.resumes, 0);
        for (var i = 0; i < 65; i++) {
          await r.sample(tester);
          final frame = r.capture.frame(++r.tick);
          expect(frame.samples[ChannelSource.audioPulse]?.value ?? 0, 0);
          expect(
            frame.samples[ChannelSource.audioLevel]?.value ?? 0,
            lessThan(500),
          );
          if (i == 39) expect(r.capture.calibratingSound, true);
          if (i == 43) {
            expect(
              r.capture.soundPreparationHint,
              'Stay quiet while music returns.',
            );
          }
        }
        expect(r.capture.calibratingSound, false);
        expect(r.player.volumes.last, closeTo(.4, 1e-9));
        expect(r.capture.backgroundVolume, .4);
        expect(r.cue.resumes, 1);
        expect(r.player.plays, hasLength(1));
        expect(r.device.starts, 1);
        expect(r.device.active, true);
        expect(r.player.context!.android.audioFocus, AndroidAudioFocus.none);
        expect(
          r.player.context!.iOS.category,
          AVAudioSessionCategory.playAndRecord,
        );
        // Allow the existing checkpoint acoustic guard to expire, then clap.
        for (var i = 0; i < 250; i++) {
          r.capture.frame(++r.tick);
        }
        await r.frames(tester, 5);
        await r.sample(tester, rms: .7);
        await r.sample(tester, rms: .7);
        expect(
          r.capture.frame(++r.tick).samples[ChannelSource.audioPulse]?.value,
          1,
        );
      },
      variant: TargetPlatformVariant({platform}),
    );
  }
  testWidgets('pause during fade cancels restoration and a queued checkpoint', (
    tester,
  ) async {
    final r = _Rig();
    addTearDown(() async {
      final closing = r.capture.close();
      await tester.pump();
      await closing;
    });
    await r.start();
    await r.capture.checkpointMusic();
    await r.frames(tester, 43);
    final before = r.player.volumes.length;
    final stopping = r.capture.stop();
    await tester.pump(const Duration(seconds: 1));
    await stopping;
    expect(r.player.volumes.length, before);
    expect(r.player.audible, false);
    expect(r.cue.resumes, 0);
    await r.capture.start(
      microphone: false,
      tilt: false,
      ambienceAssetOverride: 'audio/chapter5-depths.wav',
    );
    expect(r.player.volumes.last, .4);
    expect(r.player.plays.last, 'audio/chapter5-depths.wav');
    await tester.pump(const Duration(seconds: 1));
    expect(r.player.volumes.last, .4);
  });
  testWidgets(
    'a real microphone gap starts fresh quiet calibration and ducks once more',
    (tester) async {
      final r = _Rig();
      addTearDown(() async {
        final closing = r.capture.close();
        await tester.pump();
        await closing;
      });
      await r.start();
      await r.frames(tester, 65);
      expect(r.capture.calibratingSound, false);
      r.device.time += 600000;
      await r.sample(tester);
      expect(r.capture.calibratingSound, true);
      expect(r.player.volumes.last, .1);
      await r.frames(tester, 65);
      expect(r.capture.calibratingSound, false);
      expect(r.player.volumes.last, .4);
      expect(r.device.starts, 1);
    },
  );
  testWidgets('muted music retains the existing two-second microphone path', (
    tester,
  ) async {
    final r = _Rig(music: false);
    addTearDown(() async {
      final closing = r.capture.close();
      await tester.pump();
      await closing;
    });
    await r.start();
    await r.frames(tester, 40, rms: .001);
    expect(r.capture.calibratingSound, true);
    await r.sample(tester, rms: .001);
    expect(r.capture.calibratingSound, false);
    expect(r.player.plays, isEmpty);
  });
}
