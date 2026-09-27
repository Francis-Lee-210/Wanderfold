import 'dart:math' as math;

import 'level_checkpoint.dart';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';

/// Boarding, deliberate departure and docking for the two rideable prefabs.
/// Distances follow the authored route; input directions follow the world.
class TransportMotion {
  TransportMotion(this.entity) {
    var distance = 0.0;
    stops.add(0);
    for (var i = 1; i < entity.track.length; i++) {
      final a = entity.track[i - 1], b = entity.track[i];
      distance += ((a.x - b.x).abs() + (a.y - b.y).abs()) * 32;
      if (!ferry || i == entity.track.length - 1) stops.add(distance);
    }
  }
  final LevelEntity entity;
  final List<double> stops = [];
  bool get ferry => entity.kind == ComponentKind.ferryPlatform;
  bool docked = true;
  bool departureReady = false;
  double _centredMs = 0;
  bool _needsReboard = false;
  bool _leftDeck = false;
  bool get reboardRequired => _needsReboard && !_leftDeck;

  TransportMotion clone() => TransportMotion(entity)
    ..docked = docked
    ..departureReady = departureReady
    .._centredMs = _centredMs
    .._needsReboard = _needsReboard
    .._leftDeck = _leftDeck;

  Map<String, Object?> checkpointData() => {
    'docked': docked,
    'needsReboard': _needsReboard,
    'leftDeck': _leftDeck,
  };

  void restoreSavedCheckpoint(Object? value) {
    final row = checkpointMap(value);
    if (row.length != 3) {
      throw const FormatException('Invalid transport checkpoint.');
    }
    docked = checkpointBool(row['docked']);
    _needsReboard = checkpointBool(row['needsReboard']);
    _leftDeck = checkpointBool(row['leftDeck']);
    clearInput();
  }

  void clearInput() {
    departureReady = false;
    _centredMs = 0;
  }

  double requestDelta({
    required double distance,
    required int? input,
    required bool riding,
    required bool ashore,
    required double seconds,
  }) {
    if (!riding) {
      if (ashore) _leftDeck = true;
      clearInput();
      return 0;
    }
    if (_needsReboard) {
      if (!_leftDeck) return 0;
      _needsReboard = false;
      _leftDeck = false;
    }
    if (input == null) {
      clearInput();
      return 0;
    }
    if (!departureReady) {
      _centredMs = input.abs() <= 120 ? _centredMs + seconds * 1000 : 0;
      departureReady = _centredMs + 1e-8 >= 180;
      return 0;
    }
    if (input.abs() < 220) return 0;
    final first = entity.track.first, last = entity.track.last;
    final axisSign = ferry ? (last.x - first.x).sign : -(last.y - first.y).sign;
    final requested =
        input / 1000 * axisSign * entity.integer('speed') * seconds;
    final ahead = stops.where(
      (stop) => requested > 0 ? stop > distance + 1e-8 : stop < distance - 1e-8,
    );
    if (ahead.isEmpty) return 0;
    final next = requested > 0
        ? ahead.reduce(math.min)
        : ahead.reduce(math.max);
    return requested.sign * math.min(requested.abs(), (next - distance).abs());
  }

  /// Called after collision sweeps, so a blocked move cannot create a docking
  /// event or release a dock that the player has not actually left.
  void moved(double before, double after) {
    if ((after - before).abs() < 1e-8) return;
    docked = stops.any((stop) => (stop - after).abs() < 1e-8);
    if (docked) {
      clearInput();
      _needsReboard = ferry;
      _leftDeck = false;
    }
  }
}

bool isRideableTransport(ComponentKind kind) =>
    kind == ComponentKind.ferryPlatform || kind == ComponentKind.tiltElevator;
