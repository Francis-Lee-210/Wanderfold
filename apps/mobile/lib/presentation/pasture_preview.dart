import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../gameplay/glowworm/gouache_assets.dart';
import '../gameplay/glowworm/gouache_terrain.dart';
import '../levels/level_document_v2.dart';
import '../levels/component_catalogue.dart';

/// Rendering only: the first 5-1 region's terrain and art, with no simulation,
/// mechanisms, capture, ticking, audio, campaign owner or progress writes.
class PasturePreview extends StatefulWidget {
  const PasturePreview({super.key});
  @override
  State<PasturePreview> createState() => _PasturePreviewState();
}

class _PasturePreviewState extends State<PasturePreview> {
  GouacheAssets? _assets;
  LevelDocumentV2? _level;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    GouacheAssets? assets;
    try {
      assets = await GouacheAssets.load(
        assetIds: {
          'pasture-background-v1',
          'terrain-atlas-v1',
          'grass-surfaces-v3',
          'hero-atlas-v1',
        },
        maxDecodeWidth: 1672,
      );
      final level = LevelDocumentV2.officialGlowwormRegion(
        jsonDecode(
          await rootBundle.loadString(
            'assets/levels/glowworm-outside.region.json',
          ),
        ),
      );
      if (!mounted) {
        assets.dispose();
        return;
      }
      setState(() {
        _assets = assets;
        _level = level;
      });
    } catch (_) {
      assets?.dispose();
    }
  }

  @override
  void dispose() {
    _assets?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: IgnorePointer(
      child: _assets == null
          ? Image.asset(
              'assets/art/glowworm/pasture-background-v1.png',
              fit: BoxFit.cover,
            )
          : CustomPaint(
              painter: PasturePreviewPainter(_assets!, _level!),
              child: const SizedBox.expand(),
            ),
    ),
  );
}

class PasturePreviewPainter extends CustomPainter {
  PasturePreviewPainter(this.assets, this.level) : super(repaint: assets);
  final GouacheAssets assets;
  final LevelDocumentV2 level;
  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    const width = 800.0;
    final scale = size.width / width;
    final height = size.height / scale;
    final spawn = level.entities.firstWhere(
      (e) => e.kind == ComponentKind.playerSpawn,
    );
    final ground = spawn.y * 32.0 + 32;
    final cameraY = math.max(0.0, ground - height * .8);
    final view = Rect.fromLTWH(0, cameraY, width, height);
    final source = assets.source('pasture-background');
    final w = math.max(
      width * 1.2,
      (height + 60) * source.width / source.height,
    );
    final h = w * source.height / source.width;
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(scale);
    assets.draw(
      canvas,
      'pasture-background',
      Rect.fromLTWH(0, (height - h) / 2, w, h),
    );
    canvas.translate(0, -cameraY);
    GouacheTerrain(assets, level, 'pasture').paint(canvas, view);
    assets.draw(
      canvas,
      'hero-0',
      Rect.fromLTWH(spawn.x * 32.0 + 4, ground - 42, 42 * 168 / 291, 42),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(PasturePreviewPainter oldDelegate) =>
      oldDelegate.assets != assets;
}
