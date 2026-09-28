import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';

import '../../presentation/paper_atlas.dart';

/// A production atlas keeps original generated pixels and named logical frames.
/// Collision never uses these source rectangles or their alpha bounds.
class GouacheAssets {
  GouacheAssets._(this.manifest, this.images);
  final Map<String, dynamic> manifest;
  final Map<String, ui.Image> images;
  final fallbackAtlas = PaperAtlas();
  static Future<GouacheAssets> load({
    AssetBundle? bundle,
    String root = 'assets/art/glowworm',
  }) async {
    final assets = bundle ?? rootBundle;
    final manifest = jsonDecode(
      await assets.loadString('$root/manifest.json'),
    ) as Map<String, dynamic>;
    final images = <String, ui.Image>{};
    try {
      for (final entry in (manifest['files'] as Map<String, dynamic>).entries) {
        final bytes = await assets.load('$root/${entry.value['file']}');
        final codec = await ui.instantiateImageCodec(
          bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
        );
        images[entry.key] = (await codec.getNextFrame()).image;
        codec.dispose();
      }
      return GouacheAssets._(manifest, images);
    } catch (_) {
      for (final image in images.values) {
        image.dispose();
      }
      rethrow;
    }
  }

  ui.Rect source(String name) {
    final r = manifest['sprites'][name]['rect'] as List;
    return ui.Rect.fromLTWH(
      (r[0] as num).toDouble(),
      (r[1] as num).toDouble(),
      (r[2] as num).toDouble(),
      (r[3] as num).toDouble(),
    );
  }

  void draw(
    ui.Canvas canvas,
    String name,
    ui.Rect target, {
    double opacity = 1,
    ui.BlendMode blendMode = ui.BlendMode.srcOver,
    ui.FilterQuality filterQuality = ui.FilterQuality.low,
  }) {
    final row = manifest['sprites'][name];
    if (row == null) return;
    canvas.drawImageRect(
      images[row['asset']]!,
      source(name),
      target,
      ui.Paint()
        ..filterQuality = filterQuality
        ..blendMode = blendMode
        ..color = ui.Color.fromRGBO(255, 255, 255, opacity),
    );
  }

  void dispose() {
    fallbackAtlas.dispose();
    for (final image in images.values) {
      image.dispose();
    }
  }
}
