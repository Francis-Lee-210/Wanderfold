import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import 'glowworm/gouache_assets.dart';
import 'world/mechanism_simulation.dart';

enum ChapterCueMaterial { timber, limestone, snow, obsidian, light }

enum ChapterCueSymbol { tilt, compass, rotate, water, friends, echo }

String _material(ChapterCueMaterial material) =>
    material == ChapterCueMaterial.light ? 'limestone' : material.name;

/// Original generated RGBA sprites: the painted mark belongs to the sign,
/// while the separate painted pictogram identifies the station's operation.
void paintChapterStationSign(
  Canvas canvas,
  Offset foot, {
  required GouacheAssets assets,
  required ChapterCueMaterial material,
  required ChapterCueSymbol symbol,
  required bool ready,
  bool nearby = false,
  bool complete = false,
}) {
  final yes = complete || (nearby && ready);
  final name = 'cue-${_material(material)}-${yes ? 'ready' : 'waiting'}';
  if (!assets.manifest['sprites'].containsKey(name)) return;
  final source = assets.source(name), width = 78.0;
  final height = width * source.height / source.width;
  assets.draw(
    canvas,
    name,
    Rect.fromLTWH(foot.dx - width / 2, foot.dy - height, width, height),
  );
  final light = material == ChapterCueMaterial.obsidian;
  final lightVariant =
      light &&
      const {
        ChapterCueSymbol.tilt,
        ChapterCueSymbol.compass,
        ChapterCueSymbol.rotate,
        ChapterCueSymbol.echo,
      }.contains(symbol);
  final glyph = 'cue-${symbol.name}${lightVariant ? '-light' : ''}';
  final bounds = Rect.fromCenter(
    center: foot.translate(-16, -height * .68),
    width: 25,
    height: 25,
  );
  final crop = assets.source(glyph);
  final size = applyBoxFit(BoxFit.contain, crop.size, bounds.size).destination;
  assets.draw(
    canvas,
    glyph,
    Rect.fromCenter(
      center: bounds.center,
      width: size.width,
      height: size.height,
    ),
    colorFilter: light && !lightVariant
        ? const ColorFilter.matrix([
            .6,
            0,
            0,
            0,
            110,
            0,
            .6,
            0,
            0,
            110,
            0,
            0,
            .6,
            0,
            90,
            0,
            0,
            0,
            1,
            0,
          ])
        : null,
  );
}

/// The housing is part of the bank before deployment. The separate painted
/// pin lowers after the deck becomes usable, then retains its seated frame.
void _latch(
  Canvas canvas,
  GouacheAssets assets,
  Offset at,
  ChapterCueMaterial material,
  double settle,
) {
  final name = _material(material);
  assets.draw(
    canvas,
    'cue-$name-housing',
    Rect.fromLTWH(at.dx - 12, at.dy - 27, 24, 42),
  );
  final lift = (1 - Curves.easeOutBack.transform(settle)) * 17;
  assets.draw(
    canvas,
    'cue-$name-pin',
    Rect.fromLTWH(at.dx - 5.5, at.dy - 19 - lift, 11, 26),
  );
}

void paintChapterMechanismCue(
  Canvas canvas,
  MechanismView state, {
  required GouacheAssets assets,
  required ChapterCueMaterial material,
  required bool nearby,
  bool ready = false,
  required bool reducedMotion,
}) {
  final e = state.entity;
  if (!const {
    ComponentKind.foldingBridge,
    ComponentKind.compassBridge,
    ComponentKind.prismBridge,
  }.contains(e.kind)) {
    return;
  }
  final b = Rect.fromLTWH(
    e.x * 32.0,
    e.y * 32.0,
    e.width * 32.0,
    e.height * 32.0,
  );
  final locked =
      state.locked &&
      state.materialized &&
      (e.kind == ComponentKind.compassBridge || state.foldProgress >= .999);
  if (e.activation case final mark?) {
    paintChapterStationSign(
      canvas,
      Offset((mark.x + mark.width / 2) * 32, (mark.y + mark.height) * 32.0),
      assets: assets,
      material: material,
      symbol: switch (e.kind) {
        ComponentKind.compassBridge => ChapterCueSymbol.compass,
        ComponentKind.prismBridge => ChapterCueSymbol.rotate,
        _ => ChapterCueSymbol.tilt,
      },
      ready: ready,
      nearby: nearby,
      complete: locked,
    );
  }
  // Prism light needs 450 ms to form after its input latches.
  final age =
      state.lockedAgeMs - (e.kind == ComponentKind.prismBridge ? 450 : 0);
  final settle = !locked
      ? 0.0
      : reducedMotion
      ? 1.0
      : (age / 460).clamp(0.0, 1.0);
  final y = e.kind == ComponentKind.prismBridge
      ? b.bottom - 32
      : e.kind == ComponentKind.compassBridge
      ? b.center.dy
      : b.top;
  for (final x in [b.left + 6, if (locked) b.right - 6]) {
    _latch(canvas, assets, Offset(x, y), material, settle);
  }
}

void paintChapterSlideSign(
  Canvas canvas,
  Offset foot, {
  required GouacheAssets assets,
  required bool cave,
}) {
  final name = 'cue-${cave ? 'limestone' : 'timber'}-slide';
  if (!assets.manifest['sprites'].containsKey(name)) return;
  final source = assets.source(name), width = 70.0;
  final height = width * source.height / source.width;
  assets.draw(
    canvas,
    name,
    Rect.fromLTWH(foot.dx - width / 2, foot.dy - height, width, height),
  );
}

/// Paint the generated rope fibre along the existing tether curve. Geometry,
/// anchor range and fall protection are still owned by AlpineMechanics.
void paintChapterSafetyRope(
  Canvas canvas,
  GouacheAssets assets,
  Offset start,
  Offset end, {
  required bool taut,
}) {
  final control = Offset(
    (start.dx + end.dx) / 2 - 8,
    (start.dy + end.dy) / 2 + (taut ? 0 : 12),
  );
  final count = math.max(1, ((end - start).distance / 14).ceil());
  Offset point(double t) =>
      start * ((1 - t) * (1 - t)) + control * (2 * (1 - t) * t) + end * (t * t);
  for (var i = 0; i < count; i++) {
    final a = point(i / count), b = point((i + 1) / count), d = b - a;
    canvas.save();
    canvas.translate(a.dx, a.dy);
    canvas.rotate(math.atan2(d.dy, d.dx));
    assets.draw(canvas, 'cue-rope', Rect.fromLTWH(-.4, -2, d.distance + .8, 4));
    canvas.restore();
  }
  assets.draw(
    canvas,
    'cue-piton',
    Rect.fromCenter(center: start, width: 24, height: 24),
  );
}
