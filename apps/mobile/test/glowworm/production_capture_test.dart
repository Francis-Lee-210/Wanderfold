import '../support/game_audio.dart' show CaptureCueProbe;

import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import 'sectioned_run_test.dart' as fixture;

class _Water extends Fake implements AudioPlayer {
  @override
  PlayerState state = PlayerState.stopped;
  int starts = 0;
  final volumes = <double>[];
  @override
  Future<void> setVolume(double value) async {
    volumes.add(value);
  }

  final contexts = <AudioContext>[];
  bool fail = false;
  Completer<void>? gate;
  @override
  Future<void> setReleaseMode(ReleaseMode mode) async {}
  @override
  Future<void> play(
    Source source, {
    double? volume,
    double? balance,
    AudioContext? ctx,
    Duration? position,
    PlayerMode? mode,
  }) async {
    starts++;
    volumes.add(volume!);
    if (ctx != null) contexts.add(ctx);
    if (fail) {
      throw PlatformException(
        code: 'DarwinAudioError',
        message: 'Error configuring audio session: Code=561017449',
      );
    }
    await gate?.future;
    state = PlayerState.playing;
  }

  @override
  Future<void> stop() async {
    state = PlayerState.stopped;
  }

  @override
  Future<void> dispose() async {
    state = PlayerState.disposed;
  }
}

