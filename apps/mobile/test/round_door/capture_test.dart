import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import '../support/echo_chime.dart' show EchoChimeProbe;
import 'route_test.dart' show loadStage, drive, zoneIndex;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('5-4 jump and landing are silent with effects enabled', () async {
    final audio = AudioProbe();
    final c = RoundDoorController(
      stage: await loadStage(),
      capture: CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        author: true,
        device: FakeDevice(),
      ),
      audio: audio,
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    )..preferences = const PlayerPreferences(music: false, soundEffects: true);
    addTearDown(() => c.close(save: false));
    await c.resume();
    expect(audio.active, true);
    for (var tick = 0; tick < 60 && !c.run.player.grounded; tick++) {
      c.step(PlayerInputFrame.idle);
    }
    expect(c.run.player.grounded, true);
    c.step(
      const PlayerInputFrame(horizontal: 0, jumpPressed: true, jumpHeld: true),
    );
    expect(c.run.player.grounded, false);
    for (var tick = 0; tick < 240 && !c.run.player.grounded; tick++) {
      c.step(PlayerInputFrame.idle);
    }
    expect(c.run.player.grounded, true);
    expect(audio.cues, isNot(contains(SoundCue.jump)));
    expect(audio.cues, isNot(contains(SoundCue.landing)));
  });

  test(
    'entering and leaving a sluice hint keeps the native session running',
    () async {
      final device = FakeDevice(), audio = AudioProbe();
      final c =
          RoundDoorController(
              stage: await loadStage(),
              capture: CavernCapture(
                feedbackFactory: CaptureCueProbe.new,
                device: device,
              ),
              audio: audio,
              saveCheckpoint: (_) async => true,
              onCompleted: (_) {},
            )
            ..preferences = const PlayerPreferences(
              music: false,
              soundEffects: false,
            );
      addTearDown(() => c.close(save: false));
      await c.resume();
      final starts = device.starts, stops = device.stops;
      expect(device.requested, isNot(contains(SensorFamily.microphone)));
      for (final x in [344.0, 112.0, 344.0]) {
        c.run.world.placeAtSafeSupport(x: x, feet: 480);
        c.step(PlayerInputFrame.idle);
        await Future<void>.delayed(Duration.zero);
        expect(c.busy, false);
        expect(device.starts, starts);
        expect(device.stops, stops);
      }
      await c.pause(save: false);
      expect(device.active, false);
    },
  );
  test(
    'native sound calibration then a short onset diverts the beast once',
    () async {
      final stage = await loadStage(),
          device = FakeDevice(),
          audio = AudioProbe();
      final capture = CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        device: device,
        clockUs: () => device.time,
        playbackWhenListening: false,
      );
      final c =
          RoundDoorController(
              stage: stage,
              capture: capture,
              audio: audio,
              saveCheckpoint: (_) async => true,
              onCompleted: (_) {},
            )
            ..preferences = const PlayerPreferences(
              music: false,
              soundEffects: false,
            );
      addTearDown(() => c.close(save: false));
      c.run.inspectSection(zoneIndex(stage, 'companions'));
      await c.resume();
      expect(device.requested, contains(SensorFamily.microphone));
      expect(audio.active, false);
      expect(c.preparingSound, true);
      c.step(PlayerInputFrame.idle);
      expect(c.run.ticks, 0);
      for (var i = 0; i < 42; i++) {
        device.time += 50000;
        device.emit(SensorReadingKind.audioFeatures, [.001, 0, 220, 1]);
      }
      expect(c.preparingSound, false);
      drive(c.run, stopWhen: (r) => r.rescue!.nearbyEcho(r.world) != null);
      expect(c.run.rescue!.usedEchoes, isEmpty);
      for (var i = 0; i < 4; i++) {
        device.time += 50000;
        device.emit(SensorReadingKind.audioFeatures, [.025, 0, 220, 1]);
        c.step(PlayerInputFrame.idle);
      }
      expect(c.run.rescue!.usedEchoes, hasLength(1));
      expect(c.run.pursuit.diverted, true);
      // A second native onset works even while the earlier diversion is active
      // and the animal has not reached the next opposite-bank source yet.
      c.run.world.placeAtSafeSupport(
        x: c.run.rescue!.course.echoes[1],
        feet: 480,
      );
      for (var i = 0; i < 30; i++) {
        device.time += 50000;
        device.emit(SensorReadingKind.audioFeatures, [.001, 0, 220, 1]);
        c.step(PlayerInputFrame.idle);
      }
      for (var i = 0; i < 4; i++) {
        device.time += 50000;
        device.emit(SensorReadingKind.audioFeatures, [.025, 0, 220, 1]);
        c.step(PlayerInputFrame.idle);
      }
      expect(c.run.rescue!.usedEchoes, {0, 1});
      expect(device.starts, 1);
      await c.pause(save: false);
      expect(device.active, false);
      expect(capture.frame(c.run.ticks + 1).samples, isEmpty);
    },
  );
  test(
    'denied microphone stays paused with an actionable access error',
    () async {
      final stage = await loadStage(),
          device = FakeDevice()..denied.add(SensorFamily.microphone);
      final c = RoundDoorController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          device: device,
          playbackWhenListening: false,
        ),
        audio: AudioProbe(),
        echoChime: EchoChimeProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      )..preferences = const PlayerPreferences(music: false);
      addTearDown(() => c.close(save: false));
      c.run.inspectSection(zoneIndex(stage, 'companions'));
      await c.resume();
      expect(c.run.paused, true);
      expect(c.error, contains('audioPulse'));
      expect(device.active, false);
    },
  );
}
