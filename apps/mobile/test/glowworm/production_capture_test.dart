import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import 'sectioned_run_test.dart' as fixture;

class _Water extends Fake implements AudioPlayer {
  @override
  PlayerState state = PlayerState.stopped;
  int starts = 0;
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

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'production NPC boarding and automatic takeover keep one water playback',
    () async {
      final stage = await fixture.load(), water = _Water();
      final c = GlowwormController(
        stage: stage,
        checkpoint: await fixture.rest(stage, 24),
        capture: CavernCapture(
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
