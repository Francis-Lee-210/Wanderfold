import 'dart:async';
import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/foundation.dart';

import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';
import 'alpine_landscape.dart';

/// Bounded landscape rows for the current view and its neighbours. Baked
/// material compositions in all four climbing regions decode unique rows.
class AlpineLandscapeCache extends ChangeNotifier {
  AlpineLandscapeCache._(
    this._picture,
    this.bounds,
    this.budgetBytes,
    this._assets,
    this._rows,
  );
  final Picture _picture;
  final GouacheAssets _assets;
  final List<dynamic>? _rows;
  bool get streamsWholePainting => _rows != null;
  final Rect bounds;
  static const stripHeight = 128.0;
  static const byteLimit = 48 * 1048576;
  final int budgetBytes;
  final _strips = <int, (Image, Rect)>{};
  List<int> _wanted = [];
  double _density = 0;
  Future<void>? _pending;
  int _generation = 0;
  bool _disposed = false;
  final _failed = <int>{};
  bool get debugDisposed => _disposed;
  double get density => _density;
  int get rgbaBytes => _strips.values.fold(
    0,
    (sum, strip) => sum + strip.$1.width * strip.$1.height * 4,
  );
  int get stripCount => _strips.length;

  static Future<AlpineLandscapeCache?> build(
    GouacheAssets assets,
    LevelDocumentV2 level,
    String zone,
  ) async {
    if (AlpineLandscape.plateFor(zone) == null) return null;
    final bounds = Rect.fromLTWH(
      0,
      0,
      level.width * 32.0,
      level.height * 32.0 + 128,
    );
    final recorder = PictureRecorder(), canvas = Canvas(recorder);
    AlpineLandscape.paint(canvas, assets, level, bounds, officialZone: zone);
    final sourceBytes = assets.images.values.fold<int>(
      0,
      (sum, image) => sum + image.width * image.height * 4,
    );
    final budget = (140 * 1048576 - sourceBytes).clamp(0, byteLimit);
    final rows = assets.manifest['landscapes']?[zone]?['rows'] as List?;
    return AlpineLandscapeCache._(
      recorder.endRecording(),
      bounds,
      budget,
      assets,
      rows,
    );
  }

  Rect _core(int row) => Rect.fromLTRB(
    bounds.left,
    row * stripHeight,
    bounds.right,
    math.min(bounds.bottom, (row + 1) * stripHeight),
  );

  /// Prepares visible rows first, then one row above and below. The byte limit
  /// also covers an in-flight raster; superseded camera requests are discarded.
  Future<void> prepare(Rect view, double pixelsPerWorldUnit) {
    if (_disposed) return Future.value();
    final visible = bounds.intersect(view);
    if (visible.isEmpty) return Future.value();
    // Source rows have a fixed export density. Re-rasterizing them at every
    // device density would waste memory and soften the original brushwork.
    final density = streamsWholePainting
        ? 3.0
        : (math.max(1, pixelsPerWorldUnit) * 8).ceil() / 8;
    final first = (visible.top / stripHeight).floor();
    final last = ((visible.bottom - .001) / stripHeight).floor();
    final count = (bounds.height / stripHeight).ceil();
    _wanted = [
      for (var row = first; row <= last; row++) row,
      if (first > 0) first - 1,
      if (last + 1 < count) last + 1,
    ];
    if (_density != density) {
      _generation++;
      _density = density;
      _clear();
    }
    for (final key in _strips.keys.toList()) {
      if (!_wanted.contains(key)) _strips.remove(key)!.$1.dispose();
    }
    return _pending ??= _pump().whenComplete(() => _pending = null);
  }

