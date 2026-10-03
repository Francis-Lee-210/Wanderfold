import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_scene.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../support/game_audio.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('traveller is absent from the first exterior frame, not just the final panorama', () async {
    final stage = await ScenicStage.load((p) => File(p).readAsString());
    final c = ScenicController(
      stage: stage,
      audio: AudioProbe(),
      loadArt: (section) => GouacheAssets.load(
        bundle: CampaignFileBundle(),
        root: 'assets/art/scenic',
        assetIds: section.artIds,
        maxDecodeWidth: 1024,
      ),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(c.close);
    await c.inspect(9);
    c.run.world.placeAtSafeSupport(x: c.run.momentX(0), feet: 480);
    final anchor = c.assets!.manifest['anchors']['hero-tower-0'] as Map;
    final originalHeight = anchor['height'];

    Future<List<int>> render({required bool enlargedTraveller}) async {
      anchor['height'] = (originalHeight as num) / (enlargedTraveller ? 2 : 1);
      final recorder = ui.PictureRecorder();
      ScenicScene(controller: c)
          .paint(ui.Canvas(recorder), const ui.Size(874, 402));
      final picture = recorder.endRecording();
      final image = await picture.toImage(874, 402);
      final bytes = (await image.toByteData(
        format: ui.ImageByteFormat.rawRgba,
      ))!.buffer.asUint8List();
      image.dispose();
      picture.dispose();
      anchor['height'] = originalHeight;
      return bytes;
    }

    final normal = await render(enlargedTraveller: false);
    expect(
      await render(enlargedTraveller: true),
      isNot(orderedEquals(normal)),
      reason: 'The walking composition must actually include the traveller',
    );
    c.run.setPaused(false);
    c.run.interact();
    expect(c.run.sequence, ScenicSequence.panorama);
    c.run.momentSeconds = .01;
    final firstPerson = await render(enlargedTraveller: false);
    expect(
      await render(enlargedTraveller: true),
      orderedEquals(firstPerson),
      reason:
          'Even the first exterior crossfade frame must contain no traveller',
    );
  });
}
