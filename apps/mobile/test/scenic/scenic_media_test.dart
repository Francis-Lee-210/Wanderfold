import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import 'scenic_controller_test.dart' show emptyArt;
import '../support/game_audio.dart';

// Explicit synthetic device double. Native-origin values here validate adapter
// bookkeeping only; this test is not physical motion evidence.
class MotionProbe implements CavernCapture {
  @override
  bool audible = false;
  @override
  int motionSensitivity = 100;
  @override
  bool get author => false;
  @override
  String? error;
  int starts = 0, stops = 0, value = 1000;
  bool disposed = false, stale = false;
  Completer<void>? gate;
  @override
  Future<void> start({
    required bool microphone,
    required bool tilt,
    bool verticalTilt = false,
    bool caveAmbience = false,
    bool heading = false,
    bool rotation = false,
    bool preserveRecordingRoute = false,
    String? ambienceAssetOverride,
    String? checkpointSound,
  }) async {
    expect(microphone, false);
    expect(tilt, true);
    starts++;
    await gate?.future;
  }

  @override
  Future<void> stop() async {
    stops++;
  }

  @override
  Future<void> close() async {
    disposed = true;
  }

  @override
  WorldInputFrame frame(int tick) => WorldInputFrame({
    ChannelSource.tiltX: WorldSample(
      value: value,
      tick: stale ? 0 : tick,
      origin: WorldInputOrigin.synthetic,
    ),
  });
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class PerformanceProbe extends AudioProbe implements PerformanceGameAudio {
  final positions = <Duration>[];
  int performanceStops = 0;
  @override
  Future<void> playPerformance(
    String asset, {
    required Duration position,
  }) async {
    expect(asset, 'audio/scenic-duet.wav');
    positions.add(position);
  }

  @override
  Future<void> stopPerformance() async {
    performanceStops++;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late ScenicStage stage;
  setUpAll(() async {
    stage = await ScenicStage.load((p) => File(p).readAsString());
  });
  test('Milford owns tilt, ignores directional override, and stops capture on pause/exit', () async {
    final motion = MotionProbe();
    final c = ScenicController(
      stage: stage,
      audio: AudioProbe(),
      captureFactory: () => motion,
      loadArt: (_) => emptyArt(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(c.close);
    await c.inspect(6);
    await c.resume();
    expect(motion.starts, 0);
    c.run.world.placeAtSafeSupport(x: c.run.leftLanding, feet: 480);
    c.interact();
    for (var i = 0; i < 90; i++) {
      c.step(PlayerInputFrame.idle);
    }
    await Future<void>.delayed(Duration.zero);
    expect(motion.starts, 1);
    expect(c.rowing, true);
    final start = c.run.x;
    for (var i = 0; i < 240; i++) {
      c.step(const PlayerInputFrame(horizontal: -1));
    }
    expect(c.run.x, greaterThan(start + 100));
    expect(c.run.usage.modes, contains('tiltX:synthetic'));
    motion.value = -1000;
    final rightmost = c.run.x;
    for (var i = 0; i < 300; i++) {
      c.step(const PlayerInputFrame(horizontal: -1));
    }
    expect(c.run.x, greaterThanOrEqualTo(rightmost));
    expect(c.run.world.player.velocityX, 0);
    motion.value = 1000;
    motion.stale = true;
    for (var i = 0; i < 300; i++) {
      c.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(c.run.world.player.velocityX, 0);
    await c.pause();
    final x = c.run.x;
    c.step(const PlayerInputFrame(horizontal: 1));
    expect(c.run.x, x);
    expect(motion.stops, greaterThan(0));
    motion.stale = false;
    await c.resume();
    for (var i = 0; i < 1800 && !c.transitioning; i++) {
      c.step(PlayerInputFrame.idle);
    }
    expect(c.transitioning, true);
    await Future<void>.delayed(Duration.zero);
    expect(motion.stops, greaterThanOrEqualTo(2));
    for (var i = 0; i < 600; i++) {
      c.step(PlayerInputFrame.idle);
    }
    expect(c.run.section.zone, 'tekapo');
    final after = c.run.x;
    for (var i = 0; i < 120; i++) {
      c.step(PlayerInputFrame.idle);
    }
    expect(c.run.x, after);
  });
  test(
    'pause invalidates a pending native start without automatic resume',
    () async {
      final motion = MotionProbe()..gate = Completer<void>();
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        captureFactory: () => motion,
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      await c.inspect(6);
      c.run.ride = ScenicRide.riding;
      final starting = c.resume();
      await Future<void>.delayed(Duration.zero);
      expect(c.motionStarting, true);
      await c.pause();
      motion.gate!.complete();
      await starting;
      expect(c.run.paused, true);
      expect(c.motionStarting, false);
      await c.close();
      expect(motion.disposed, true);
    },
  );
  test(
    'duet starts once, seeks after pause, and repeats without layered copies',
    () async {
      final audio = PerformanceProbe();
      final c = ScenicController(
        stage: stage,
        audio: audio,
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      await c.inspect(4);
      await c.resume();
      c.run.world.placeAtSafeSupport(x: c.run.momentX(0), feet: 480);
      c.interact();
      for (var i = 0; i < 240; i++) {
        c.step(PlayerInputFrame.idle);
        c.interact();
      }
      await Future<void>.delayed(Duration.zero);
      expect(audio.positions.length, 1);
      await c.pause();
      final time = c.run.momentSeconds;
      await c.resume();
      expect(audio.positions.length, 2);
      expect(audio.positions.last.inMilliseconds, closeTo(time * 1000, 1));
      for (var i = 0; i < 800; i++) {
        c.step(PlayerInputFrame.idle);
      }
      await Future<void>.delayed(Duration.zero);
      expect(audio.performanceStops, 1);
      expect(c.run.cinematic, false);
      c.interact();
      c.step(PlayerInputFrame.idle);
      await Future<void>.delayed(Duration.zero);
      expect(audio.positions.length, 3);
      expect(audio.positions.last.inMilliseconds, lessThan(20));
    },
  );
}
