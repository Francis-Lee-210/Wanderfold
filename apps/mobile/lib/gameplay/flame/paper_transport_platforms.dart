import 'dart:math' as math;
import 'dart:ui';

import '../../presentation/paper_atlas.dart';
import '../../presentation/paper_palette.dart';
import '../world/mechanism_simulation.dart';

bool isPaperTransport(MechanismView view) =>
    const {'ferryPlatform', 'tiltElevator'}.contains(view.entity.kind.name);

/// Fixed guides and docks are painted even when the moving body is off screen.
/// The ferry docks at its endpoints; every elevator track point is a floor.
void paintPaperTransportTrack(Canvas canvas, MechanismView view, Rect visible) {
  final points = view.entity.track;
  if (points.isEmpty) return;
  final width = view.entity.width * 32.0;
  final vertical = view.entity.kind.name == 'tiltElevator';
  final line = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 2
    ..color = PaperPalette.moss.withValues(alpha: .6);
  if (vertical) {
    final top = points.map((p) => p.y * 32.0).reduce(math.min) - 32;
    final bottom = points.map((p) => p.y * 32.0).reduce(math.max) + 24;
    final x = points.first.x * 32.0;
    for (final railX in [x - 8, x + width + 8]) {
      canvas.drawLine(Offset(railX, top), Offset(railX, bottom), line);
      for (
        var y = top + math.max(0, ((visible.top - top) / 24).ceil()) * 24;
        y <= math.min(bottom, visible.bottom);
        y += 24
      ) {
        canvas.drawLine(Offset(railX - 3, y), Offset(railX + 3, y), line);
      }
    }
  } else {
    final path = Path();
    for (var i = 0; i < points.length; i++) {
      final point = Offset(
        points[i].x * 32.0 + width / 2,
        points[i].y * 32.0 + 30,
      );
      if (i == 0) {
        path.moveTo(point.dx, point.dy);
      } else {
        path.lineTo(point.dx, point.dy);
      }
    }
    canvas.drawPath(
      path,
      line..color = PaperPalette.mist.withValues(alpha: .5),
    );
  }
  final docks = vertical ? points : [points.first, points.last];
  for (var i = 0; i < docks.length; i++) {
    final dock = docks[i];
    final x = dock.x * 32.0;
    final y = dock.y * 32.0;
    if (!visible.overlaps(Rect.fromLTWH(x - 28, y - 20, width + 56, 52))) {
      continue;
    }
    final occupied =
        view.docked &&
        (view.bounds.left - x).abs() < 2 &&
        (view.bounds.top - y).abs() < 2;
    final accent = occupied
        ? (view.departureReady ? PaperPalette.moss : PaperPalette.light)
        : PaperPalette.paper;
    for (final right in [false, true]) {
      final sideX = x + (right ? width + 7 : -7);
      final outward = right ? 1.0 : -1.0;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(sideX - 3, y - 4, 6, 28),
          const Radius.circular(2),
        ),
        Paint()..color = PaperPalette.ink,
      );
      canvas.drawRect(
        Rect.fromLTWH(sideX - 4, y + 2, 8, 5),
        Paint()..color = accent,
      );
      canvas.drawPath(
        Path()
          ..moveTo(sideX, y + 24)
          ..lineTo(sideX + outward * 12, y + 24)
          ..lineTo(sideX + outward * 12, y + 17),
        line
          ..color = PaperPalette.moss
          ..strokeWidth = 3,
      );
    }
    if (vertical) {
      // Compact floor marks distinguish the landings without UI text in-world.
      final badge = Rect.fromCenter(
        center: Offset(x - 23, y + 8),
        width: 13,
        height: 18,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(badge, const Radius.circular(2)),
        Paint()..color = accent,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(badge, const Radius.circular(2)),
        line
          ..color = PaperPalette.ink
          ..strokeWidth = 1,
      );
      _paintFloorNumber(canvas, badge.center, i + 1);
    }
  }
}

void _paintFloorNumber(Canvas canvas, Offset center, int floor) {
  const masks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
  const segments = [
    [Offset(0, 0), Offset(4, 0)],
    [Offset(4, 0), Offset(4, 4)],
    [Offset(4, 4), Offset(4, 8)],
    [Offset(4, 8), Offset(0, 8)],
    [Offset(0, 8), Offset(0, 4)],
    [Offset(0, 4), Offset(0, 0)],
    [Offset(0, 4), Offset(4, 4)],
  ];
  final digits = '$floor'.codeUnits.map((code) => code - 48).toList();
  final paint = Paint()
    ..color = PaperPalette.ink
    ..strokeWidth = 1;
  for (var i = 0; i < digits.length; i++) {
    final origin = center + Offset(-(digits.length * 5 - 1) / 2 + i * 5, -4);
    for (var segment = 0; segment < 7; segment++) {
      if (masks[digits[i]] & (1 << segment) == 0) continue;
      canvas.drawLine(
        origin + segments[segment][0],
        origin + segments[segment][1],
        paint,
      );
    }
  }
}

