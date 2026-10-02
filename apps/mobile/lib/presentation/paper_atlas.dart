import 'dart:ui';

import '../levels/level_document_v1.dart';
import 'paper_pack.generated.dart';

/// Shared vector resources compiled once per scene into immutable pictures.
/// Map geometry and simulation remain authoritative; this class only draws.
class PaperAtlas {
  final _pictures = <String, Picture>{};
  final _sprites = paperPackData['sprites']! as Map;
  static const packId = 'paper-theatre-v1';

  Picture _picture(String id) => _pictures.putIfAbsent(id, () {
    final sprite = _sprites[id] as Map;
    final recorder = PictureRecorder();
    final canvas = Canvas(recorder);
    final fill = Paint();
    final stroke = Paint()..style = PaintingStyle.stroke;
    for (final raw in sprite['commands'] as List) {
      final command = raw as Map;
      final p = (command['p'] as List)
          .map((v) => (v as num).toDouble())
          .toList();
      final hex = (command['color'] as String).substring(1);
      final rgba = int.parse(hex, radix: 16);
      final color = hex.length == 8
          ? Color(((rgba & 0xff) << 24) | (rgba >> 8))
          : Color(0xff000000 | rgba);
      fill.color = color;
      stroke.color = color;
      switch (command['kind']) {
        case 'rect':
          canvas.drawRect(Rect.fromLTWH(p[0], p[1], p[2], p[3]), fill);
        case 'ellipse':
          canvas.drawOval(
            Rect.fromCenter(
              center: Offset(p[0], p[1]),
              width: p[2] * 2,
              height: p[3] * 2,
            ),
            fill,
          );
        case 'line':
          canvas.drawLine(
            Offset(p[1], p[2]),
            Offset(p[3], p[4]),
            stroke..strokeWidth = p[0],
          );
        case 'polygon':
          final path = Path()..moveTo(p[0], p[1]);
          for (var i = 2; i < p.length; i += 2) {
            path.lineTo(p[i], p[i + 1]);
          }
          canvas.drawPath(path..close(), fill);
      }
    }
    return recorder.endRecording();
  });

  void draw(Canvas canvas, String id, Rect bounds, {bool mirror = false}) {
    final sprite = _sprites[id] as Map;
    canvas.save();
    canvas.translate(mirror ? bounds.right : bounds.left, bounds.top);
    canvas.scale(
      (mirror ? -1 : 1) * bounds.width / (sprite['width'] as num),
      bounds.height / (sprite['height'] as num),
    );
    canvas.drawPicture(_picture(id));
    canvas.restore();
  }

  void platform(Canvas canvas, Rect bounds) {
    final count = (bounds.width / 32).round();
    for (var i = 0; i < count; i++) {
      final mask = (i > 0 ? 1 : 0) | (i + 1 < count ? 2 : 0);
      draw(
        canvas,
        'platform-$mask',
        Rect.fromLTWH(bounds.left + i * 32, bounds.top, 32, 12),
      );
    }
  }

  /// Optional artwork for a mechanism body in its current local transform.
  /// State feedback and collision geometry remain owned by the shared renderer
  /// and simulation. False keeps the original paper body for other scenes.
  bool mechanismPart(Canvas canvas, String part, Rect bounds) => false;

  void dispose() {
    for (final picture in _pictures.values) {
      picture.dispose();
    }
    _pictures.clear();
  }
}

int solidArtMask(List<TerrainKind> terrain, int width, int x, int y) {
  final i = y * width + x;
  return (y > 0 && terrain[i - width] == TerrainKind.solid ? 1 : 0) |
      (x + 1 < width && terrain[i + 1] == TerrainKind.solid ? 2 : 0) |
      (i + width < terrain.length && terrain[i + width] == TerrainKind.solid
          ? 4
          : 0) |
      (x > 0 && terrain[i - 1] == TerrainKind.solid ? 8 : 0);
}

int ledgeArtMask(List<TerrainKind> terrain, int width, int x, int y) {
  final i = y * width + x;
  return (x > 0 && terrain[i - 1] == TerrainKind.oneWay ? 1 : 0) |
      (x + 1 < width && terrain[i + 1] == TerrainKind.oneWay ? 2 : 0);
}
