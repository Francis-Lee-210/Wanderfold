import 'dart:math' as math;
import 'dart:ui';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../../presentation/paper_atlas.dart';

enum HiddenPlantReason { needsGround, keepClear }

/// Matches Web decoration-visibility.ts without changing map or collision data.
/// Grass/fan roots sit on terrain, with a clear tile around gameplay subjects.
class PaperDecorations {
  PaperDecorations(this.level)
    : _reserved = List.filled(level.terrain.length, false) {
    final layers = level.toJson()['decorations']! as Map;
    back = List.unmodifiable((layers['back']! as List).cast<String>());
    front = List.unmodifiable((layers['front']! as List).cast<String>());
    for (final entity in level.entities) {
      _reserve(_artBounds(entity));
      if (entity.activation case final area?) _reserve(_rect(area));
      final track = [GridPoint(entity.x, entity.y), ...entity.track];
      for (var index = 1; index < track.length; index++) {
        final from = track[index - 1], to = track[index];
        final corridor = Rect.fromLTWH(
          math.min(from.x, to.x).toDouble(),
          math.min(from.y, to.y).toDouble(),
          (to.x - from.x).abs() + entity.width.toDouble(),
          (to.y - from.y).abs() + entity.height.toDouble(),
        );
        _reserve(corridor);
        final area = entity.activation;
        if (area != null &&
            (entity.kind == ComponentKind.ferryPlatform ||
                entity.kind == ComponentKind.tiltElevator)) {
          // Reserve the swept mark as well as the deck, so foliage does not
          // flicker into view or cover a mark while its vehicle is travelling.
          _reserve(
            Rect.fromLTWH(
              corridor.left + area.x - entity.x,
              corridor.top + area.y - entity.y,
              corridor.width - entity.width + area.width,
              corridor.height - entity.height + area.height,
            ),
          );
        }
      }
    }
  }

  final LevelDocumentV2 level;
  final List<bool> _reserved;
  late final List<String> back;
  late final List<String> front;

  HiddenPlantReason? hiddenReason(String kind, int index) {
    if (kind != 'grass' && kind != 'fan') return null;
    final below = index + level.width;
    if (level.terrain[index] != TerrainKind.empty ||
        below >= level.terrain.length ||
        (level.terrain[below] != TerrainKind.solid &&
            level.terrain[below] != TerrainKind.oneWay)) {
      return HiddenPlantReason.needsGround;
    }
    return _reserved[index] ? HiddenPlantReason.keepClear : null;
  }

  void _reserve(Rect subject) {
    final area = subject.inflate(1);
    final left = math.max(0, area.left.floor());
    final right = math.min(level.width, area.right.ceil());
    final top = math.max(0, area.top.floor());
    final bottom = math.min(level.height, area.bottom.ceil());
    for (var y = top; y < bottom; y++) {
      for (var x = left; x < right; x++) {
        _reserved[y * level.width + x] = true;
      }
    }
  }

  void paint(Canvas canvas, String layer, Rect visible, PaperAtlas atlas) {
    final cells = layer == 'back' ? back : front;
    final left = math.max(0, (visible.left / 32).floor());
    final right = math.min(level.width - 1, (visible.right / 32).floor());
    final top = math.max(0, (visible.top / 32).floor());
    final bottom = math.min(level.height - 1, (visible.bottom / 32).floor());
    for (var y = top; y <= bottom; y++) {
      for (var x = left; x <= right; x++) {
        final index = y * level.width + x, kind = cells[index];
        if (kind == 'none' || hiddenReason(kind, index) != null) continue;
        atlas.draw(canvas, kind, Rect.fromLTWH(x * 32.0, y * 32.0, 32, 32));
      }
    }
  }

  static Rect _rect(GridRect area) => Rect.fromLTWH(
    area.x.toDouble(),
    area.y.toDouble(),
    area.width.toDouble(),
    area.height.toDouble(),
  );

  static Rect _artBounds(LevelEntity entity) => switch (entity.kind) {
    ComponentKind.goal => Rect.fromLTWH(
      entity.x + entity.width / 2 - .75,
      entity.y + entity.height - 2.0,
      1.5,
      2,
    ),
    ComponentKind.foldingBridge => Rect.fromLTWH(
      entity.x.toDouble(),
      (entity.y - entity.width).toDouble(),
      entity.width.toDouble(),
      (entity.width + entity.height).toDouble(),
    ),
    _ => _rect(entity),
  };
}
