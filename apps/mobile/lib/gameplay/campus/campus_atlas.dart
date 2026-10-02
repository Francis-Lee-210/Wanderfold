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
  static const cyanPlate = Color(0xff04dcef);
  static const magentaPlate = Color(0xffef408f);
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
          Rect.fromLTWH(bounds.left, bounds.top, bounds.width, 3),
          Paint()..color = const Color(0xffedb966),
        );
        canvas.drawLine(bounds.topLeft, bounds.topRight, line);
      }
      if (mask & 2 == 0) {
        canvas.drawLine(
          bounds.topRight - const Offset(2, 0),
          bounds.bottomRight - const Offset(2, 0),
          Paint()
            ..color = magentaPlate
            ..strokeWidth = 2,
        );
        canvas.drawLine(bounds.topRight, bounds.bottomRight, line);
      }
      if (mask & 8 == 0) {
        canvas.drawLine(
          bounds.topLeft + const Offset(2, 0),
          bounds.bottomLeft + const Offset(2, 0),
          Paint()
            ..color = cyanPlate
            ..strokeWidth = 2,
        );
        canvas.drawLine(bounds.topLeft, bounds.bottomLeft, line);
      }
      if (mask & 4 == 0) {
        canvas.drawLine(bounds.bottomLeft, bounds.bottomRight, line);
      }
    } else if (id.startsWith('ledge-') ||
        id.startsWith('platform-') ||
        id == 'compass-bridge-deck') {
      _fit(canvas, 'campus-bridge-deck', bounds, contain: false);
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
      _fit(canvas, 'campus-clock-rim', bounds, contain: false);
    } else if (appearance.clockBridge && id == 'compass-bridge-needle') {
      final entry = assets.manifest['sprites']['campus-clock-hand'] as Map;
      final anchor = entry['anchor'] as List;
      final source = assets.source('campus-clock-hand');
      final scale = bounds.height / source.height;
      assets.draw(
        canvas,
        'campus-clock-hand',
        Rect.fromLTWH(
          bounds.center.dx - (anchor[0] as num) * scale,
          bounds.top + 86 - (anchor[1] as num) * scale,
          source.width * scale,
          source.height * scale,
        ),
      );
    } else if (appearance.clockBridge && id == 'compass-bridge-hub') {
      _fit(canvas, 'campus-clock-hub', bounds, contain: false);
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
    // Two offset ink plates preserve the source alpha and halftone fringe.
    // The original pose stays anchored to the same feet and collision geometry.
    assets.draw(
      canvas,
      name,
      target.shift(const Offset(-1.6, -.5)),
      colorFilter: const ColorFilter.mode(cyanPlate, BlendMode.srcIn),
    );
    assets.draw(
      canvas,
      name,
      target.shift(const Offset(1.6, .5)),
      colorFilter: const ColorFilter.mode(magentaPlate, BlendMode.srcIn),
    );
    assets.draw(canvas, name, target);
    canvas.restore();
  }

  @override
  void platform(Canvas canvas, Rect bounds) => _fit(
    canvas,
    'campus-bridge-deck',
    Rect.fromLTWH(bounds.left, bounds.top, bounds.width, 12),
    contain: false,
  );

  @override
  bool mechanismPart(Canvas canvas, String part, Rect bounds) {
    final sprite = switch (part) {
      'ferry-hull' => 'campus-ferry-hull',
      'ferry-tiller' => 'campus-ferry-tiller',
      'lift-frame' => 'campus-lift-frame',
      'bridge-fold' => 'campus-bridge-deck',
      _ => null,
    };
    if (sprite == null) return false;
    _fit(canvas, sprite, bounds, contain: false);
    return true;
  }
}
