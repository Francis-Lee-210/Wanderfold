/// Frozen counterpart of the shared TypeScript presentation version and layout.
const alpineBackgroundVersion = 'mountain-modules-v1';

enum AlpineModuleRole { top, bottom, middleA, middleB, connector }

class AlpineModulePlacement {
  const AlpineModulePlacement(this.role, this.y, this.height);
  final AlpineModuleRole role;

  /// Map-space grid rows, not image pixels or collision geometry.
  final int y;
  final int height;
}

/// Top-to-bottom placements; middle alternation starts with A above the bottom.
List<AlpineModulePlacement> alpineModuleLayout(int height) {
  if (height < 12 || height > 512) {
    throw RangeError.range(height, 12, 512, 'height');
  }
  final count = (height - 8) ~/ 8;
  final remainder = (height - 8) % 8;
  return List.unmodifiable([
    const AlpineModulePlacement(AlpineModuleRole.top, 0, 4),
    for (var index = 0; index < remainder; index++)
      AlpineModulePlacement(AlpineModuleRole.connector, 4 + index, 1),
    for (var index = count - 1; index >= 0; index--)
      AlpineModulePlacement(
        index.isEven ? AlpineModuleRole.middleA : AlpineModuleRole.middleB,
        height - 4 - (index + 1) * 8,
        8,
      ),
    AlpineModulePlacement(AlpineModuleRole.bottom, height - 4, 4),
  ]);
}
