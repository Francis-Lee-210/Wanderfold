import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';

import '../../presentation/paper_atlas.dart';

/// A production atlas keeps original generated pixels and named logical frames.
/// Collision never uses these source rectangles or their alpha bounds.
class GouacheAssets {
  GouacheAssets._(this.manifest, this.images, this._bundle, this._paths);
  final Map<String, dynamic> manifest;
  final Map<String, ui.Image> images;
  final AssetBundle _bundle;
  final Map<String, String> _paths;
  final fallbackAtlas = PaperAtlas();
  static Future<GouacheAssets> load({
    AssetBundle? bundle,
    String root = 'assets/art/glowworm',
    Set<String>? assetIds,
    Set<String> spriteIds = const {},
    int? maxDecodeWidth,
    bool chapterCues = false,
    String? extraRoot,
    Set<String>? extraAssetIds,
    int? extraMaxDecodeWidth,
  }) async {
    final assets = bundle ?? rootBundle;
    final manifest = jsonDecode(
      await assets.loadString('$root/manifest.json'),
    ) as Map<String, dynamic>;
    final files = manifest['files'] as Map<String, dynamic>;
    final sprites = manifest['sprites'] as Map<String, dynamic>;
    if (!sprites.keys.toSet().containsAll(spriteIds)) {
      throw StateError(
        'Missing artwork sprites: ${spriteIds.difference(sprites.keys.toSet())}',
      );
    }
    final requestedAssets = {
      for (final id in spriteIds) sprites[id]['asset'] as String,
    };
    if (assetIds != null && !files.keys.toSet().containsAll(assetIds)) {
      throw StateError(
        'Missing artwork masters: ${assetIds.difference(files.keys.toSet())}',
      );
    }
    final paths = <String, String>{
      for (final entry in files.entries)
        entry.key: '$root/${entry.value['file']}',
    };
    final selected = <String>{
      for (final entry in files.entries)
        if (requestedAssets.contains(entry.key) ||
            (assetIds?.contains(entry.key) ?? entry.value['deferred'] != true))
          entry.key,
    };
    final decodeWidths = <String, int?>{};
    Future<void> merge(
      String extraRoot,
      Set<String>? extraAssetIds,
      int? width,
    ) async {
      final extra = jsonDecode(
        await assets.loadString('$extraRoot/manifest.json'),
      ) as Map<String, dynamic>;
      final extraFiles = extra['files'] as Map<String, dynamic>;
      for (final id in extraFiles.keys) {
        decodeWidths[id] = width;
      }
      if (extraAssetIds != null &&
          !extraFiles.keys.toSet().containsAll(extraAssetIds)) {
        throw StateError('Missing additional artwork masters.');
      }
      for (final key in ['files', 'sprites', 'anchors']) {
        final target =
            manifest.putIfAbsent(key, () => <String, dynamic>{}) as Map;
        final source = extra[key] as Map? ?? const <String, dynamic>{};
        if (source.keys.any(target.containsKey)) {
          throw StateError('Additional artwork names must be unique.');
        }
        target.addAll(source);
      }
      for (final entry in extraFiles.entries) {
        paths[entry.key] = '$extraRoot/${entry.value['file']}';
        if (extraAssetIds?.contains(entry.key) ??
            entry.value['deferred'] != true) {
          selected.add(entry.key);
        }
      }
    }

    if (extraRoot != null) {
      await merge(
        extraRoot,
        extraAssetIds,
        extraMaxDecodeWidth ?? maxDecodeWidth,
      );
    }
    if (chapterCues) {
      await merge('assets/art/chapter-cues', null, 1024);
    }
    final images = <String, ui.Image>{};
    try {
      for (final entry in files.entries) {
        if (!selected.contains(entry.key)) continue;
        final bytes = await assets.load(paths[entry.key]!);
        final codec = await ui.instantiateImageCodec(
          bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
          targetWidth: decodeWidths.containsKey(entry.key)
              ? decodeWidths[entry.key]
              : maxDecodeWidth,
          allowUpscaling: false,
        );
        images[entry.key] = (await codec.getNextFrame()).image;
        codec.dispose();
      }
      return GouacheAssets._(manifest, images, assets, paths);
    } catch (_) {
      for (final image in images.values) {
        image.dispose();
      }
      rethrow;
    }
  }

  /// Decodes one deferred image. The caller owns and disposes the result.
  Future<ui.Image> decodeImage(String id) async {
    final bytes = await _bundle.load(_paths[id]!);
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