class _ReleasingDevice extends FakeDevice {
  Completer<void>? releasing;
  @override
  Future<void> stop() async {
    await releasing?.future;
    await super.stop();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('checkpoint melody is preloaded on the recording route and stop cancels queued replay', () async {
    final device = FakeDevice(), water = _Water(), cue = CaptureCueProbe();
    final capture = CavernCapture(
      device: device,
      ambienceFactory: () => water,
      feedbackFactory: () => cue,
    );
    addTearDown(capture.close);
    await capture.start(
      microphone: true,
      tilt: true,
      caveAmbience: true,
      checkpointSound: 'audio/chapter5-checkpoint-5-1-entrance.wav',
    );
    expect(cue.asset, 'audio/chapter5-checkpoint-5-1-entrance.wav');
    expect(cue.context!.iOS.category, AVAudioSessionCategory.playAndRecord);
    final before = device.requested.toList();
    await capture.checkpointMusic();
    expect(cue.resumes, 1);
    expect(device.active, isTrue);
    expect(device.requested, before);
    final playing = capture.checkpointMusic();
    final stopping = capture.stop();
    await Future.wait([playing, stopping]);
    expect(cue.resumes, 1);
    expect(cue.stops, greaterThan(0));
    capture.feedbackEnabled = false;
    await capture.checkpointMusic();
    expect(cue.resumes, 1);
  });
  test(
    'peaceful cave background follows Music independently from Sound effects',
    () async {
      final player = _Water();
      final c = GlowwormController(
        stage: await fixture.load(),
        capture: CavernCapture(
          device: FakeDevice(),
          ambienceFactory: () => player,
          feedbackFactory: CaptureCueProbe.new,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      c.run.inspectSection(1);
      await c.initialize();
      c.preferences = const PlayerPreferences(music: true, soundEffects: false);
      await c.resume();
      expect(player.state, PlayerState.playing);
      expect(c.capture.feedbackEnabled, false);
      expect(c.capture.ambienceAsset, 'audio/glowworm-cave-water.wav');
      await c.pause();
      c.preferences = const PlayerPreferences(music: false, soundEffects: true);
      await c.resume();
      expect(player.state, PlayerState.stopped);
      expect(c.capture.feedbackEnabled, true);
      expect(c.capture.session.running, true);
    },
  );
  test(
    'cave to river retains the water route and stops microphone capture',
    () async {
      final water = _Water(), device = FakeDevice();
      final capture = CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        device: device,
        ambienceFactory: () => water,
      );
      addTearDown(capture.close);
      await capture.start(microphone: true, tilt: true, caveAmbience: true);
      expect(device.requested, contains(SensorFamily.microphone));
      capture.backgroundVolume = .12;
      await capture.start(microphone: false, tilt: true, caveAmbience: true);
      expect(capture.error, isNull);
      expect(device.requested, isNot(contains(SensorFamily.microphone)));
      expect(water.starts, 1);
      expect(water.volumes, [.25, .12]);
      await capture.stop();
      await capture.start(microphone: false, tilt: false, caveAmbience: true);
      expect(water.starts, 2);
      expect(device.active, false);
      expect(
        water.contexts.map((c) => c.iOS.category),
        everyElement(AVAudioSessionCategory.playAndRecord),
      );
      expect(
        water.contexts.last.iOS.options,
        contains(AVAudioSessionOptions.defaultToSpeaker),
      );
    },
  );
  test(
    'river restore waits for pending native teardown before playback',
    () async {
      final device = _ReleasingDevice()..releasing = Completer<void>();
      final water = _Water();
      final capture = CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        device: device,
        ambienceFactory: () => water,
      );
      addTearDown(capture.close);
      final starting = capture.start(
        microphone: false,
        tilt: false,
        caveAmbience: true,
      );
      await Future<void>.delayed(Duration.zero);
      expect(water.starts, 0);
      device.releasing!.complete();
      await starting;
      expect(water.state, PlayerState.playing);
      expect(capture.error, isNull);
    },
  );
  test(
    'audio failure stays recoverable and keeps native detail out of the menu',
    () async {
      final water = _Water()..fail = true;
      final capture = CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        device: FakeDevice(),
        ambienceFactory: () => water,
      );
      addTearDown(capture.close);
      await capture.start(microphone: false, tilt: false, caveAmbience: true);
      expect(capture.error, contains('Continue'));
      expect(capture.error, isNot(contains('PlatformException')));
      expect(capture.audioDiagnostic, contains('561017449'));
      expect(water.state, PlayerState.stopped);
      water.fail = false;
      await capture.start(microphone: false, tilt: false, caveAmbience: true);
      expect(capture.error, isNull);
      expect(capture.audioDiagnostic, isNull);
      expect(water.state, PlayerState.playing);
    },
  );
  test(
    'production NPC boarding and automatic takeover keep one water playback',
    () async {
      final stage = await fixture.load(), water = _Water();
      final c = GlowwormController(
        stage: stage,
        checkpoint: await fixture.rest(stage, 3),
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
          ambienceFactory: () => water,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      await c.initialize();
      c.run.ferryPhase = FerryPhase.manual;
      c.run.boatX = 1439.9;
      await c.resume();
      c.step(
        PlayerInputFrame.idle,
        authorInput: fixture.signal(c.run.ticks + 1, tilt: 1000),
      );
      expect(c.run.ferryPhase, FerryPhase.boarding);
      for (var i = 0; i < 362; i++) {
        c.step(PlayerInputFrame.idle);
      }
      await Future<void>.delayed(Duration.zero);
      expect(c.run.ferryPhase, FerryPhase.cruise);
      expect(water.starts, 1);
      expect(water.state, PlayerState.playing);
      await c.pause();
      expect(water.state, PlayerState.stopped);
      expect(c.run.paused, true);
      await c.resume();
      expect(c.run.npcAboard, true);
      expect(c.run.ferryPhase, FerryPhase.cruise);
      expect(
        water.starts,
        2,
        reason: 'An explicit pause/resume may restart ambience',
      );
      await c.close();
    },
  );
  test(
    'pause while water startup is pending prevents a late unpause',
    () async {
      final water = _Water()..gate = Completer<void>();
      final c = GlowwormController(
        stage: await fixture.load(),
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
          ambienceFactory: () => water,
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      await c.initialize();
      final starting = c.resume();
      await Future<void>.delayed(Duration.zero);
      final stopping = c.pause();
      water.gate!.complete();
      await starting;
      await stopping;
      expect(c.run.paused, true);
      expect(c.busy, false);
      expect(water.state, PlayerState.stopped);
      await c.close();
    },
  );
}
