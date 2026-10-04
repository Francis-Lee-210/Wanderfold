import 'dart:math' as math;
import 'dart:async';

import 'package:flutter/material.dart';

import '../levels/level_document_v2.dart';
import '../levels/component_catalogue.dart';
import 'flame/level_paper_scene.dart';
import 'alpine/alpine_module_cache.dart';
import 'glowworm/gouache_assets.dart';
import 'glowworm/ordinary_gouache_scene.dart';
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
  LevelPaperScene? _scene;
  GouacheAssets? _assets;
  AlpineModuleCache? _modules;
  bool _loadFailed = false;
  Rect _visible = Rect.zero;

  @override
  void initState() {
    super.initState();
    final level = widget.controller.level;
    final document = level.mechanisms!.level;
    if (isOrdinaryGouachePack(document)) {
      unawaited(_loadTheme(document));
      return;
    }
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

  Future<void> _loadTheme(LevelDocumentV2 document) async {
    GouacheAssets? assets;
    AlpineModuleCache? modules;
    try {
      // A bounded diagnostic thumbnail must not duplicate the live game's
      // full-resolution texture set while the parent level is paused.
      assets = await loadOrdinaryGouacheAssets(document, maxDecodeWidth: 512);
      if (document.alpineBackground != null) {
        modules = AlpineModuleCache(assets, document);
        await modules.prepare(_frame(const Size(768, 432)));
      }
      if (!mounted) {
        modules?.dispose();
        assets.dispose();
        return;
      }
      setState(() {
        _assets = assets;
        _modules = modules;
      });
    } catch (_) {
      modules?.dispose();
      assets?.dispose();
      if (mounted) setState(() => _loadFailed = true);
    }
  }

  Rect _frame(Size size) {
    final c = widget.controller;
    final entity = c.view.entity;
    final player = c.level.player;
    final current = c.view.bounds;
    var focus =
        Rect.fromLTRB(
          current.left,
          current.top,
          current.right,
          current.bottom,
        ).expandToInclude(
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
      final targetView = c.preview.view(target.id).bounds;
      final union = focus.expandToInclude(
        Rect.fromLTRB(
          targetView.left,
          targetView.top,
          targetView.right,
          targetView.bottom,
        ),
      );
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
      if (_scene == null && _assets == null) {
        return Center(
          child: _loadFailed
              ? const Text('The mechanism preview could not load.')
              : const CircularProgressIndicator(),
        );
      }
      return Semantics(
        label: 'Live mechanism preview. The traveller waits on the shore.',
        image: true,
        child: RepaintBoundary(
          key: const ValueKey('station-scene-preview'),
          child: CustomPaint(
            size: constraints.biggest,
            painter: _StationScenePainter(
              _scene,
              _visible,
              widget.controller,
              assets: _assets,
              modules: _modules,
            ),
          ),
        ),
      );
    },
  );

  @override
  void dispose() {
    _scene?.atlas.dispose();
    _modules?.dispose();
    _assets?.dispose();
    super.dispose();
  }
}

class _StationScenePainter extends CustomPainter {
  _StationScenePainter(
    this.scene,
    this.visible,
    this.controller, {
    this.assets,
    this.modules,
  }) : super(repaint: controller);
  final LevelPaperScene? scene;
  final Rect visible;
  final StationController controller;
  final GouacheAssets? assets;
  final AlpineModuleCache? modules;

  @override
  void paint(Canvas canvas, Size size) {
    if (assets case final themeAssets?) {
      paintOrdinaryGouacheScene(
        canvas,
        size,
        themeAssets,
        controller.level,
        mechanismPreview: controller.preview,
        viewport: visible,
        activeTargetId: controller.entityId,
        modules: modules,
      );
      return;
    }
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(size.width / visible.width, size.height / visible.height);
    canvas.translate(-visible.left, -visible.top);
    scene!.render(canvas);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _StationScenePainter oldDelegate) => true;
}
