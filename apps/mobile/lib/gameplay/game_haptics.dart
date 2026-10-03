import 'dart:async';

import 'package:flutter/services.dart';

import 'world/level_simulation.dart';

enum HapticStrength { soft, light, medium, heavy }

/// Presentation feedback only. Platform presets supply strength, while the
/// pulse spacing distinguishes success, impact and death without new physics.
class GameHaptics {
  GameHaptics({Future<void> Function(HapticStrength)? emit, this.onPulse})
    : _emit = emit ?? _platform;
  final Future<void> Function(HapticStrength) _emit;
  final void Function()? onPulse;
  final _timers = <Timer>[];
  bool _enabled = true;
  int _generation = 0;
  set enabled(bool value) {
    _enabled = value;
    if (!value) cancel();
  }

  static Future<void> _platform(HapticStrength strength) => switch (strength) {
    HapticStrength.soft => HapticFeedback.selectionClick(),
    HapticStrength.light => HapticFeedback.lightImpact(),
    HapticStrength.medium => HapticFeedback.mediumImpact(),
    HapticStrength.heavy => HapticFeedback.heavyImpact(),
  };
  void cancel() {
    ++_generation;
    for (final timer in _timers) {
      timer.cancel();
    }
    _timers.clear();
  }

  void events(List<LevelEvent> events) {
    if (!_enabled || events.isEmpty) return;
    if (events.contains(LevelEvent.died)) {
      _pattern([
        (0, HapticStrength.heavy),
        (100, HapticStrength.heavy),
        (230, HapticStrength.heavy),
      ]);
    } else if (events.contains(LevelEvent.completed)) {
      _pattern([(0, HapticStrength.heavy)]);
    } else if (events.contains(LevelEvent.checkpoint)) {
      _pattern([(0, HapticStrength.medium), (140, HapticStrength.light)]);
    } else if (events.contains(LevelEvent.mechanismActivated) ||
        events.contains(LevelEvent.gateOpened)) {
      _pattern([(0, HapticStrength.medium)]);
    } else if (events.contains(LevelEvent.landed)) {
      _pattern([(0, HapticStrength.light)]);
    } else if (events.contains(LevelEvent.jumped)) {
      _pattern([(0, HapticStrength.soft)]);
    }
  }

  void interact() => _pattern([(0, HapticStrength.light)]);
  void _pattern(List<(int, HapticStrength)> pulses) {
    if (!_enabled) return;
    cancel();
    final generation = _generation;
    for (final (delay, strength) in pulses) {
      void pulse() {
        if (_enabled && generation == _generation) {
          onPulse?.call();
          unawaited(_emit(strength).catchError((Object _) {}));
        }
      }

      if (delay == 0) {
        pulse();
      } else {
        _timers.add(Timer(Duration(milliseconds: delay), pulse));
      }
    }
  }
}
