import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_mooring.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('guide waits for the short gangway and boards before it retracts', () {
    expect(GouacheMooring.guideFoot(1440, .1), GouacheMooring.waiting);
    expect(GouacheMooring.gangwayExtension(.1), lessThan(1));
    var previousX = GouacheMooring.waiting.dx;
    for (var i = 12; i <= 82; i++) {
      final p = i / 100;
      final foot = GouacheMooring.guideFoot(1440, p);
      expect(GouacheMooring.gangwayExtension(p), 1);
      expect(foot.dx, lessThanOrEqualTo(previousX));
      expect(foot.dy, inInclusiveRange(754, 765));
      previousX = foot.dx;
    }
    expect(GouacheMooring.guideFoot(1440, 1), const ui.Offset(1472, 793));
    expect(GouacheMooring.guideFoot(1440, .95), const ui.Offset(1472, 793));
    expect(GouacheMooring.gangwayExtension(.95), lessThan(1));
    expect(GouacheMooring.gangwayExtension(1), closeTo(0, 1e-10));
    expect(
      (GouacheMooring.bankEnd - GouacheMooring.boatEnd(1440)).distance,
      lessThan(60),
    );
  });
  test(
    'cove remains behind the boat during approach, boarding and departure',
    () async {
      final assets = await GouacheAssets.load();
      addTearDown(assets.dispose);
      final stage = await fixture.load();
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      final sheet = ui.PictureRecorder(), canvas = ui.Canvas(sheet);
      for (var i = 0; i < 6; i++) {
        final run = SectionedRun(stage)..inspectSection(3);
        run.boatX = i == 0
            ? 1300
            : i == 5
            ? 1590
            : 1440;
        run.ferryPhase = i == 0
            ? FerryPhase.manual
            : i == 5
            ? FerryPhase.cruise
            : FerryPhase.boarding;
        run.boardingSeconds = [0.0, 0.0, .6, 1.6, 2.9, 3.0][i];
        canvas.save();
        canvas.translate(i % 2 * 600.0, i ~/ 2 * 300.0);
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
        ).paint(canvas, const ui.Size(600, 300));
        canvas.restore();
      }
      final picture = sheet.endRecording();
      final image = await picture.toImage(1200, 900);
      if (evidence != null) {
        await Directory(evidence).create(recursive: true);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File('$evidence/cove-boarding-sequence.png')
            .writeAsBytes(bytes.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    },
  );
}
