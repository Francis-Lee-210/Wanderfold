import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/chapter_mechanism_cues.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../glowworm/sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'raster cue alpha, ready signs and physical compass lock frames',
    () async {
      final assets = await GouacheAssets.load(
        root: 'assets/art/chapter-cues',
        maxDecodeWidth: 1024,
      );
      addTearDown(assets.dispose);
      for (final image in assets.images.values) {
        final rgba = (await image.toByteData())!;
        var transparent = 0;
        for (var at = 3; at < rgba.lengthInBytes; at += 4) {
          if (rgba.getUint8(at) <= 1) transparent++;
        }
        expect(
          transparent / (image.width * image.height),
          greaterThan(.35),
          reason: 'Gutters preserve alpha, never an opaque backdrop',
        );
      }
      Future<List<int>> render(void Function(Canvas) paint) async {
        final recorder = ui.PictureRecorder();
        // Each sample owns its recorder and engine image.
        final target = Canvas(recorder);
        paint(target);
        final picture = recorder.endRecording(),
            image = await picture.toImage(512, 256);
        final bytes = (await image.toByteData())!.buffer.asUint8List();
        final copy = bytes.toList();
        image.dispose();
        picture.dispose();
        return copy;
      }

      for (final material in ChapterCueMaterial.values) {
        Future<List<int>> sign(bool ready) => render(
          (c) => paintChapterStationSign(
            c,
            const Offset(100, 110),
            assets: assets,
            material: material,
            symbol: ChapterCueSymbol.tilt,
            ready: ready,
            nearby: true,
          ),
        );
        expect(
          await sign(false),
          isNot(await sign(true)),
          reason: material.name,
        );
      }
      final stage = await fixture.load();
      final bridge = stage.sections
          .expand((s) => s.document.entities)
          .firstWhere((e) => e.kind == ComponentKind.compassBridge);
      Future<List<int>> frame(double age, {bool reduced = false}) => render((
        c,
      ) {
        c.translate(24 - bridge.x * 32.0, 120 - bridge.y * 32.0);
        paintChapterMechanismCue(
          c,
          MechanismView(
            entity: bridge,
            x: bridge.x * 32.0,
            y: bridge.y * 32.0,
            active: true,
            enabled: true,
            progress: 1,
            blocked: false,
            seed: 0,
            materialized: true,
            locked: true,
            lockedAgeMs: age,
            // Compass has no folding progress: that must not suppress its lock.
          ),
          assets: assets,
          material: ChapterCueMaterial.limestone,
          nearby: false,
          reducedMotion: reduced,
        );
      });
      final raised = await frame(0), seated = await frame(460);
      expect(raised, isNot(seated));
      expect(await frame(0, reduced: true), seated);
      expect(await frame(900), seated, reason: 'Locked frame is retained.');
      final directory = Platform.environment['CHAPTER_CUE_CAPTURE_DIR'];
      if (directory != null) {
        await Directory(directory).create(recursive: true);
        final recorder = ui.PictureRecorder(), c = Canvas(recorder);
        c.drawColor(const Color(0xffd1cbc0), BlendMode.src);
        for (var i = 0; i < 4; i++) {
          final material = ChapterCueMaterial.values[i];
          for (var ready = 0; ready < 2; ready++) {
            paintChapterStationSign(
              c,
              Offset(75.0 + i * 150, 100.0 + ready * 110),
              assets: assets,
              material: material,
              symbol: ChapterCueSymbol.tilt,
              ready: ready == 1,
              nearby: true,
            );
          }
        }
        paintChapterSafetyRope(
          c,
          assets,
          const Offset(25, 235),
          const Offset(575, 300),
          taut: false,
        );
        final picture = recorder.endRecording(),
            image = await picture.toImage(600, 330);
        await File('$directory/painted-cues.png').writeAsBytes(
          (await image.toByteData(format: ui.ImageByteFormat.png))!.buffer
              .asUint8List(),
        );
        image.dispose();
        picture.dispose();
      }
    },
  );
}
