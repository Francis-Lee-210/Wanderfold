import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../presentation/paper_palette.dart';
import 'compass_direction.dart';

/// One continuous heading circle, shared by touch input and live readouts.
/// A null value means no reading; the dial never invents a sensor sample.
class CompassDial extends StatefulWidget {
  const CompassDial({
    super.key,
    required this.value,
    this.target,
    this.tolerance = 0,
    this.progress = 0,
    this.active = false,
    this.onChanged,
  });

  final int? value, target;
  final int tolerance;
  final double progress;
  final bool active;
  final ValueChanged<int>? onChanged;

  @override
  State<CompassDial> createState() => _CompassDialState();
}

class _CompassDialState extends State<CompassDial> {
  final _focus = FocusNode();
  bool _showFocus = false;

  void _point(Offset position, Size size) {
    final delta = position - size.center(Offset.zero);
    // The spindle has no direction. Ignore it instead of jumping to east.
    if (delta.distance < 16) return;
    _focus.requestFocus();
    final turn = (math.atan2(delta.dx, -delta.dy) / (2 * math.pi)) % 1;
    widget.onChanged!((turn * 1000).round() % 1000);
  }

  int _stepped(int delta) => ((widget.value ?? 0) + delta) % 1000;
  void _step(int delta) => widget.onChanged?.call(_stepped(delta));

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onChanged != null;
    return LayoutBuilder(
      builder: (context, constraints) {
        final size = constraints.biggest;
        return Semantics(
          label: widget.target == null
              ? 'Compass direction'
              : 'Compass direction. Target ${compassDirection(widget.target!)}',
          value: widget.value == null
              ? 'Waiting for a heading reading'
              : compassDirection(widget.value!),
          hint: enabled
              ? 'Drag around the dial. Arrow keys turn the needle.'
              : null,
          slider: enabled,
          enabled: enabled,
          onIncrease: enabled ? () => _step(25) : null,
          onDecrease: enabled ? () => _step(-25) : null,
          increasedValue: enabled ? compassDirection(_stepped(25)) : null,
          decreasedValue: enabled ? compassDirection(_stepped(-25)) : null,
          child: FocusableActionDetector(
            focusNode: _focus,
            enabled: enabled,
            mouseCursor: enabled ? SystemMouseCursors.grab : MouseCursor.defer,
            onShowFocusHighlight: (value) => setState(() => _showFocus = value),
            shortcuts: const {
              SingleActivator(LogicalKeyboardKey.arrowRight): _TurnCompass(25),
              SingleActivator(LogicalKeyboardKey.arrowUp): _TurnCompass(25),
              SingleActivator(LogicalKeyboardKey.arrowLeft): _TurnCompass(-25),
              SingleActivator(LogicalKeyboardKey.arrowDown): _TurnCompass(-25),
            },
            actions: {
              _TurnCompass: CallbackAction<_TurnCompass>(
                onInvoke: (intent) {
                  _step(intent.delta);
                  return null;
                },
              ),
            },
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              excludeFromSemantics: true,
              onTapDown: enabled ? (d) => _point(d.localPosition, size) : null,
              onPanStart: enabled ? (d) => _point(d.localPosition, size) : null,
              onPanUpdate: enabled
                  ? (d) => _point(d.localPosition, size)
                  : null,
              child: CustomPaint(
                painter: _CompassFace(
                  value: widget.value,
                  target: widget.target,
                  tolerance: widget.tolerance,
                  progress: widget.progress,
                  active: widget.active,
                  focused: _showFocus,
                  labelStyle: DefaultTextStyle.of(context).style.copyWith(
                    fontSize: MediaQuery.textScalerOf(context)
                        .scale(13)
                        .clamp(13, 18),
                    fontWeight: FontWeight.w800,
                    color: PaperPalette.ink,
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }
}

class _TurnCompass extends Intent {
  const _TurnCompass(this.delta);
  final int delta;
}

class _CompassFace extends CustomPainter {
  const _CompassFace({
    required this.value,
    required this.target,
    required this.tolerance,
    required this.progress,
    required this.active,
    required this.focused,
    required this.labelStyle,
  });
  final int? value, target;
  final int tolerance;
  final double progress;
  final bool active, focused;
  final TextStyle labelStyle;

  @override
  void paint(Canvas canvas, Size size) {
    final centre = size.center(Offset.zero);
    final radius = size.shortestSide / 2 - 8;
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..color = PaperPalette.ink;
    canvas.drawCircle(
      centre + const Offset(0, 3),
      radius - 4,
      Paint()..color = PaperPalette.ink.withValues(alpha: .15),
    );
    canvas.drawCircle(centre, radius - 4, Paint()..color = PaperPalette.paper);
    canvas.drawCircle(centre, radius - 4, line);
    if (focused) {
      canvas.drawCircle(centre, radius + 6, line..strokeWidth = 2);
    }
    final track = Rect.fromCircle(center: centre, radius: radius - 8);
    if (target case final bearing?) {
      canvas.drawArc(
        track,
        (bearing - tolerance) / 1000 * math.pi * 2 - math.pi / 2,
        tolerance / 1000 * math.pi * 4,
        false,
        line
          ..color = PaperPalette.light
          ..strokeWidth = 10,
      );
      final angle = bearing / 1000 * math.pi * 2 - math.pi / 2;
      final mark =
          centre + Offset(math.cos(angle), math.sin(angle)) * (radius - 8);
      canvas.drawCircle(mark, 3, Paint()..color = PaperPalette.ink);
    }
    for (var i = 0; i < 4; i++) {
      final angle = i * math.pi / 2 - math.pi / 2;
      final position =
          centre + Offset(math.cos(angle), math.sin(angle)) * (radius - 23);
      final text = TextPainter(
        text: TextSpan(text: const ['N', 'E', 'S', 'W'][i], style: labelStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      text.paint(canvas, position - Offset(text.width, text.height) / 2);
      text.dispose();
    }
    if (value case final heading?) {
      canvas.save();
      canvas.translate(centre.dx, centre.dy);
      canvas.rotate(heading / 1000 * math.pi * 2);
      final length = radius - 34;
      canvas.drawPath(
        Path()..addPolygon([
          Offset(0, -length),
          const Offset(7, 6),
          Offset.zero,
          const Offset(-7, 6),
        ], true),
        Paint()..color = active ? PaperPalette.moss : PaperPalette.ink,
      );
      canvas.drawPath(
        Path()..addPolygon([
          Offset(0, length * .8),
          const Offset(6, -2),
          const Offset(-6, -2),
        ], true),
        Paint()..color = PaperPalette.moss.withValues(alpha: .4),
      );
      canvas.restore();
      canvas.drawCircle(centre, 4, Paint()..color = PaperPalette.light);
    } else {
      canvas.drawCircle(centre, 4, Paint()..color = PaperPalette.mist);
    }
    canvas.drawArc(
      Rect.fromCircle(center: centre, radius: radius + 1),
      -math.pi / 2,
      math.pi * 2 * (active ? 1 : progress.clamp(0, 1)),
      false,
      line
        ..color = PaperPalette.moss
        ..strokeWidth = 5
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant _CompassFace oldDelegate) =>
      value != oldDelegate.value ||
      target != oldDelegate.target ||
      tolerance != oldDelegate.tolerance ||
      progress != oldDelegate.progress ||
      active != oldDelegate.active ||
      focused != oldDelegate.focused ||
      labelStyle != oldDelegate.labelStyle;
}
