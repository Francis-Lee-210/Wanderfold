import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../levels/level_document_v2.dart';
import '../levels/component_catalogue.dart';
import 'flame/level_paper_scene.dart';
import 'station_controller.dart';

/// The production scene, drawn from the station's transactional preview.
/// It never steps the player or applies the preview to the live level.
class StationScenePreview extends StatefulWidget {
  const StationScenePreview({super.key, required this.controller});
  final StationController controller;
  @override
  State<StationScenePreview> createState() => _StationScenePreviewState();
}

class _StationScenePreviewState extends State<StationScenePreview> {
  late LevelPaperScene _scene;
  Rect _visible = Rect.zero;

  @override
  void initState() {
    super.initState();
    final level = widget.controller.level;
    final document = level.mechanisms!.level;
    _scene = LevelPaperScene(
      terrain: document.terrain,
      columns: document.width,
      documentV2: document,
      simulation: level,
      mechanismPreview: () => widget.controller.preview,
      visibleBounds: () => _visible,
      hazardDirections: document.entities
          .where((e) => e.kind.name.startsWith('spike'))
          .map((e) => e.kind.name)
          .toList(growable: false),
    );
  }

  Rect _frame(Size size) {
    final c = widget.controller;
    final entity = c.view.entity;
    final player = c.level.player;
    Rect box(LevelEntity e) =>
        Rect.fromLTWH(e.x * 32.0, e.y * 32.0, e.width * 32.0, e.height * 32.0);
    var focus = box(entity).expandToInclude(
      Rect.fromCenter(
        center: Offset(player.x, player.y),
        width: 40,
        height: 64,
      ),
    );
    if (entity.kind == ComponentKind.foldingBridge) {
      focus = focus.expandToInclude(
        Rect.fromLTWH(
          entity.x * 32.0,
          (entity.y - entity.width) * 32.0,
          entity.width * 32.0,
          entity.width * 32.0,
        ),
      );
    }
    for (final point in entity.track) {
      focus = focus.expandToInclude(
        Rect.fromLTWH(point.x * 32.0, point.y * 32.0, entity.width * 32.0, 32),
      );
    }
    final level = c.level.mechanisms!.level;
    for (final link in level.links.where((l) => l.from == c.entityId)) {
      final target = level.entities.singleWhere((e) => e.id == link.to);
      final union = focus.expandToInclude(box(target));
      // A distant result must not make the operated object too small to read.
      if (union.width <= 720 && union.height <= 440) focus = union;
    }
    focus = focus.inflate(40);
    final ratio = size.width / math.max(1, size.height);
    final height = math.max(280.0, math.max(focus.height, focus.width / ratio));
    final width = height * ratio;
    return Rect.fromCenter(center: focus.center, width: width, height: height);
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      _visible = _frame(constraints.biggest);
      return Semantics(
        label: 'Live mechanism preview. The traveller waits on the shore.',
        image: true,
        child: RepaintBoundary(
          key: const ValueKey('station-scene-preview'),
          child: CustomPaint(
            size: constraints.biggest,
            painter: _StationScenePainter(_scene, _visible),
          ),
        ),
      );
    },
  );

  @override
  void dispose() {
    _scene.atlas.dispose();
    super.dispose();
  }
}

class _StationScenePainter extends CustomPainter {
  _StationScenePainter(this.scene, this.visible);
  final LevelPaperScene scene;
  final Rect visible;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(size.width / visible.width, size.height / visible.height);
    canvas.translate(-visible.left, -visible.top);
    scene.render(canvas);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _StationScenePainter oldDelegate) => true;
}