  Future<void> _pump() async {
    while (!_disposed) {
      final missing = _wanted.where(
        (row) => !_strips.containsKey(row) && !_failed.contains(row),
      );
      if (missing.isEmpty) return;
      final row = missing.first, generation = _generation, density = _density;
      // One physical pixel of bleed lets adjacent strips sample the same
      // source pixels. Hard clipping is confined to the cache, not the rocks.
      final core = _core(row);
      final raster = Rect.fromLTRB(
        core.left,
        math.max(0, core.top - 1 / density),
        core.right,
        math.min(bounds.bottom, core.bottom + 1 / density),
      );
      final width = (raster.width * density).ceil();
      final height = (raster.height * density).ceil();
      while (rgbaBytes + width * height * 4 > budgetBytes) {
        final lowerPriority = _strips.keys
            .where((key) => _wanted.indexOf(key) > _wanted.indexOf(row))
            .toList();
        if (lowerPriority.isEmpty) return;
        _strips.remove(lowerPriority.last)!.$1.dispose();
      }
      Image image;
      try {
        if (_rows case final rows?) {
          image = await _assets.decodeImage(rows[row]['asset'] as String);
        } else {
          final recorder = PictureRecorder(), canvas = Canvas(recorder);
          canvas.scale(density);
          canvas.translate(-raster.left, -raster.top);
          canvas.drawPicture(_picture);
          final picture = recorder.endRecording();
          try {
            image = await picture.toImage(width, height);
          } finally {
            picture.dispose();
          }
        }
      } catch (_) {
        _failed.add(row);
        rethrow;
      }
      if (_disposed || generation != _generation || !_wanted.contains(row)) {
        image.dispose();
        continue;
      }
      _strips[row] = (image, raster);
      notifyListeners();
    }
  }

  void paint(Canvas c, Rect view, {double pixelsPerWorldUnit = 1}) {
    if (_disposed) return;
    unawaited(prepare(view, pixelsPerWorldUnit).catchError((Object _) {}));
    final visible = bounds.intersect(view);
    if (visible.isEmpty) return;
    final first = (visible.top / stripHeight).floor();
    final last = ((visible.bottom - .001) / stripHeight).floor();
    for (var row = first; row <= last; row++) {
      c.save();
      c.clipRect(_core(row).intersect(visible), doAntiAlias: false);
      final strip = _strips[row];
      if (strip == null) {
        c.drawPicture(_picture);
      } else {
        final (image, raster) = strip;
        c.drawImageRect(
          image,
          Rect.fromLTWH(
            0,
            0,
            raster.width * _density,
            raster.height * _density,
          ),
          raster,
          Paint()..filterQuality = FilterQuality.low,
        );
      }
      c.restore();
    }
  }

  /// Explicit diagnostic capture, never retained by the playable stage.
  Future<Image> snapshot({double scale = 1}) async {
    final recorder = PictureRecorder(), canvas = Canvas(recorder);
    canvas.scale(scale);
    final decoded = <Image>[];
    try {
      if (_rows case final rows?) {
        for (var row = 0; row < rows.length; row++) {
          final image = await _assets.decodeImage(rows[row]['asset'] as String);
          decoded.add(image);
          final rect = (rows[row]['rect'] as List).cast<num>();
          canvas.save();
          canvas.clipRect(_core(row), doAntiAlias: false);
          canvas.drawImageRect(
            image,
            Rect.fromLTWH(
              0,
              0,
              image.width.toDouble(),
              image.height.toDouble(),
            ),
            Rect.fromLTWH(
              rect[0].toDouble(),
              rect[1].toDouble(),
              rect[2].toDouble(),
              rect[3].toDouble(),
            ),
            Paint()..filterQuality = FilterQuality.low,
          );
          canvas.restore();
        }
      } else {
        canvas.drawPicture(_picture);
      }
      final picture = recorder.endRecording();
      try {
        return await picture.toImage(
          (bounds.width * scale).ceil(),
          (bounds.height * scale).ceil(),
        );
      } finally {
        picture.dispose();
      }
    } finally {
      for (final image in decoded) {
        image.dispose();
      }
    }
  }

  void _clear() {
    for (final strip in _strips.values) {
      strip.$1.dispose();
    }
    _strips.clear();
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _clear();
    final pending = _pending;
    if (pending == null) {
      _picture.dispose();
    } else {
      unawaited(pending.whenComplete(_picture.dispose));
    }
    super.dispose();
  }
}
