import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../glowworm/sectioned_run_test.dart' show load;
import '../sensors/sensor_session_test.dart' show FakeDevice;

class _Capture extends CavernCapture {
  _Capture() : super(author: true, device: FakeDevice());
  final configurations = <(bool, bool)>[];
  final ambience = <String?>[];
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
  }) {
    configurations.add((microphone, tilt));
    ambience.add(ambienceAssetOverride);
    return super.start(
      microphone: microphone,
      tilt: tilt,
      verticalTilt: verticalTilt,
      caveAmbience: caveAmbience,
      heading: heading,
      rotation: rotation,
      preserveRecordingRoute: preserveRecordingRoute,
      ambienceAssetOverride: ambienceAssetOverride,
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('meeting entry releases sensor requirements; return reacquires the cavern configuration', () async {
    final capture = _Capture();
    final c = GlowwormController(
      stage: await load(),
      capture: capture,
      saveCheckpoint: (_) async => true,
      onCompleted: (_) => fail('Optional visit cannot complete'),
    )..preferences = const PlayerPreferences(music: false, soundEffects: false);
    addTearDown(c.close);
    c.run.inspectSection(1);
    await c.initialize();
    expect(c.assets, isNotNull);
    expect(c.assets!.images['cameo-bear']!.width, 1024);
    await c.resume();
    for (var i = 0; i < 120 && !c.run.inMeeting; i++) {
      c.step(const PlayerInputFrame(horizontal: -1));
      await Future<void>.delayed(Duration.zero);
    }
    for (var i = 0; i < 100 && c.reconfiguring; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 1));
    }
    expect(c.run.inMeeting, true);
    expect(capture.configurations, [(true, true), (false, false)]);
    expect(capture.ambience, [
      'audio/glowworm-cave-water.wav',
      'audio/glowworm-cave-water.wav',
    ]);
    expect(c.run.paused, false);
    await c.pause();
    final ticks = c.run.meeting!.ticks;
    c.step(const PlayerInputFrame(horizontal: 1));
    expect(c.run.meeting!.ticks, ticks);
    await c.resume();
    for (var i = 0; i < 200 && c.run.inMeeting; i++) {
      c.step(const PlayerInputFrame(horizontal: 1));
      await Future<void>.delayed(Duration.zero);
    }
    for (var i = 0; i < 100 && c.reconfiguring; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 1));
    }
    expect(c.run.inMeeting, false);
    expect(capture.configurations.last, (true, true));
    expect(capture.ambience.last, 'audio/glowworm-cave-water.wav');
    expect(c.error, isNull);
    expect(c.run.paused, false);
  });
}
