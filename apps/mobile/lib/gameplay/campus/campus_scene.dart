import 'dart:ui';

import 'package:flutter/painting.dart' show EdgeInsets;

import '../../levels/level_document_v2.dart';
import '../flame/level_paper_scene.dart';
import '../glowworm/gouache_assets.dart';
import '../world/level_simulation.dart';
import 'campus_appearance.dart';
import 'campus_atlas.dart';
import 'campus_backdrop.dart';

/// Official campus composition with the existing scene animation and mechanics.
class CampusScene extends LevelPaperScene {
  factory CampusScene({
    required LevelDocumentV2 document,
    required LevelSimulation simulation,
    required CampusAppearance appearance,
    required GouacheAssets assets,
    required Rect Function() visibleBounds,
    EdgeInsets Function()? backdropSafeInsets,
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
      backdropSafeInsets,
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
    EdgeInsets Function()? backdropSafeInsets,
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
          CampusBackdrop.paint(
            c,
            assets,
            appearance.backdrop,
            viewport,
            backdropSafeInsets?.call() ?? EdgeInsets.zero,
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
