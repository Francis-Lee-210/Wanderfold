import 'dart:ui' show ViewFocusEvent, ViewFocusState;

import 'package:flame/game.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'flame/movement_test_game.dart';
import 'input/keyboard_input_adapter.dart';
import 'input/player_input_aggregator.dart';
import 'input/touch_input_adapter.dart';
import 'movement/player_kinematic_state.dart';

class MovementTestRoomScreen extends StatefulWidget {
  const MovementTestRoomScreen({super.key});

  @override
  State<MovementTestRoomScreen> createState() => _MovementTestRoomScreenState();
}

class _MovementTestRoomScreenState extends State<MovementTestRoomScreen>
    with WidgetsBindingObserver {
  final _keyboard = KeyboardInputAdapter();
  final _touch = TouchInputAdapter();
  late final MovementTestGame _game;
  var _showHud = true;
  var _disposing = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _game = MovementTestGame(
      inputProvider: () => PlayerInputAggregator.merge([
        _keyboard.takeFrame(),
        _touch.takeFrame(),
      ]),
      onInputClear: _clearAdapters,
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _game.clearInput();
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.viewId == View.of(context).viewId &&
        event.state == ViewFocusState.unfocused) {
      _game.clearInput();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _disposing = true;
    _game.clearInput();
    super.dispose();
  }

  void _clearAdapters() {
    final hadTouch = _touch.leftHeld || _touch.rightHeld || _touch.jumpHeld;
    _keyboard.clear();
    _touch.clear();
    if (hadTouch && mounted && !_disposing) setState(() {});
  }

  KeyEventResult _onKeyEvent(FocusNode node, KeyEvent event) {
    // A repeat from a key held across pause must not become a fresh press.
    final isDown = event is KeyDownEvent;
    if (isDown || event is KeyUpEvent) {
      _keyboard.handleKey(event.logicalKey, isDown: isDown);
      if (_keyboard.takeResetRequest()) {
        _game.resetRoom();
      }
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    assert(kDebugMode, 'MovementTestRoomScreen is debug-only.');
    return Scaffold(
      backgroundColor: Colors.black,
      body: Focus(
        autofocus: true,
        onKeyEvent: _onKeyEvent,
        onFocusChange: (focused) {
          if (!focused) _game.clearInput();
        },
        child: Stack(
          fit: StackFit.expand,
          children: [
            // Render to the physical edges; only interaction stays inset.
            GameWidget(game: _game, autofocus: false),
            SafeArea(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final width = constraints.maxWidth;
                  return Stack(
                    fit: StackFit.expand,
                    children: [
                      Listener(
                        behavior: HitTestBehavior.opaque,
                        onPointerDown: (event) => setState(
                          () => _touch.pointerDown(
                            event.pointer,
                            localX: event.localPosition.dx,
                            safeWidth: width,
                          ),
                        ),
                        onPointerMove: (event) => setState(
                          () => _touch.pointerMove(
                            event.pointer,
                            // The adapter uses horizontal zones; leaving the SafeArea
                            // vertically is equivalent to leaving those zones sideways.
                            localX:
                                event.localPosition.dy >= 0 &&
                                    event.localPosition.dy <
                                        constraints.maxHeight
                                ? event.localPosition.dx
                                : -1,
                            safeWidth: width,
                          ),
                        ),
                        onPointerUp: (event) =>
                            setState(() => _touch.pointerUp(event.pointer)),
                        onPointerCancel: (event) =>
                            setState(() => _touch.pointerCancel(event.pointer)),
                        child: const SizedBox.expand(),
                      ),
                      _TouchControls(
                        leftHeld: _touch.leftHeld,
                        rightHeld: _touch.rightHeld,
                        jumpHeld: _touch.jumpHeld,
                      ),
                      Positioned(
                        left: 12,
                        top: 8,
                        child: Row(
                          children: [
                            IconButton.filledTonal(
                              tooltip: 'Exit test room',
                              onPressed: () => Navigator.of(context).pop(),
                              icon: const Icon(Icons.arrow_back),
                            ),
                            const SizedBox(width: 8),
                            const Text(
                              'MOVEMENT TEST ROOM',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1.4,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Positioned(
                        right: 12,
                        top: 8,
                        child: IconButton.filledTonal(
                          tooltip: 'Toggle debug HUD',
                          onPressed: () => setState(() => _showHud = !_showHud),
                          icon: const Icon(Icons.monitor_heart_outlined),
                        ),
                      ),
                      if (_showHud)
                        Positioned(
                          right: 12,
                          top: 64,
                          child: ValueListenableBuilder<PlayerKinematicState>(
                            valueListenable: _game.stateNotifier,
                            builder: (context, state, child) => _DebugHud(
                              state: state,
                              horizontal: _game.lastInput.horizontal,
                            ),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TouchControls extends StatelessWidget {
  const _TouchControls({
    required this.leftHeld,
    required this.rightHeld,
    required this.jumpHeld,
  });

  final bool leftHeld;
  final bool rightHeld;
  final bool jumpHeld;

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Row(
      children: [
        Expanded(
          flex: 2,
          child: Row(
            children: [
              Expanded(
                child: _ControlGlyph(icon: Icons.arrow_left, active: leftHeld),
              ),
              Expanded(
                child: _ControlGlyph(
                  icon: Icons.arrow_right,
                  active: rightHeld,
                ),
              ),
            ],
          ),
        ),
        Expanded(
          flex: 3,
          child: _ControlGlyph(
            icon: Icons.keyboard_arrow_up,
            label: 'JUMP',
            active: jumpHeld,
          ),
        ),
      ],
    ),
  );
}

class _ControlGlyph extends StatelessWidget {
  const _ControlGlyph({required this.icon, required this.active, this.label});

  final IconData icon;
  final String? label;
  final bool active;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.bottomCenter,
    child: Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: active ? 0.4 : 0.16),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.white30),
        ),
        child: label == null
            ? Icon(
                icon,
                color: active ? Colors.white : Colors.white70,
                size: 34,
              )
            : Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    icon,
                    color: active ? Colors.white : Colors.white70,
                    size: 30,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    label!,
                    style: TextStyle(
                      color: active ? Colors.white : Colors.white70,
                    ),
                  ),
                ],
              ),
      ),
    ),
  );
}

class _DebugHud extends StatelessWidget {
  const _DebugHud({required this.state, required this.horizontal});

  final PlayerKinematicState state;
  final double horizontal;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: const Color(0xDD0F172A),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Padding(
      padding: const EdgeInsets.all(10),
      child: DefaultTextStyle(
        style: const TextStyle(
          color: Colors.white,
          fontFamily: 'monospace',
          fontSize: 11,
        ),
        child: Text(
          'pos ${state.x.toStringAsFixed(1)}, ${state.y.toStringAsFixed(1)}\n'
          'vel ${state.velocityX.toStringAsFixed(1)}, ${state.velocityY.toStringAsFixed(1)}\n'
          'grounded ${state.grounded}  input ${horizontal.toStringAsFixed(0)}\n'
          'coyote ${(state.coyoteTimeRemaining * 1000).toStringAsFixed(0)} ms\n'
          'buffer ${(state.jumpBufferTimeRemaining * 1000).toStringAsFixed(0)} ms\n'
          'step ${state.stepCount}',
        ),
      ),
    ),
  );
}
