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

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _game = MovementTestGame(
      inputProvider: () => PlayerInputAggregator.merge([
        _keyboard.takeFrame(),
        _touch.takeFrame(),
      ]),
      onInputClear: _clearInput,
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _clearInput();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _clearInput();
    super.dispose();
  }

  void _clearInput() {
    _keyboard.clear();
    _touch.clear();
  }

  KeyEventResult _onKeyEvent(FocusNode node, KeyEvent event) {
    final isDown = event is KeyDownEvent || event is KeyRepeatEvent;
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
      backgroundColor: const Color(0xFF172235),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            return Focus(
              autofocus: true,
              onKeyEvent: _onKeyEvent,
              onFocusChange: (focused) {
                if (!focused) _clearInput();
              },
              child: Listener(
                behavior: HitTestBehavior.opaque,
                onPointerDown: (event) => _touch.pointerDown(
                  event.pointer,
                  localX: event.localPosition.dx,
                  safeWidth: width,
                ),
                onPointerMove: (event) => _touch.pointerMove(
                  event.pointer,
                  localX: event.localPosition.dx,
                  safeWidth: width,
                ),
                onPointerUp: (event) => _touch.pointerUp(event.pointer),
                onPointerCancel: (event) => _touch.pointerCancel(event.pointer),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    GameWidget(game: _game),
                    const _TouchControls(),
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
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _TouchControls extends StatelessWidget {
  const _TouchControls();

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Row(
      children: [
        Expanded(
          flex: 2,
          child: Row(
            children: const [
              Expanded(child: _ControlGlyph(icon: Icons.arrow_left)),
              Expanded(child: _ControlGlyph(icon: Icons.arrow_right)),
            ],
          ),
        ),
        const Expanded(
          flex: 3,
          child: _ControlGlyph(icon: Icons.keyboard_arrow_up, label: 'JUMP'),
        ),
      ],
    ),
  );
}

class _ControlGlyph extends StatelessWidget {
  const _ControlGlyph({required this.icon, this.label});

  final IconData icon;
  final String? label;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.bottomCenter,
    child: Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.16),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.white30),
        ),
        child: label == null
            ? Icon(icon, color: Colors.white70, size: 34)
            : Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, color: Colors.white70, size: 30),
                  const SizedBox(width: 4),
                  Text(label!, style: const TextStyle(color: Colors.white70)),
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
