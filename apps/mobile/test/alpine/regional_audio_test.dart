import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_controller.dart';
import 'package:journalocracy_mobile/gameplay/audio/chapter_soundscapes.dart';
import 'package:journalocracy_mobile/gameplay/audio/background_music.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../gameplay/audio/game_audio_test.dart' show PlayerProbe;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show CaptureCueProbe;
import 'authored_route_test.dart' show loadStage;

class WeatherPlayer extends PlayerProbe {
  @override
  PlayerState get state => audible ? PlayerState.playing : PlayerState.stopped;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('Alpine plays named scores while listening and respects Music independently', () async {
    final stage = await loadStage(),
        device = FakeDevice(),
        player = WeatherPlayer();
    final defaultController = AlpineController(
      stage: stage,
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    expect(defaultController.capture.playbackWhenListening, true);
    defaultController.dispose(); // No native session or player was started.
    final c = AlpineController(
      stage: stage,
      capture: CavernCapture(
        device: device,
        ambienceFactory: () => player,
        feedbackFactory: CaptureCueProbe.new,
      ),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(() => c.close(save: false));
    await c.initialize();
    for (final zone in [
      'foothills',
      'snowline',
      'camp',
      'upper',
      'cliff',
      'summit',
    ]) {
      c.run.inspectSection(stage.sections.indexWhere((s) => s.zone == zone));
      await c.resume();
      expect(player.plays.last, chapterSoundscapes['5-2/$zone']);
      expect(player.audible, true);
      expect(
        player.volumes.last,
        backgroundMusicVolume(chapterSoundscapes['5-2/$zone']!, 70),
      );
      expect(
        c.capture.volume,
        closeTo(.175, 1e-9),
        reason: 'Checkpoint gain remains independent',
      );
      expect(c.capture.session.running, !c.run.section.scenic);
      expect(
        player.context!.iOS.category,
        c.microphone
            ? AVAudioSessionCategory.playAndRecord
            : AVAudioSessionCategory.ambient,
      );
      await c.pause(save: false);
      expect(player.audible, false);
    }
    c.preferences = const PlayerPreferences(music: false, soundEffects: true);
    c.run.inspectSection(1);
    await c.resume();
    expect(player.audible, false);
    expect(c.capture.session.running, true);
  });
}
