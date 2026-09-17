import 'dart:ui';

import '../../levels/level_document_v1.dart';
import '../../presentation/paper_atlas.dart';

/// A neutral folded backing is decoration, never a landing edge or danger area.
/// Only bridge the unused half-cell when a full solid face backs the hazard.
double paperSpikeBackingDepth(
  List<TerrainKind> terrain,
  int columns,
  Rect hazard,
  String direction,
) {
  final x = (hazard.center.dx / 32).floor();
  final y = (hazard.center.dy / 32).floor();
  final rows = terrain.length ~/ columns;
  if (x < 0 ||
      y < 0 ||
      x >= columns ||
      y >= rows ||
      terrain[y * columns + x] != TerrainKind.empty) {
    return 0;
  }
  final (dx, dy, gap) = switch (direction) {
    'spikeDown' => (0, -1, hazard.top - y * 32),
    'spikeLeft' => (1, 0, (x + 1) * 32 - hazard.right),
    'spikeRight' => (-1, 0, hazard.left - x * 32),
    _ => (0, 1, (y + 1) * 32 - hazard.bottom),
  };
  final backX = x + dx, backY = y + dy;
  return backX >= 0 &&
          backX < columns &&
          backY >= 0 &&
          backY < rows &&
          terrain[backY * columns + backX] == TerrainKind.solid
      ? gap.clamp(0, 16).toDouble()
      : 0;
}

/// Shared artwork in the spike's rotated local space, outside the danger box.
void paintPaperSpikeBacking(
  Canvas canvas,
  PaperAtlas atlas,
  double width,
  double base,
  double depth,
) {
  if (depth <= 0) return;
  atlas.draw(
    canvas,
    'spike-backing',
    Rect.fromLTWH(-width / 2, base, width, depth),
  );
}
