import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

import '../presentation/paper_palette.dart';
import '../preferences/player_preferences.dart';
import '../preferences/preferences_scope.dart';
import 'control_layout.dart';
import 'input/touch_input_adapter.dart';

/// A floating movement stick and a separate momentary circular action. Roles
/// are assigned on down and retained until up/cancel, including midpoint crossing.
class ThumbControls extends StatefulWidget {
  const ThumbControls({
    super.key,
    required this.input,
    required this.onChanged,
    required this.onToggle,
    required this.tapToHold,
    required this.mirrored,
    this.actionLabel = 'JUMP',
    this.actionIcon = Icons.arrow_upward,
    this.onAction,
    this.climbing = false,
    this.preferences,
    this.preview = false,
  });
  static const edgeInset = 12.0, bottomInset = 8.0;
  final TouchInputAdapter input;
  final VoidCallback onChanged;
  final ValueChanged<String> onToggle;
  final bool tapToHold, mirrored, climbing;
  final String actionLabel;
  final IconData actionIcon;
  final VoidCallback? onAction;
  final PlayerPreferences? preferences;

  /// Editors retain a visible stick without creating movement or timers.
  final bool preview;
  @override
  State<ThumbControls> createState() => _ThumbControlsState();
}

class _ThumbControlsState extends State<ThumbControls> {
  Offset? _base, _origin;
  Offset _knob = Offset.zero;
  int? _actionPointer;
  bool _moved = false;
  double _initialHorizontal = 0, _initialClimb = 0;
  Size? _size;
  PlayerPreferences? _previous;
  Timer? _hideTimer;
  bool _stickVisible = true;

  @override
  void initState() {
    super.initState();
    _fadeStick(const Duration(milliseconds: 600));
  }

  void _fadeStick([Duration delay = const Duration(milliseconds: 180)]) {
    _hideTimer?.cancel();
    if (widget.preview) return;
    _hideTimer = Timer(delay, () {
      if (mounted) setState(() => _stickVisible = false);
    });
  }

  PlayerPreferences get _preferences =>
      (widget.preferences ??
              PreferencesScope.maybeOf(context)?.value ??
              const PlayerPreferences())
          .copyWith(
            mirrorControls: widget.mirrored,
            tapToHold: widget.tapToHold,
          );

  void _change(VoidCallback action) {
    action();
    widget.onChanged();
    if (mounted) setState(() {});
  }

  void _reset() {
    _hideTimer?.cancel();
    _stickVisible = widget.preview;
    widget.input.clear();
    _base = _origin = null;
    _knob = Offset.zero;
    _actionPointer = null;
  }

