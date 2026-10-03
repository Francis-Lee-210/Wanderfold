import 'dart:async';
import 'dart:ui';

import 'package:flutter/foundation.dart';

import '../../levels/alpine_background.dart';
import '../../levels/level_document_v2.dart';
import '../glowworm/gouache_assets.dart';

/// Reuses individual source modules, including across repeated map rows.
/// Pixel reservations include the in-flight decoder and never exceed 24 MiB.
class AlpineModuleCache extends ChangeNotifier {
  AlpineModuleCache(
    this.assets,
    LevelDocumentV2 level, {
    Future<Image> Function(String)? decode,
  }) : placements = alpineModuleLayout(level.height),
       prefix = switch (level.themeId) {
         'alpine-snow' => 'snow',
         'alpine-storm' => 'storm',
         'alpine-cliff' => 'cliff',
         _ => 'rain',
       },
       _decode = decode ?? assets.decodeImage;

  static const byteLimit = 24 * 1048576;
  final GouacheAssets assets;
  final List<AlpineModulePlacement> placements;
  final String prefix;
  final Future<Image> Function(String) _decode;
  final _images = <String, Image>{};
  final _failed = <String>{};
  List<String> _wanted = [];
  Future<void>? _pending;
  bool _disposed = false;
  int _reserved = 0;
  int peakBytes = 0;
  int get rgbaBytes => _images.values.fold(
    0,
    (bytes, image) => bytes + image.width * image.height * 4,
  );
  int get allocatedBytes => rgbaBytes + _reserved;
  int get imageCount => _images.length;
  bool get debugDisposed => _disposed;

  String _sprite(AlpineModuleRole role) =>
      '$prefix-${switch (role) {
        AlpineModuleRole.middleA => 'middle-a',
        AlpineModuleRole.middleB => 'middle-b',
        _ => role.name,
      }}';
  String _asset(AlpineModuleRole role) =>
      assets.manifest['sprites'][_sprite(role)]['asset'] as String;
  Rect _target(AlpineModulePlacement module) =>
      Rect.fromLTWH(0, module.y * 32.0, 1024, module.height * 32.0);

  /// Decode visible roles first and one adjacent module on each side.
  Future<void> prepare(Rect view) {
    if (_disposed) return Future.value();
    final visible = <int>[
      for (var index = 0; index < placements.length; index++)
        if (_target(placements[index]).overlaps(view)) index,
    ];
    if (visible.isEmpty) {
      _wanted = [];
      return _pending ?? Future.value();
    }
    _wanted = {
      for (final index in visible) _asset(placements[index].role),
      if (visible.first > 0) _asset(placements[visible.first - 1].role),
      if (visible.last + 1 < placements.length)
        _asset(placements[visible.last + 1].role),
    }.toList();
    return _pending ??= _pump().whenComplete(() => _pending = null);
  }

  Future<void> _pump() async {
    while (!_disposed) {
      final missing = _wanted.where(
        (id) => !_images.containsKey(id) && !_failed.contains(id),
      );
      if (missing.isEmpty) return;
      final id = missing.first;
      final file = assets.manifest['files'][id] as Map;
      final estimate = (file['width'] as int) * (file['height'] as int) * 4;
      for (final previous in _images.keys.toList()) {
        if (rgbaBytes + estimate <= byteLimit) break;
        if (!_wanted.contains(previous)) _images.remove(previous)!.dispose();
      }
      if (estimate <= 0 || rgbaBytes + estimate > byteLimit) return;
      _reserved = estimate;
      peakBytes = peakBytes < allocatedBytes ? allocatedBytes : peakBytes;
      Image image;
      try {
        image = await _decode(id);
      } catch (_) {
        _reserved = 0;
        _failed.add(id);
        continue;
      }
      _reserved = 0;
      final actual = image.width * image.height * 4;
      if (!_wanted.contains(id)) {
        image.dispose();
        continue;
      }
      if (_disposed || actual > estimate || rgbaBytes + actual > byteLimit) {
        image.dispose();
        if (!_disposed) _failed.add(id);
        continue;
      }
      _images[id] = image;
      peakBytes = peakBytes < allocatedBytes ? allocatedBytes : peakBytes;
      notifyListeners();
    }
  }

  void paint(Canvas canvas, Rect view) {
    if (_disposed) return;
    unawaited(prepare(view));
    for (final module in placements) {
      final target = _target(module);
      if (!target.overlaps(view)) continue;
      final id = _asset(module.role), image = _images[id];
      if (image == null) continue;
      final file = assets.manifest['files'][id] as Map;
      final source = assets.source(_sprite(module.role));
      canvas.drawImageRect(
        image,
        Rect.fromLTWH(
          source.left * image.width / (file['width'] as num),
          source.top * image.height / (file['height'] as num),
          source.width * image.width / (file['width'] as num),
          source.height * image.height / (file['height'] as num),
        ),
        target,
        Paint()..filterQuality = FilterQuality.low,
      );
    }
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    for (final image in _images.values) {
      image.dispose();
    }
    _images.clear();
    super.dispose();
  }
}
