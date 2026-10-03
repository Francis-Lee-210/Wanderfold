import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/easter_eggs/cameo.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../support/game_audio.dart';
import 'scenic_media_test.dart' show MotionProbe;

class _AuthorMotion extends MotionProbe {
  @override
  bool get author => true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('normal eleven-scene controller journey reaches the cameo orchard exactly once', () async {
    final stage = await ScenicStage.load((p) => File(p).readAsString());
    var completions = 0, frames = 0;
    final visited = <String>{};
    final decode = <String, int>{}, bytes = <String, int>{};
    final directory = Platform.environment['SCENIC_STORY_FRAMES'];
    final c = ScenicController(
      stage: stage,
      audio: AudioProbe(),
      captureFactory: () => _AuthorMotion(),
      loadArt: (section) async {
        final watch = Stopwatch()..start();
        final result = await GouacheAssets.load(
          bundle: CampaignFileBundle(),
          root: 'assets/art/scenic',
          assetIds: section.artIds,
          maxDecodeWidth: 1024,
          extraRoot: section.zone == 'orchard' ? cameoArtRoot : null,
          extraAssetIds: cameoCharacterAssets,
        );
        decode[section.zone] = watch.elapsedMilliseconds;
        bytes[section.zone] = result.images.values.fold(
          0,
          (n, image) => n + image.width * image.height * 4,
        );
        return result;
      },
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {
        completions++;
      },
    );
    addTearDown(c.close);
    await c.initialize();
    await c.resume();
    if (directory != null) await Directory(directory).create(recursive: true);
    for (var tick = 0; tick < 36000 && !c.run.completed; tick++) {
      // A fixed-step simulation can outrun asynchronous image codecs in a
      // desktop test. Real frames wait behind the opaque loading curtain.
      if (c.cover == ScenicCover.holding && c.busy) {
        final deadline = Stopwatch()..start();
        while (c.busy && deadline.elapsed < const Duration(seconds: 20)) {
          await Future<void>.delayed(const Duration(milliseconds: 5));
        }
        expect(c.busy, false, reason: 'Next scene decode must finish');
      }
      final r = c.run;
      visited.add(r.section.zone);
      if (r.canInteract &&
          (r.canBoard ||
              r.canLand ||
              r.sequence == ScenicSequence.boardReady ||
              r.nearbyMoment != null &&
                  (r.momentBits & (1 << r.nearbyMoment!)) == 0)) {
        c.interact();
      }
      c.step(const PlayerInputFrame(horizontal: 1));
      if (tick % 15 == 0) {
        await Future<void>.delayed(Duration.zero);
        if (directory != null) {
          final recorder = ui.PictureRecorder();
          ScenicScene(controller: c)
              .paint(ui.Canvas(recorder), const ui.Size(874, 402));
          final picture = recorder.endRecording();
          final image = await picture.toImage(874, 402);
          final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
          await File('$directory/${(frames++).toString().padLeft(5, '0')}.png')
              .writeAsBytes(png.buffer.asUint8List());
          image.dispose();
          picture.dispose();
        }
      }
      expect(c.error, isNull);
      expect(r.world.player.velocityY, greaterThanOrEqualTo(0));
    }
    expect(
      c.run.completed,
      true,
      reason:
          '${c.run.section.zone} at ${c.run.x}, ${c.cover}, ${c.run.sequence}',
    );
    expect(visited, stage.sections.map((s) => s.zone).toSet());
    expect(c.run.cameos.allExited, true);
    expect(completions, 1);
    for (final value in bytes.values) {
      expect(value, lessThan(48 * 1048576));
    }
    if (directory != null) {
      await File('$directory/metrics.json').writeAsString(
        jsonEncode({
          'source': 'desktop Flutter test renderer; author rowing fallback, not physical motion evidence',
          'fps': 8,
          'frames': frames,
          'runSeconds': c.run.elapsedSeconds,
          'decodeMilliseconds': decode,
          'decodedBytesPerScene': bytes,
        }),
      );
    }
  }, timeout: const Timeout(Duration(minutes: 6)));
}
