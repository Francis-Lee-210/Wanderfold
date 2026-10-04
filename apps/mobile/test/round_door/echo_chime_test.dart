import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/round_door/echo_chime.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../gameplay/audio/game_audio_test.dart' show PlayerProbe;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/echo_chime.dart' show EchoChimeProbe;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import 'route_test.dart' show loadStage, drive, zoneIndex;

class ChimePlayer extends PlayerProbe {
  final sources = <String>[];
  final enteredSeek = Completer<void>();
  Completer<void>? seekGate;
  int resumes = 0, contexts = 0;
  @override
  Future<void> setSource(Source source) async {
    sources.add((source as AssetSource).path);
  }

  @override
  Future<void> setAudioContext(AudioContext ctx) async {
    contexts++;
    await super.setAudioContext(ctx);
  }

  @override
  Future<void> seek(Duration position) async {
    if (!enteredSeek.isCompleted) enteredSeek.complete();
    await seekGate?.future;
  }

  @override
  Future<void> resume() async {
    resumes++;
    audible = true;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  group('optional echo cue output', () {
    test(
      'mute allocates no player; hints reuse a preloaded recording route',
      () async {
        final player = ChimePlayer();
        var creations = 0;
        final cue = NativeEchoChime(
          createPlayer: () {
            creations++;
            return player;
          },
        );
        addTearDown(cue.dispose);
        await cue.prepare(0);
        await cue.ring();
        expect(creations, 0);
        await cue.prepare(.35);
        await cue.ring();
        await cue.ring();
        expect(creations, 1);
        expect(
          player.context!.iOS.category,
          AVAudioSessionCategory.playAndRecord,
        );
        expect(player.contexts, 1);
        expect(player.context!.android.audioFocus, AndroidAudioFocus.none);
        expect(player.sources, ['audio/round-door-echo-song.wav']);
        expect(player.resumes, 2);
        expect(player.volumes, [.35]);
        await cue.prepare(0);
        await cue.ring();
        expect(player.audible, false);
        expect(player.resumes, 2);
      },
    );
    test(
      'pause cancels pending and queued hints without late playback',
      () async {
        final player = ChimePlayer()..seekGate = Completer<void>();
        final cue = NativeEchoChime(createPlayer: () => player);
        await cue.prepare(.4);
        final first = cue.ring();
        await player.enteredSeek.future;
        final queued = cue.ring(), stopping = cue.stop();
        player.seekGate!.complete();
        await Future.wait([first, queued, stopping]);
        expect(player.resumes, 0);
        expect(player.audible, false);
        await cue.dispose();
        expect(player.disposed, true);
      },
    );
    test('output failure cannot block stop or disposal', () async {
      final player = ChimePlayer()..failStop = true;
      final cue = NativeEchoChime(createPlayer: () => player);
      await cue.prepare(.4);
      await cue.stop();
      await cue.dispose();
      expect(player.disposed, true);
    });
  });
  for (final audible in [true, false]) {
    test(
      'echo hint ${audible ? 'guards its own pulse' : 'respects mute'} and leaves capture running',
      () async {
        final stage = await loadStage(),
            device = FakeDevice(),
            cue = EchoChimeProbe();
        final c =
            RoundDoorController(
                stage: stage,
                capture: CavernCapture(
                  feedbackFactory: CaptureCueProbe.new,
                  device: device,
                  clockUs: () => device.time,
                  playbackWhenListening: false,
                ),
                audio: AudioProbe(),
                echoChime: cue,
                saveCheckpoint: (_) async => true,
                onCompleted: (_) {},
              )
              ..preferences = PlayerPreferences(
                music: false,
                soundEffects: audible,
                volume: 60,
              );
        addTearDown(() => c.close(save: false));
        c.run.inspectSection(zoneIndex(stage, 'companions'));
        await c.resume();
        for (var i = 0; i < 42; i++) {
          device.time += 50000;
          device.emit(SensorReadingKind.audioFeatures, [.001, 0, 220, 1]);
        }
        expect(c.preparingSound, false);
        expect(device.starts, 1);
        drive(c.run, stopWhen: (r) => r.rescue!.nearbyEcho(r.world) != null);
        final starts = device.starts, stops = device.stops;
        void pulse(int sequence) => c.step(
          PlayerInputFrame.idle,
          authorInput: WorldInputFrame({
            ChannelSource.audioPulse: WorldSample(
              value: 1,
              tick: c.run.ticks + 1,
              sequence: sequence,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
        );
        c.step(PlayerInputFrame.idle);
        await Future<void>.delayed(Duration.zero);
        expect(cue.rings, 0); // Approaching is silent.
        pulse(100); // The player's accepted clap triggers exactly one answer.
        await Future<void>.delayed(Duration.zero);
        expect(cue.volumes.last, audible ? closeTo(.27, .001) : 0);
        expect(cue.rings, audible ? 1 : 0);
        expect(c.run.pursuit.diverted, true);
        for (var i = 0; i < 300; i++) {
          pulse(
            100,
          ); // Playback and delayed copies cannot consume another stone.
        }
        expect(c.run.rescue!.usedEchoes, {0});
        expect(c.run.deaths, 0);
        expect(device.starts, starts);
        expect(device.stops, stops);
        expect(cue.rings, audible ? 1 : 0);
        await c.pause(save: false);
        await c.resume();
        c.step(PlayerInputFrame.idle);
        expect(
          cue.rings,
          audible ? 1 : 0,
        ); // Consumed stone stays quiet after resume.
      },
    );
  }
}
