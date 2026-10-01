import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';

import '../../presentation/paper_atlas.dart';

/// A production atlas keeps original generated pixels and named logical frames.
/// Collision never uses these source rectangles or their alpha bounds.
class GouacheAssets {
  GouacheAssets._(this.manifest, this.images, this._bundle, this._root);
  final Map<String, dynamic> manifest;
  final Map<String, ui.Image> images;
  final AssetBundle _bundle;
  final String _root;
  final fallbackAtlas = PaperAtlas();
  static Future<GouacheAssets> load({
    AssetBundle? bundle,
    String root = 'assets/art/glowworm',
    Set<String>? assetIds,
    int? maxDecodeWidth,
  }) async {
    final assets = bundle ?? rootBundle;
    final manifest = jsonDecode(
      await assets.loadString('$root/manifest.json'),
    ) as Map<String, dynamic>;
    final files = manifest['files'] as Map<String, dynamic>;
    if (assetIds != null && !files.keys.toSet().containsAll(assetIds)) {
      throw StateError(
        'Missing artwork masters: ${assetIds.difference(files.keys.toSet())}',
      );
    }
    final images = <String, ui.Image>{};
    try {
      for (final entry in files.entries) {
        if (assetIds != null && !assetIds.contains(entry.key)) continue;
        if (assetIds == null && entry.value['deferred'] == true) continue;
        final bytes = await assets.load('$root/${entry.value['file']}');
        final codec = await ui.instantiateImageCodec(
          bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
          targetWidth: maxDecodeWidth,
          allowUpscaling: false,
        );
        images[entry.key] = (await codec.getNextFrame()).image;
        codec.dispose();
      }
      return GouacheAssets._(manifest, images, assets, root);
    } catch (_) {
      for (final image in images.values) {
        image.dispose();
      }
      rethrow;
    }
  }

  /// Decodes one deferred image. The caller owns and disposes the result.
  Future<ui.Image> decodeImage(String id) async {
    final file = manifest['files'][id]['file'];
    final bytes = await _bundle.load('$_root/$file');
    final codec = await ui.instantiateImageCodec(
      bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
    );
    try {
      return (await codec.getNextFrame()).image;
    } finally {
      codec.dispose();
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
    ui.ColorFilter? colorFilter,
    ui.BlendMode blendMode = ui.BlendMode.srcOver,
    ui.FilterQuality filterQuality = ui.FilterQuality.low,
  }) {
    final row = manifest['sprites'][name];
    if (row == null) return;
    final image = images[row['asset']]!;
    final original = manifest['files'][row['asset']];
    final width =
        (original['width'] as num?)?.toDouble() ?? image.width.toDouble();
    final height =
        (original['height'] as num?)?.toDouble() ?? image.height.toDouble();
    final rect = source(name);
    canvas.drawImageRect(
      image,
      ui.Rect.fromLTWH(
        rect.left * image.width / width,
        rect.top * image.height / height,
        rect.width * image.width / width,
        rect.height * image.height / height,
      ),
      target,
      ui.Paint()
        ..filterQuality = filterQuality
        ..colorFilter = colorFilter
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
