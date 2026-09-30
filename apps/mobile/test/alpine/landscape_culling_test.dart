import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_art.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape_cache.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import 'authored_route_test.dart' show loadStage;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'foreground mountains cover the left camera limit throughout ascent',
    () async {
      final stage = await loadStage();
      for (final index in [0, 1, 3, 4]) {
        final section = stage.sections[index];
        final assets = await GouacheAssets.load(
          root: 'assets/art/alpine',
          assetIds: AlpineArt.assetsFor(section.zone),
        );
        final cache = (await AlpineLandscapeCache.build(
          assets,
          section.document,
          section.zone,
        ))!;
        final raster = await cache.snapshot(scale: 2.5);
        try {
          final pixels = (await raster.toByteData())!.buffer.asUint8List();
          for (var y = 0; y < 2048; y += 8) {
            for (final x in [0, 4, 12]) {
              final px = (x * raster.width / cache.bounds.width).floor();
              final py = (y * raster.height / cache.bounds.height).floor();
              expect(
                pixels[(py * raster.width + px) * 4 + 3],
                255,
                reason: '${section.zone}: no exposed left edge at $x,$y',
              );
            }
          }
        } finally {
          raster.dispose();
          cache.dispose();
          assets.dispose();
        }
      }
    },
  );
  test('climbing holds sit on opaque continuous peaks with an open canyon', () async {
    final stage = await loadStage();
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine',
      assetIds: AlpineArt.assetsFor('cliff'),
    );
    addTearDown(assets.dispose);
    final cache = (await AlpineLandscapeCache.build(
      assets,
      stage.sections[4].document,
      'cliff',
    ))!;
    addTearDown(cache.dispose);
    final raster = await cache.snapshot(scale: 2.5);
    addTearDown(raster.dispose);
    final pixels = (await raster.toByteData())!.buffer.asUint8List();
    int alpha(double x, double y) {
      final px = (x * raster.width / cache.bounds.width).floor();
      final py = (y * raster.height / cache.bounds.height).floor();
      return pixels[(py * raster.width + px) * 4 + 3];
    }

    // The real hold footprints from each authored wall, plus the mountain
    // below it. Gaps are traversal gaps, never isolated floating stone pillars.
    for (final (x, top, bottom) in [
      (290.0, 1408, 2175),
      (446.0, 864, 2175),
      (290.0, 288, 2175),
    ]) {
      for (var y = top + 24.0; y < bottom; y += 24) {
        expect(alpha(x, y), 255, reason: 'Solid mountain at $x,$y');
      }
    }
    for (var y = 340.0; y < 1800; y += 40) {
      expect(
        alpha(376, y),
        0,
        reason: 'Visible canyon separating the two peaks at $y',
      );
      for (final x in [0.0, 16.0, 704.0, 1023.0]) {
        expect(
          alpha(x, y),
          255,
          reason: 'Cliff massifs fill both outside edges of every camera view',
        );
      }
    }
  });
  test('route views expose distant valleys while every deck keeps rock support', () async {
    final stage = await loadStage();
    for (final index in [0, 1, 3]) {
      final section = stage.sections[index], level = section.document;
      final assets = await GouacheAssets.load(
        root: 'assets/art/alpine',
        assetIds: AlpineArt.assetsFor(section.zone),
      );
      final cache = (await AlpineLandscapeCache.build(
        assets,
        level,
        section.zone,
      ))!;
      final raster = await cache.snapshot(scale: 1);
      try {
        final pixels = (await raster.toByteData())!.buffer.asUint8List();
        int alpha(int x, int y) => pixels[(y * raster.width + x) * 4 + 3];
        final openings = <double>[];
        for (var y = 0; y < level.height; y++) {
          for (var x = 0; x < level.width; x++) {
            if (level.terrain[y * level.width + x].name != 'oneWay') continue;
            final start = x;
            while (x + 1 < level.width &&
                level.terrain[y * level.width + x + 1].name == 'oneWay') {
              x++;
            }
            final end = x + 1;
            var supported = 0, contacts = 0;
            // Sample real deck/bracket contact, not the decorative silhouette
            // control points. Cantilevered outer tips may overhang the valley.
            for (var px = start * 32; px < end * 32; px += 4) {
              for (final py in [y * 32 + 4, y * 32 + 16]) {
                contacts++;
                if (alpha(px, py) == 255) supported++;
              }
            }
            expect(
              supported / contacts,
              greaterThanOrEqualTo(.4),
              reason: '${section.zone}: attached timber deck at $start,$y',
            );
            final vx = ((start + end) * 16 - 360).clamp(0, 304),
                vy = (y * 32 - 14 - 331 * .72).clamp(0, 1717).toInt();
            var open = 0, samples = 0;
            for (var py = vy; py < vy + 331; py += 4) {
              for (var px = vx; px < vx + 720; px += 4) {
                samples++;
                if (alpha(px, py) == 0) open++;
              }
            }
            openings.add(open / samples);
          }
        }
        expect(openings, isNotEmpty);
        expect(
          openings.every((fraction) => fraction > .03),
          true,
          reason: 'Every route view reveals some of the distant landscape',
        );
        expect(
          openings.any((fraction) => fraction > .3),
          true,
          reason: 'The natural valley opens substantially along the ascent',
        );
        for (final (left, top) in [(320, 1216), (448, 448)]) {
          var open = 0, samples = 0;
          for (var y = top; y < top + 72; y += 4) {
            for (var x = left; x < left + 192; x += 4) {
              samples++;
              if (alpha(x, y) == 0) open++;
            }
          }
          expect(
            open / samples,
            greaterThan(.25),
            reason: 'Both existing bridges cross a visible natural valley',
          );
        }
        for (final e in level.entities.where(
          (e) => e.kind.name == 'rockfall',
        )) {
          final x = ((e.x + e.width / 2) * 32).round();
          expect(
            alpha(x, e.y * 32 + 4),
            255,
            reason: 'The loose boulder remains attached to a mountain lip',
          );
        }
      } finally {
        raster.dispose();
        cache.dispose();
        assets.dispose();
      }
    }
  });
  test(
    'official mountain stays continuous through vertical camera movement',
    () async {
      final stage = await loadStage();
      for (final index in [0, 1, 3, 4]) {
        final section = stage.sections[index], level = section.document;
        final assets = await GouacheAssets.load(
          root: 'assets/art/alpine',
          assetIds: AlpineArt.assetsFor(section.zone),
        );
        addTearDown(assets.dispose);
        const top = 1600.0;
        Future<Uint8List> capture(double y) async {
          final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
          canvas.translate(0, -y);
          AlpineLandscape.paint(
            canvas,
            assets,
            level,
            ui.Rect.fromLTWH(0, y, 1024, 100),
            officialZone: section.zone,
          );
          final picture = recorder.endRecording(),
              image = await picture.toImage(1024, 100);
          final pixels = (await image.toByteData())!.buffer.asUint8List();
          image.dispose();
          picture.dispose();
          return pixels;
        }

        final before = await capture(top), after = await capture(top + 2);
        var painted = 0, different = 0;
        for (var y = 4; y < 94; y++) {
          for (var x = 0; x < 1024; x++) {
            final a = ((y + 2) * 1024 + x) * 4, b = (y * 1024 + x) * 4;
            if (after[b + 3] > 0) painted++;
            for (var channel = 0; channel < 4; channel++) {
              if ((before[a + channel] - after[b + channel]).abs() > 2) {
                different++;
              }
            }
          }
        }
        expect(
          painted,
          greaterThan(10000),
          reason: 'The mountain continues below its climbable face',
        );
        expect(
          different,
          lessThan(250),
          reason: 'A camera culling transition must not erase or replace the mountain',
        );
      }
    },
  );
  test(
    'a snow theme never opts a custom snapshot into official scenery',
    () async {
      final stage = await loadStage(),
          assets = await GouacheAssets.load(root: 'assets/art/alpine');
      addTearDown(assets.dispose);
      final recorder = ui.PictureRecorder(), canvas = ui.Canvas(recorder);
      AlpineLandscape.paint(
        canvas,
        assets,
        stage.sections[1].document,
        const ui.Rect.fromLTWH(0, 1400, 1024, 500),
      );
      final picture = recorder.endRecording(),
          image = await picture.toImage(1024, 500);
      final pixels = (await image.toByteData())!.buffer.asUint8List();
      expect(
        pixels.every((b) => b == 0),
        true,
        reason: 'Only an official run may paint the ascent mountain',
      );
      image.dispose();
      picture.dispose();
    },
  );
}
