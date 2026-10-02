import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';
import 'input/touch_input_adapter.dart';

/// Two thumb clusters with an inert centre. Pointer roles stay in the input
/// adapter, so sliding a movement finger cannot accidentally become a jump.
class ThumbControls extends StatelessWidget {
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
  });

  static const edgeInset = 12.0;
  static const bottomInset = 8.0;
  final TouchInputAdapter input;
  final VoidCallback onChanged;
  final ValueChanged<String> onToggle;
  final bool tapToHold, mirrored;
  final String actionLabel;
  final IconData actionIcon;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      const gap = 8.0;
      final size = math.min(
        constraints.maxHeight,
        math.max(0.0, (constraints.maxWidth - gap - 32) / 3),
      );
      final top = (constraints.maxHeight - size) / 2;
      final pairWidth = size * 2 + gap;
      final pairLeft = mirrored ? constraints.maxWidth - pairWidth : 0.0;
      final jumpLeft = mirrored ? 0.0 : constraints.maxWidth - size;
      double inputX(Offset point) {
        if (point.dy < top || point.dy >= top + size) return -1;
        final x = point.dx;
        if (x >= pairLeft && x < pairLeft + size) return 10;
        if (x >= pairLeft + size + gap && x < pairLeft + pairWidth) return 30;
        if (x >= jumpLeft && x < jumpLeft + size) return 70;
        return -1;
      }

      void change(VoidCallback action) {
        action();
        onChanged();
      }

      final movement = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _button('LEFT', Icons.arrow_back, input.leftHeld, size),
          const SizedBox(width: gap),
          _button('RIGHT', Icons.arrow_forward, input.rightHeld, size),
        ],
      );
      final jump = onAction == null
          ? _button(actionLabel, actionIcon, input.jumpHeld, size)
          : TouchActionButton(
              label: actionLabel,
              icon: actionIcon,
              held: false,
              size: size,
              tapToHold: false,
              momentary: true,
              onToggle: onAction!,
            );
      return Listener(
        behavior: HitTestBehavior.deferToChild,
        onPointerDown: tapToHold
            ? null
            : (event) {
                final x = inputX(event.localPosition);
                if (x < 0) return;
                if (x == 70 && onAction != null) return;
                change(
                  () => input.pointerDown(
                    event.pointer,
                    localX: x,
                    safeWidth: 100,
                  ),
                );
              },
        onPointerMove: tapToHold
            ? null
            : (event) => change(
                () => input.pointerMove(
                  event.pointer,
                  localX: inputX(event.localPosition),
                  safeWidth: 100,
                ),
              ),
        onPointerUp: tapToHold
            ? null
            : (event) => change(() => input.pointerUp(event.pointer)),
        onPointerCancel: tapToHold
            ? null
            : (event) => change(() => input.pointerCancel(event.pointer)),
        child: Row(
          children: [
            mirrored ? jump : movement,
            const Spacer(),
            mirrored ? movement : jump,
          ],
        ),
      );
    },
  );

  Widget _button(String label, IconData icon, bool held, double size) =>
      TouchActionButton(
        label: label,
        icon: icon,
        held: held,
        size: size,
        tapToHold: tapToHold,
        onToggle: () => onToggle(label),
      );
}

/// Shared touch appearance for ground and contextual climbing actions.
class TouchActionButton extends StatelessWidget {
  const TouchActionButton({
    super.key,
    required this.label,
    required this.icon,
    required this.held,
    required this.size,
    required this.tapToHold,
    required this.onToggle,
    this.momentary = false,
  });
  final String label;
  final IconData icon;
  final bool held, tapToHold;
  final bool momentary;
  final double size;
  final VoidCallback onToggle;
  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: size,
    child: Semantics(
      label: tapToHold && !momentary
          ? '$label · ${held ? 'tap to release' : 'tap to hold'}'
          : label,
      button: tapToHold || momentary,
      enabled: tapToHold || momentary ? true : null,
      toggled: tapToHold && !momentary ? held : null,
      onTap: tapToHold || momentary ? onToggle : null,
      excludeSemantics: true,
      child: GestureDetector(
        excludeFromSemantics: true,
        onTap: tapToHold || momentary ? onToggle : null,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: (held ? PaperPalette.light : PaperPalette.paper).withValues(
              alpha: held ? .95 : .76,
            ),
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: PaperPalette.ink.withValues(alpha: held ? .7 : .3),
              width: 1.5,
            ),
            boxShadow: const [
              BoxShadow(color: Color(0x18223C42), offset: Offset(0, 3)),
            ],
          ),
          child: Padding(
            padding: const EdgeInsets.all(6),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, size: 28, color: PaperPalette.ink),
                  const SizedBox(height: 2),
                  Text(
                    label,
                    style: const TextStyle(
                      color: PaperPalette.ink,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      letterSpacing: .7,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
