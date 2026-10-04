import 'dart:async';
import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import '../../presentation/paper_atlas.dart';

/// A production atlas keeps original generated pixels and named logical frames.
/// Collision never uses these source rectangles or their alpha bounds.
class GouacheAssets extends ChangeNotifier {
  GouacheAssets._(
    this.manifest,
    this.images,
    this._bundle,
    this._paths,
    this._decodeWidths,
  );
  final Map<String, dynamic> manifest;
  final Map<String, ui.Image> images;
  final AssetBundle _bundle;
  final Map<String, String> _paths;
  final Map<String, int?> _decodeWidths;
  final fallbackAtlas = PaperAtlas();
  final _missingImages = <String>{};
  final _recoveries = <Future<void>>[];
  bool _disposed = false;

  /// Historical omissions remain observable even after successful recovery.
  /// Production-atlas regression tests require this set to remain empty.
  Set<String> get missingImageIds => Set.unmodifiable(_missingImages);

  @visibleForTesting
  Future<void> get pendingRecovery => Future.wait(_recoveries);

  void _recover(String id, String sprite) {
    if (_disposed || !_missingImages.add(id)) return;
    FlutterError.reportError(
      FlutterErrorDetails(
        exception: StateError(
          'Artwork image "$id" was not loaded for "$sprite".',
        ),
        library: 'Wanderfold artwork',
        context: ErrorDescription(
          'while drawing a sprite; recovering its image',
        ),
        silent: true,
      ),
    );
    // Start one bounded repair per sheet, not one request per sprite/frame.
    final recovery = () async {
      try {
        final image = await _decodeImage(id, targetWidth: _decodeWidths[id]);
        if (_disposed) {
          image.dispose();
          return;
        }
        images[id] = image;
        notifyListeners();
      } catch (error, stack) {
        if (_disposed) return;
        FlutterError.reportError(
          FlutterErrorDetails(
            exception: error,
            stack: stack,
            library: 'Wanderfold artwork',
            context: ErrorDescription('while recovering artwork image "$id"'),
            silent: true,
          ),
        );
      }
    }();
    _recoveries.add(recovery);
    unawaited(recovery);
  }

  // A missing surface/actor stays visible at its authored bounds while the
  // original sheet loads. No collision or world state is changed by recovery.
  void _placeholder(ui.Canvas canvas, ui.Rect target, double opacity) {
    final fill = ui.Paint()..color = ui.Color.fromRGBO(221, 202, 161, opacity);
    final edge = ui.Paint()
      ..color = ui.Color.fromRGBO(57, 67, 70, opacity)
      ..style = ui.PaintingStyle.stroke
      ..strokeWidth = 1.5;
    canvas.drawRect(target, fill);
    canvas.drawRect(target, edge);
  }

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
      return GouacheAssets._(manifest, images, assets, paths, {
        for (final id in paths.keys)
          id: decodeWidths.containsKey(id) ? decodeWidths[id] : maxDecodeWidth,
      });
    } catch (_) {
      for (final image in images.values) {
        image.dispose();
      }
      rethrow;
    }
  }

  /// Decodes one deferred image. The caller owns and disposes the result.
  Future<ui.Image> decodeImage(String id) => _decodeImage(id);

  Future<ui.Image> _decodeImage(String id, {int? targetWidth}) async {
    final bytes = await _bundle.load(_paths[id]!);
    final codec = await ui.instantiateImageCodec(
      bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
      targetWidth: targetWidth,
      allowUpscaling: false,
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
    final id = row['asset'] as String;
    final image = images[id];
    if (_disposed || image == null) {
      _placeholder(canvas, target, opacity);
      _recover(id, name);
      return;
    }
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

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    fallbackAtlas.dispose();
    for (final image in images.values) {
      image.dispose();
    }
    super.dispose();
  }
}