  @override
  void didUpdateWidget(ThumbControls oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.input != widget.input) oldWidget.input.clear();
    if (oldWidget.mirrored != widget.mirrored ||
        oldWidget.tapToHold != widget.tapToHold ||
        oldWidget.climbing != widget.climbing) {
      _reset();
    }
  }

  @override
  void dispose() {
    _hideTimer?.cancel();
    widget.input.clear();
    super.dispose();
  }

  void _actionToggle() => _change(() {
    if (widget.onAction != null) {
      widget.onAction!();
      return;
    }
    if (widget.input.jumpHeld) {
      widget.input.pointerUp(-3);
    } else {
      widget.input.actionDown(-3);
      if (!widget.tapToHold) widget.input.pointerUp(-3);
    }
  });

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, c) {
      final p = _preferences;
      final size = Size(c.maxWidth, c.maxHeight);
      if (_size != null &&
          (_size != size || _previous?.encode() != p.encode())) {
        _reset();
      }
      _size = size;
      _previous = p;
      final layout = ControlLayout(size, p);
      final radius = layout.stickDiameter / 2;
      final base = layout.clamp(
        _base ?? layout.restingStick,
        layout.movementRegion,
        radius,
      );
      final movement = layout.movementRegion;
      final latched = widget.tapToHold && _origin == null
          ? Offset(
                  widget.input.leftHeld
                      ? -1
                      : widget.input.rightHeld
                      ? 1
                      : 0,
                  widget.input.climbIntent,
                ) *
                (radius * .48)
          : _knob;

      Widget direction(String name, double x, double y, IconData icon) =>
          Semantics(
            label: name,
            button: true,
            toggled: x == -1
                ? widget.input.leftHeld
                : x == 1
                ? widget.input.rightHeld
                : widget.input.climbIntent == y,
            onTap: () => _change(() => widget.input.toggleDirection(x, y)),
            child: ExcludeSemantics(
              child: Icon(
                icon,
                size: radius * .28,
                color: PaperPalette.ink.withValues(alpha: .7),
              ),
            ),
          );
      return Stack(
        children: [
          Positioned.fromRect(
            rect: movement,
            child: Semantics(
              label: 'Movement joystick',
              customSemanticsActions: {
                const CustomSemanticsAction(label: 'Move left'): () =>
                    _change(() => widget.input.toggleDirection(-1, 0)),
                const CustomSemanticsAction(label: 'Move right'): () =>
                    _change(() => widget.input.toggleDirection(1, 0)),
                const CustomSemanticsAction(label: 'Stop moving'): () =>
                    _change(() => widget.input.toggleDirection(0, 0)),
                if (widget.climbing) ...{
                  const CustomSemanticsAction(label: 'Climb up'): () =>
                      _change(() => widget.input.toggleDirection(0, -1)),
                  const CustomSemanticsAction(label: 'Climb down'): () =>
                      _change(() => widget.input.toggleDirection(0, 1)),
                },
              },
              child: Listener(
                behavior: HitTestBehavior.opaque,
                onPointerDown: (e) {
                  if (!widget.input.stickDown(e.pointer)) return;
                  _hideTimer?.cancel();
                  _stickVisible = true;
                  _initialHorizontal = widget.input.leftHeld
                      ? -1
                      : widget.input.rightHeld
                      ? 1
                      : 0;
                  _initialClimb = widget.input.climbIntent;
                  _moved = false;
                  _origin = e.localPosition + movement.topLeft;
                  _base = layout.clamp(_origin!, movement, radius);
                  _knob = Offset.zero;
                  _change(() {});
                },
                onPointerMove: (e) {
                  if (widget.input.stickPointer != e.pointer ||
                      _origin == null) {
                    return;
                  }
                  final delta = e.localPosition + movement.topLeft - _origin!;
                  if (delta.distance > radius * .12) _moved = true;
                  final travel = radius * .48;
                  final limited = delta.distance > travel
                      ? delta / delta.distance * travel
                      : delta;
                  _knob =
                      layout.clamp(_base! + limited, movement, radius * .32) -
                      _base!;
                  _change(
                    () => widget.input.stickMove(
                      e.pointer,
                      delta.dx,
                      delta.dy,
                      radius: radius,
                      climbing: widget.climbing,
                      latched: widget.tapToHold,
                    ),
                  );
                },
                onPointerUp: (e) {
                  if (widget.input.stickPointer != e.pointer) return;
                  _change(() {
                    if (widget.tapToHold &&
                        (!_moved ||
                            (_initialHorizontal ==
                                    (widget.input.leftHeld
                                        ? -1
                                        : widget.input.rightHeld
                                        ? 1
                                        : 0) &&
                                _initialClimb == widget.input.climbIntent))) {
                      widget.input.toggleDirection(0, 0);
                    }
                    widget.input.stickUp(e.pointer, latched: widget.tapToHold);
                    _origin = null;
                    _knob = Offset.zero;
                  });
                  _fadeStick();
                },
                onPointerCancel: (e) {
                  if (widget.input.stickPointer != e.pointer) return;
                  _change(() {
                    widget.input.stickUp(e.pointer);
                    _origin = null;
                    _knob = Offset.zero;
                  });
                  _fadeStick();
                },
                child: const SizedBox.expand(),
              ),
            ),
          ),
          Positioned(
            left: base.dx - radius,
            top: base.dy - radius,
            width: radius * 2,
            height: radius * 2,
            child: IgnorePointer(
              child: AnimatedOpacity(
                key: const ValueKey('movement-stick-visibility'),
                opacity: widget.preview || _stickVisible ? 1 : 0,
                duration: _stickVisible
                    ? Duration.zero
                    : const Duration(milliseconds: 550),
                child: DecoratedBox(
                  key: const ValueKey('movement-stick'),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: PaperPalette.paper.withValues(
                      alpha: p.joystickOpacity,
                    ),
                    border: Border.all(
                      color: PaperPalette.ink.withValues(alpha: .65),
                      width: 1.5,
                    ),
                  ),
                  child: Stack(
                    children: [
                      Align(
                        alignment: Alignment.centerLeft,
                        child: direction(
                          'Move left',
                          -1,
                          0,
                          Icons.chevron_left,
                        ),
                      ),
                      Align(
                        alignment: Alignment.centerRight,
                        child: direction(
                          'Move right',
                          1,
                          0,
                          Icons.chevron_right,
                        ),
                      ),
                      if (widget.climbing) ...[
                        Align(
                          alignment: Alignment.topCenter,
                          child: direction(
                            'Climb up',
                            0,
                            -1,
                            Icons.expand_less,
                          ),
                        ),
                        Align(
                          alignment: Alignment.bottomCenter,
                          child: direction(
                            'Climb down',
                            0,
                            1,
                            Icons.expand_more,
                          ),
                        ),
                      ],
                      Center(
                        child: Transform.translate(
                          offset: latched,
                          child: Container(
                            width: radius * .64,
                            height: radius * .64,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: PaperPalette.ink.withValues(
                                alpha: p.joystickOpacity,
                              ),
                              border: Border.all(
                                color: PaperPalette.paper,
                                width: 1.5,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          Positioned.fromRect(
            rect: layout.actionRect,
            child: Semantics(
              label: widget.actionLabel,
              button: true,
              toggled: widget.tapToHold && widget.onAction == null
                  ? widget.input.jumpHeld
                  : null,
              onTap: _actionToggle,
              child: Listener(
                behavior: HitTestBehavior.opaque,
                onPointerDown: (e) {
                  if (_actionPointer != null) return;
                  _actionPointer = e.pointer;
                  _change(() {
                    if (widget.onAction != null) {
                      widget.onAction!();
                    } else if (widget.tapToHold) {
                      if (widget.input.jumpHeld) {
                        widget.input.pointerUp(-3);
                      } else {
                        widget.input.actionDown(-3);
                      }
                    } else {
                      widget.input.actionDown(e.pointer);
                    }
                  });
                },
                onPointerUp: (e) {
                  if (_actionPointer != e.pointer) return;
                  _actionPointer = null;
                  if (!widget.tapToHold) {
                    _change(() => widget.input.pointerUp(e.pointer));
                  }
                },
                onPointerCancel: (e) {
                  if (_actionPointer != e.pointer) return;
                  _actionPointer = null;
                  _change(() {
                    widget.input.pointerCancel(e.pointer);
                    widget.input.pointerCancel(-3);
                  });
                },
                child: ExcludeSemantics(
                  child: DecoratedBox(
                    key: const ValueKey('action-circle'),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color:
                          (widget.input.jumpHeld
                                  ? PaperPalette.light
                                  : PaperPalette.paper)
                              .withValues(alpha: p.actionOpacity),
                      border: Border.all(
                        color: PaperPalette.ink.withValues(alpha: .65),
                        width: 1.5,
                      ),
                    ),
                    child: Center(
                      child: Icon(
                        widget.actionIcon,
                        size: (layout.actionDiameter * .34).clamp(20, 36),
                        color: PaperPalette.ink,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      );
    },
  );
}
