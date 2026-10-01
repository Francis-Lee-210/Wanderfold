import 'dart:math' as math;
import 'dart:ui';

import '../../levels/level_document_v2.dart';
import '../flame/level_paper_scene.dart';
import '../glowworm/gouache_assets.dart';
import '../world/level_simulation.dart';
import 'campus_appearance.dart';
import 'campus_atlas.dart';

/// Official campus composition with the existing scene animation and mechanics.
class CampusScene extends LevelPaperScene {
  factory CampusScene({
    required LevelDocumentV2 document,
    required LevelSimulation simulation,
    required CampusAppearance appearance,
    required GouacheAssets assets,
    required Rect Function() visibleBounds,
    String? Function()? controlTargetId,
  }) {
    final atlas = CampusAtlas(assets, appearance, simulation);
    return CampusScene._(
      document,
      simulation,
      appearance,
      assets,
      atlas,
      visibleBounds,
      controlTargetId,
    );
  }

  CampusScene._(
    LevelDocumentV2 document,
    LevelSimulation simulation,
    CampusAppearance appearance,
    GouacheAssets assets,
    this.campusAtlas,
    Rect Function() visibleBounds,
    String? Function()? controlTargetId,
  ) : super(
        terrain: document.terrain,
        columns: document.width,
        documentV2: document,
        simulation: simulation,
        atlas: campusAtlas,
        visibleBounds: visibleBounds,
        controlTargetId: controlTargetId,
        paintDecorations: false,
        hazardDirections: document.entities
            .where((e) => e.kind.name.startsWith('spike'))
            .map((e) => e.kind.name)
            .toList(growable: false),
        backdropPainter: (c, viewport) {
          final source = assets.source('backdrop-${appearance.backdrop}');
          final scale = math.max(
            viewport.width / source.width,
            viewport.height / source.height,
          );
          final width = source.width * scale, height = source.height * scale;
          final travel = math.max(1.0, document.width * 32 - viewport.width);
          final pan = (viewport.left / travel).clamp(0.0, 1.0);
          // One panorama per scene, never repeat a landmark or stretch it.
          assets.draw(
            c,
            'backdrop-${appearance.backdrop}',
            Rect.fromLTWH(
              viewport.left - (width - viewport.width) * pan,
              viewport.top,
              width,
              height,
            ),
          );
        },
        deviceBasePainter: (c, state, bounds) {
          final sprite = switch (state.entity.kind.name) {
            'echoBellows' || 'rhythmLock' => 'console-sound',
            _ => 'console',
          };
          final src = assets.source(sprite);
          final width = 40.0, height = width * src.height / src.width;
          assets.draw(
            c,
            sprite,
            Rect.fromLTWH(
              bounds.center.dx - width / 2,
              bounds.bottom - height,
              width,
              height,
            ),
            opacity: state.enabled ? 1 : .5,
          );
        },
      );

  final CampusAtlas campusAtlas;

  @override
  void update(double dt) {
    super.update(dt);
    campusAtlas.update(dt);
  }
}
