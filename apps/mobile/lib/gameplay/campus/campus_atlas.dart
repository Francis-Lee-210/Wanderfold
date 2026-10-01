import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_atlas.dart';
import '../glowworm/gouache_assets.dart';
import '../world/level_simulation.dart';
import 'campus_appearance.dart';

/// Comic pixels adapt the existing terrain/mechanism drawing contract.
/// The simulation remains the sole owner of all contact bounds and states.
class CampusAtlas extends PaperAtlas {
  CampusAtlas(this.assets, this.appearance, this.simulation);
  final GouacheAssets assets;
  final CampusAppearance appearance;
  final LevelSimulation simulation;
  static const ink = Color(0xff172c3c);
  static const cream = Color(0xffffebbb);
  static const teal = Color(0xff147e89);
  double _boardingTime = 1;
  String? _previousRide;

  void update(double dt) {
    if (simulation.paused) return;
    final ride = simulation.riddenTransport?.entity.id;
    _boardingTime = ride != _previousRide ? 0 : _boardingTime + dt;
    _previousRide = ride;
  }

  @override
  void draw(Canvas canvas, String id, Rect bounds, {bool mirror = false}) {
    if (id.startsWith('traveller-')) {
      _traveller(canvas, id, bounds, mirror);
    } else if (id.startsWith('solid-')) {
      _material(canvas, appearance.material, bounds);
      final mask = int.parse(id.substring(6));
      final line = Paint()
        ..color = ink
        ..strokeWidth = 2;
      if (mask & 1 == 0) {
        canvas.drawRect(
          Rect.fromLTWH(bounds.left, bounds.top, bounds.width, 5),
          Paint()..color = cream,
        );
        canvas.drawLine(bounds.topLeft, bounds.topRight, line);
      }
      if (mask & 2 == 0) {
        canvas.drawLine(bounds.topRight, bounds.bottomRight, line);
      }
      if (mask & 8 == 0) {
        canvas.drawLine(bounds.topLeft, bounds.bottomLeft, line);
      }
      if (mask & 4 == 0) {
        canvas.drawLine(bounds.bottomLeft, bounds.bottomRight, line);
      }
    } else if (id.startsWith('ledge-') ||
        id.startsWith('platform-') ||
        id == 'compass-bridge-deck') {
      _material(canvas, 'timber', bounds);
      canvas.drawRect(
        bounds,
        Paint()
          ..color = ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5,
      );
      canvas.drawLine(
        bounds.topLeft,
        bounds.topRight,
        Paint()
          ..color = cream
          ..strokeWidth = 2,
      );
      // Open undersides distinguish pass-through ledges from solid masonry.
      for (var x = bounds.left + 6; x < bounds.right; x += 24) {
        canvas.drawCircle(
          Offset(x, bounds.center.dy + 1),
          1.2,
          Paint()..color = ink,
        );
      }
    } else if (id == 'gate') {
      _material(canvas, 'steel', bounds);
      canvas.drawLine(
        bounds.topLeft,
        bounds.bottomRight,
        Paint()
          ..color = cream
          ..strokeWidth = 2,
      );
      canvas.drawRect(
        bounds.deflate(1),
        Paint()
          ..color = ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    } else if (id.startsWith('checkpoint-')) {
      _fit(canvas, id, bounds);
    } else if (id == 'goal') {
      _fit(canvas, 'goal', bounds);
    } else if (id == 'spike') {
      // One sharp point per original tile; no stretched three-spike strip.
      _fit(canvas, 'spike', bounds, contain: false);
    } else if (appearance.clockBridge && id == 'compass-bridge-ring') {
      _clock(canvas, bounds);
    } else if (appearance.clockBridge && id == 'compass-bridge-needle') {
      final x = bounds.center.dx;
      final pivot = bounds.top + 86;
      canvas.drawPath(
        Path()
          ..moveTo(x, bounds.top + 4)
          ..lineTo(x + 5, pivot - 8)
          ..lineTo(x + 3, bounds.bottom - 5)
          ..lineTo(x - 3, bounds.bottom - 5)
          ..lineTo(x - 5, pivot - 8)
          ..close(),
        Paint()..color = ink,
      );
      canvas.drawLine(
        Offset(x, bounds.top + 12),
        Offset(x, pivot - 5),
        Paint()
          ..color = cream
          ..strokeWidth = 2,
      );
    } else if (appearance.clockBridge && id == 'compass-bridge-hub') {
      canvas.drawCircle(bounds.center, bounds.width * .3, Paint()..color = ink);
      canvas.drawCircle(
        bounds.center,
        bounds.width * .15,
        Paint()..color = cream,
      );
    } else {
      // Small universal sensor glyphs keep their established meaning.
      super.draw(canvas, id, bounds, mirror: mirror);
    }
  }

  void _material(Canvas canvas, String material, Rect bounds) {
    const size = 128.0;
    canvas.save();
    canvas.clipRect(bounds, doAntiAlias: false);
    for (
      var y = (bounds.top / size).floor() * size;
      y < bounds.bottom;
      y += size
    ) {
      for (
        var x = (bounds.left / size).floor() * size;
        x < bounds.right;
        x += size
      ) {
        assets.draw(
          canvas,
          'material-$material',
          Rect.fromLTWH(x, y, size, size),
        );
      }
    }
    canvas.restore();
  }

  void _fit(Canvas canvas, String sprite, Rect bounds, {bool contain = true}) {
    final source = assets.source(sprite);
    final scale = math.min(
      bounds.width / source.width,
      bounds.height / source.height,
    );
    assets.draw(
      canvas,
      sprite,
      contain
          ? Rect.fromLTWH(
              bounds.center.dx - source.width * scale / 2,
              bounds.bottom - source.height * scale,
              source.width * scale,
              source.height * scale,
            )
          : bounds,
    );
  }

  void _traveller(Canvas canvas, String sprite, Rect oldBounds, bool mirror) {
    final parts = sprite.split('-');
    final state = parts[1], frame = int.parse(parts[2]);
    var name = switch (state) {
      'run' => 'student-run-${frame % 4}',
      'jump' => 'student-jump',
      'fall' => 'student-fall',
      'landing' => 'student-landing',
      'death' => frame < 2 ? 'student-setback' : 'student-recover',
      'finish' => 'student-finish-${frame < 2 ? 0 : 1}',
      _ => 'student-idle',
    };
    if (state == 'idle' || state == 'run') {
      if (_boardingTime < .14) {
        name = 'student-board';
      } else if (simulation.riddenTransport != null && state == 'idle') {
        name = 'student-ride';
      } else if (state == 'idle' &&
          simulation.nearbyStations.any((id) {
            final view = simulation.mechanisms!.view(id);
            return view.inputValue != null && !view.active;
          })) {
        name = 'student-operate';
      }
    }
    final entry = assets.manifest['sprites'][name] as Map;
    final anchor = entry['anchor'] as List;
    final source = assets.source(name);
    // 56 / 432 = 13% of the reference viewport, matching selected K05 v2.
    // A shared source scale preserves the head size during bent-knee poses.
    final scale = 56 / (entry['referenceHeight'] as num);
    final feet = Offset(simulation.player.x, oldBounds.top + 38);
    canvas.save();
    canvas.translate(feet.dx, feet.dy);
    if (mirror) canvas.scale(-1, 1);
    final target = Rect.fromLTWH(
      -(anchor[0] as num) * scale,
      -(anchor[1] as num) * scale,
      source.width * scale,
      source.height * scale,
    );
    // A narrow light keyline separates dark clothing from dense courtyard ink.
    // The original cyan/magenta and halftone fringe remains in the sprite.
    for (final offset in const [
      Offset(-1, 0),
      Offset(1, 0),
      Offset(0, -1),
      Offset(0, 1),
    ]) {
      assets.draw(
        canvas,
        name,
        target.shift(offset),
        opacity: .8,
        colorFilter: const ColorFilter.mode(cream, BlendMode.srcIn),
      );
    }
    assets.draw(canvas, name, target);
    canvas.restore();
  }

  void _clock(Canvas canvas, Rect bounds) {
    final center = bounds.center;
    final radius = math.min(bounds.width, bounds.height) / 2 - 7;
    final line = Paint()..style = PaintingStyle.stroke;
    canvas.drawCircle(
      center,
      radius,
      line
        ..color = ink
        ..strokeWidth = 12,
    );
    canvas.drawCircle(
      center,
      radius,
      line
        ..color = cream
        ..strokeWidth = 7,
    );
    canvas.drawCircle(
      center,
      radius - 9,
      line
        ..color = teal
        ..strokeWidth = 1.5,
    );
    for (var i = 0; i < 60; i++) {
      final a = i * math.pi / 30 - math.pi / 2;
      final unit = Offset(math.cos(a), math.sin(a));
      canvas.drawLine(
        center + unit * (radius - (i % 5 == 0 ? 14 : 10)),
        center + unit * (radius - 5),
        line
          ..color = ink
          ..strokeWidth = i % 5 == 0 ? 2 : 1,
      );
    }
    for (final (label, x, y) in [
      ('12', 0.0, -1.0),
      ('3', 1.0, 0.0),
      ('6', 0.0, 1.0),
      ('9', -1.0, 0.0),
    ]) {
      final point = center + Offset(x, y) * (radius - 28);
      canvas.drawCircle(point, 13, Paint()..color = cream);
      final p =
          (ParagraphBuilder(
                  ParagraphStyle(
                    fontSize: 17,
                    fontFamily: 'Roboto',
                    fontWeight: FontWeight.w800,
                    textAlign: TextAlign.center,
                  ),
                )
                ..pushStyle(TextStyle(color: ink))
                ..addText(label))
              .build()
            ..layout(const ParagraphConstraints(width: 32));
      canvas.drawParagraph(p, point - Offset(16, p.height / 2));
      p.dispose();
    }
  }
}
