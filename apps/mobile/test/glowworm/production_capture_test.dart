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
  _Water([this.focus]);
  final _AudioFocus? focus;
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
    if (ctx?.android.audioFocus != AndroidAudioFocus.none) {
      focus?.claim(this, () => state = PlayerState.paused);
    }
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

// Android sends permanent focus loss to the previous owner, including another
// player/recorder in this same process. Model that interaction across start,
// checkpoint, detour and respawn instead of assuming every play succeeds.
class _AudioFocus {
  Object? owner;
  void Function()? lost;
  void claim(Object next, void Function() onLost) {
    if (owner != next) lost?.call();
    owner = next;
    lost = onLost;
  }
}

class _RecordingDevice extends FakeDevice {
  _RecordingDevice(this.focus);
  final _AudioFocus focus;
  int interruptions = 0;
  @override
  Future<void> start(Set<SensorFamily> families, int id) async {
    await super.start(families, id);
    if (families.contains(SensorFamily.microphone)) {
      focus.claim(this, () {
        interruptions++;
        active = false;
      });
    }
  }
}

class _FocusCue extends CaptureCueProbe {
  _FocusCue(this.focus);
  final _AudioFocus focus;
  @override
  Future<void> resume() async {
    if (context!.android.audioFocus != AndroidAudioFocus.none) {
      focus.claim(this, () {});
    }
    await super.resume();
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

Future<void> _calibrate(WidgetTester tester, FakeDevice device) async {
  for (var i = 0; i < 65; i++) {
    device.time += 50000;
    device.emit(SensorReadingKind.audioFeatures, [.001, 0, 0, 0]);
    await tester.pump(const Duration(milliseconds: 50));
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (final arrival in ['cruise', 'skip', 'resume']) {
    test('ferry $arrival forwards shore jump and landing haptics', () async {
      final pulses = <Object?>[];
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'HapticFeedback.vibrate') pulses.add(call.arguments);
        return null;
      });
      addTearDown(
        () => messenger.setMockMethodCallHandler(SystemChannels.platform, null),
      );
      final stage = await fixture.load();
      final controller = GlowwormController(
        stage: stage,
        checkpoint: await fixture.rest(
          stage,
          3,
          scenic: arrival == 'resume' ? 3 : 2,
        ),
        capture: CavernCapture(device: FakeDevice())..audible = false,
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(controller.close);
      final run = controller.run;
      if (arrival == 'skip') {
        run.skipToDock();
      } else if (arrival == 'cruise') {
        run.setPaused(false);
        while (run.ferryPhase != FerryPhase.shore) {
          controller.step(PlayerInputFrame.idle);
        }
      }
      run.setPaused(false);
      expect(run.ferryPhase, FerryPhase.shore);
      // Walk from the boat onto the bank, then jump through the real controller.
      for (var i = 0; i < 35; i++) {
        controller.step(const PlayerInputFrame(horizontal: 1));
      }
      expect(run.completed, false);
      pulses.clear();
      controller.step(
        const PlayerInputFrame(jumpPressed: true, jumpHeld: true),
      );
      expect(pulses, ['HapticFeedbackType.selectionClick']);
      for (var i = 0; i < 160; i++) {
        controller.step(PlayerInputFrame.idle);
      }
      expect(pulses, [
        'HapticFeedbackType.selectionClick',
        'HapticFeedbackType.lightImpact',
      ]);
      expect(run.world.player.grounded, true);
      expect(controller.microphone, false);
      expect(controller.capture.session.running, false);
    });
  }
  testWidgets(
    'Android cave playback cannot interrupt music or microphone capture',
    (tester) async {
      final focus = _AudioFocus();
      final water = _Water(focus), device = _RecordingDevice(focus);
      final cue = _FocusCue(focus);
      final capture = CavernCapture(
        device: device,
        clockUs: () => device.time,
        ambienceFactory: () => water,
        feedbackFactory: () => cue,
      );
      addTearDown(() async {
        final closing = capture.close();
        await tester.pump();
        await closing;
      });
      Future<void> start(bool microphone) async {
        await capture.start(
          microphone: microphone,
          tilt: microphone,
          caveAmbience: true,
          checkpointSound: 'audio/chapter5-checkpoint-5-1-entrance.wav',
        );
        if (microphone) await _calibrate(tester, device);
      }

      await start(true);
      expect(water.state, PlayerState.playing);
      await capture.checkpointMusic();
      expect(device.active, isTrue);
      expect(water.state, PlayerState.playing);
      await start(false); // Optional meeting and return keep the same music.
      await start(true);
      expect(water.starts, 1);
      expect(water.state, PlayerState.playing);
      await capture.stop(); // Death/pause and Continue restart both safely.
      await start(true);
      await capture.checkpointMusic();
      expect(water.starts, 2);
      expect(water.state, PlayerState.playing);
      expect(device.active, isTrue);
      expect(device.interruptions, 0);
      expect(capture.error, isNull);
      expect(cue.context!.iOS.category, AVAudioSessionCategory.playAndRecord);
      expect(
        water.contexts.last.iOS.category,
        AVAudioSessionCategory.playAndRecord,
      );
    },
  );
  testWidgets(
    'checkpoint melody is preloaded on the recording route and stop cancels queued replay',
    (tester) async {
      final device = FakeDevice(), water = _Water(), cue = CaptureCueProbe();
      final capture = CavernCapture(
        device: device,
        clockUs: () => device.time,
        ambienceFactory: () => water,
        feedbackFactory: () => cue,
      );
      addTearDown(() async {
        final closing = capture.close();
        await tester.pump();
        await closing;
      });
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
      expect(cue.resumes, 0);
      await _calibrate(tester, device);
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
    },
  );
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
      expect(water.volumes, [.25 * .25, .12]);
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