/// The deck remains exactly on [MechanismView.bounds]; only the paper hull
/// and steering fittings can lean. The simulation owns transport and docking.
void paintPaperFerry(Canvas canvas, MechanismView view, PaperAtlas atlas) {
  final bounds = view.bounds;
  final body = Rect.fromLTRB(
    bounds.left,
    bounds.top,
    bounds.right,
    bounds.bottom,
  );
  final input = (view.inputValue ?? 0).clamp(-1000, 1000) / 1000;
  final fill = Paint();
  final line = Paint()
    ..color = PaperPalette.ink
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.5;
  canvas.save();
  canvas.translate(body.center.dx, body.top + 12);
  canvas.rotate(view.docked ? 0 : input * .045);
  final half = body.width / 2;
  if (!atlas.mechanismPart(
    canvas,
    'ferry-hull',
    Rect.fromLTWH(-half, 0, body.width, 24),
  )) {
    final hull = Path()
      ..moveTo(-half + 1, 0)
      ..lineTo(half - 1, 0)
      ..lineTo(half - 17, 21)
      ..lineTo(-half + 16, 18)
      ..close();
    canvas.drawPath(hull, fill..color = PaperPalette.paper);
    canvas.drawPath(hull, line);
    final keel = Path()
      ..moveTo(-half + 1, 0)
      ..lineTo(0, 7)
      ..lineTo(half - 1, 0)
      ..lineTo(half - 17, 21)
      ..lineTo(-half + 16, 18)
      ..close();
    canvas.drawPath(keel, fill..color = PaperPalette.moss);
    canvas.drawLine(
      Offset.zero,
      Offset(half - 17, 21),
      line..color = PaperPalette.ink.withValues(alpha: .5),
    );
    canvas.drawLine(Offset.zero, Offset(-half + 16, 18), line);
  }
  canvas.restore();
  atlas.platform(canvas, body);
  canvas.save();
  canvas.translate(body.left + 15, body.top + 4);
  canvas.rotate(input * .5);
  if (!atlas.mechanismPart(
    canvas,
    'ferry-tiller',
    const Rect.fromLTWH(-8, -19, 16, 24),
  )) {
    canvas.drawLine(
      const Offset(0, 5),
      const Offset(0, -17),
      line
        ..color = PaperPalette.ink
        ..strokeWidth = 3,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        const Rect.fromLTWH(-8, -19, 16, 5),
        const Radius.circular(1),
      ),
      fill..color = PaperPalette.light,
    );
  }
  canvas.restore();
  _paintDepartureMarker(canvas, view, Offset(body.right - 14, body.top + 21));
  if (view.blocked) {
    canvas.drawLine(
      Offset(body.left + 5, body.top + 16),
      Offset(body.left + 15, body.top + 25),
      line
        ..color = PaperPalette.danger
        ..strokeWidth = 3,
    );
  }
}

/// Rails and open guard rails identify a lift while leaving its walking deck
/// at the authoritative height. The rail art does not introduce side walls.
void paintPaperTiltElevator(
  Canvas canvas,
  MechanismView view,
  PaperAtlas atlas,
) {
  final bounds = view.bounds;
  final body = Rect.fromLTRB(
    bounds.left,
    bounds.top,
    bounds.right,
    bounds.bottom,
  );
  final fill = Paint();
  final line = Paint()
    ..color = PaperPalette.ink
    ..style = PaintingStyle.stroke
    ..strokeWidth = 2;
  if (!atlas.mechanismPart(
    canvas,
    'lift-frame',
    Rect.fromLTWH(body.left + 3, body.top - 29, body.width - 6, 37),
  )) {
    for (final x in [body.left + 5, body.right - 5]) {
      canvas.drawLine(Offset(x, body.top - 27), Offset(x, body.top + 8), line);
    }
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(body.left + 3, body.top - 29, body.width - 6, 5),
        const Radius.circular(2),
      ),
      fill..color = PaperPalette.paper,
    );
    canvas.drawLine(
      Offset(body.left + 7, body.top - 12),
      Offset(body.right - 7, body.top - 12),
      line..color = PaperPalette.moss.withValues(alpha: .7),
    );
  }
  atlas.platform(canvas, body);
  for (final x in [body.left - 5, body.right + 5]) {
    canvas.drawCircle(
      Offset(x, body.top + 6),
      5,
      fill..color = PaperPalette.ink,
    );
    canvas.drawCircle(
      Offset(x, body.top + 6),
      2.5,
      fill..color = view.docked ? PaperPalette.light : PaperPalette.mist,
    );
  }
  final input = view.inputValue ?? 0;
  final center = Offset(body.center.dx, body.top + 22);
  if (!view.docked && input != 0 && !view.blocked) {
    // Positive tiltY means world-up, independently of track point ordering.
    final sign = input > 0 ? -1.0 : 1.0;
    canvas.drawPath(
      Path()
        ..moveTo(center.dx - 5, center.dy - sign * 3)
        ..lineTo(center.dx, center.dy + sign * 3)
        ..lineTo(center.dx + 5, center.dy - sign * 3),
      line
        ..color = PaperPalette.light
        ..strokeWidth = 2.5,
    );
  } else {
    _paintDepartureMarker(canvas, view, center);
  }
}

void _paintDepartureMarker(Canvas canvas, MechanismView view, Offset center) {
  final color = view.blocked
      ? PaperPalette.danger
      : view.docked && !view.departureReady
      ? PaperPalette.light
      : PaperPalette.moss;
  canvas.drawRRect(
    RRect.fromRectAndRadius(
      Rect.fromCenter(center: center, width: 14, height: 8),
      const Radius.circular(2),
    ),
    Paint()..color = color,
  );
  final line = Paint()
    ..color = PaperPalette.paper
    ..strokeWidth = 1.5;
  if (view.departureReady) {
    canvas.drawLine(
      center + const Offset(-4, 0),
      center + const Offset(-1, 2),
      line,
    );
    canvas.drawLine(
      center + const Offset(-1, 2),
      center + const Offset(4, -2),
      line,
    );
  } else {
    canvas.drawLine(
      center + const Offset(0, -2),
      center + const Offset(0, 2),
      line,
    );
  }
}
