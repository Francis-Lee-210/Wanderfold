import 'dart:convert';

import '../../mobile/lib/gameplay/input/equivalent_world_input.dart';
import '../../mobile/lib/gameplay/input/world_input_frame.dart';
import '../../mobile/lib/gameplay/world/transport_motion.dart';
import '../../mobile/lib/gameplay/movement/player_input_frame.dart';
import '../../mobile/lib/gameplay/world/compass_bridge.dart';
import '../../mobile/lib/gameplay/world/flame_mechanics.dart';
import '../../mobile/lib/gameplay/world/level_simulation.dart';
import '../../mobile/lib/gameplay/world/mechanism_simulation.dart';
import '../../mobile/lib/levels/component_catalogue.dart';
import '../../mobile/lib/levels/level_document_v2.dart';

/// Browser transport and input ownership around the production Dart runtime.
/// Physics, geometry, mechanism rules and station transactions stay in Mobile.
/// This module owns no DOM, storage, network, camera or native sensor access.
class DesktopPlaytestEngine {
  DesktopPlaytestEngine(LevelDocumentV2 document)
    : simulation = LevelSimulation.fromV2(document),
      _worldInput = EquivalentWorldInput(
        document.channels.map((channel) => channel.source),
      ) {
    _needsFreshInputIds.addAll(_movingIds);
  }

  factory DesktopPlaytestEngine.parse(String documentJson) =>
      DesktopPlaytestEngine(LevelDocumentV2.parse(jsonDecode(documentJson)));

  final LevelSimulation simulation;
  final EquivalentWorldInput _worldInput;
  MechanismStation? _station;
  EquivalentWorldInput? _stationInput;
  bool _stationPulsed = false;
  bool _disposed = false;
  String? _transportId;
  ChannelSource? _transportSource;
  String? _controlledTransportId;
  Set<String> _eligibleMovingIds = {};
  final Set<String> _needsFreshInputIds = {};
  Iterable<String> get _movingIds => simulation.mechanisms!.level.entities
      .where((entity) => entity.movingMarkedShore)
      .map((entity) => entity.id);

  ChannelSource _sourceOf(MechanismView view) => simulation
      .mechanisms!
      .level
      .channels
      .firstWhere((channel) => channel.id == view.entity.binding)
      .source;

  void _syncMovingEligibility() {
    final eligible = simulation.eligibleMovingIds;
    _needsFreshInputIds.addAll(_eligibleMovingIds.difference(eligible));
    _eligibleMovingIds = eligible;
  }

  void _armMovingSource(ChannelSource source) {
    _syncMovingEligibility();
    _needsFreshInputIds.removeWhere(
      (id) =>
          _eligibleMovingIds.contains(id) &&
          _sourceOf(simulation.mechanisms!.view(id)) == source,
    );
  }

  MechanismView? get _controlledTransport {
    final ridden = simulation.riddenTransport;
    if (ridden != null) {
      _controlledTransportId = ridden.entity.id;
      return ridden;
    }
    if (_controlledTransportId case final id?) {
      if (_eligibleMovingIds.contains(id))
        return simulation.mechanisms!.view(id);
    }
    final candidates =
        _eligibleMovingIds
            .where(
              (id) => isRideableTransport(
                simulation.mechanisms!.view(id).entity.kind,
              ),
            )
            .toList()
          ..sort();
    _controlledTransportId = candidates.firstOrNull;
    return _controlledTransportId == null
        ? null
        : simulation.mechanisms!.view(_controlledTransportId!);
  }

  EquivalentWorldInput get _input => _stationInput ?? _worldInput;

  /// The same confirmation gate used by the mobile equivalent station UI.
  /// Transaction validity alone is not completion of a discrete puzzle.
  bool get _stationReady {
    final station = _station;
    if (station == null) return false;
    return switch (station.view.entity.kind) {
      ComponentKind.railPlatform ||
      ComponentKind.windField ||
      ComponentKind.pressureLift => true,
      ComponentKind.resonanceSwitch => _stationPulsed,
      _ => station.view.active,
    };
  }

  Map<String, Object?> invoke(Map<String, Object?> command) {
    if (_disposed) throw StateError('This desktop playtest is closed.');
    _syncMovingEligibility();
    switch (command['type']) {
      case 'state':
        break;
      case 'step':
      case 'advance':
        final steps = command['type'] == 'step'
            ? 1
            : _integer(command['steps'], 'steps');
        if (steps < 1 || steps > 8) {
          throw ArgumentError('Advance requires 1 to 8 fixed steps.');
        }
        final movement = _movement(command['movement']);
        final inputs = command['inputs'];
        if (inputs != null) {
          if (inputs is! List || inputs.length > ChannelSource.values.length) {
            throw ArgumentError('Invalid equivalent input list.');
          }
          for (final value in inputs) {
            _setInput(_record(value), enableByDefault: true, userAction: false);
          }
        }
        final climb = command['climbIntent'] ?? 0;
        if (climb is! num || !climb.isFinite || climb < -1 || climb > 1) {
          throw ArgumentError('Invalid climbing intent.');
        }
        _advance(steps, movement, climb.toDouble());
      case 'input':
        _setInput(command);
      case 'transport':
        _setTransport(command);
      case 'pause':
        final paused = _boolean(command['paused'], 'paused');
        _cancelStation();
        _clearInput();
        simulation.setPaused(paused);
      case 'restart':
        _cancelStation();
        _clearInput();
        simulation.restart();
      case 'station':
        final id = command['id'];
        if (id is! String) throw ArgumentError('Station id is required.');
        if (_station != null) {
          throw StateError('Close the current station first.');
        }
        if (!simulation.nearbyStations.contains(id)) {
          throw StateError('Stand on solid ground inside the marked station.');
        }
        _clearInput();
        simulation.setPaused(true);
        final station = simulation.beginStation(id);
        final input = EquivalentWorldInput([station.source]);
        if (station.source == ChannelSource.heading) {
          input.setValue(
            station.source,
            (compassTarget(station.view.entity) + 500) % 1000,
          );
        }
        input.setEnabled(station.source, true);
        _station = station;
        _stationInput = input;
        _stationPulsed = false;
      case 'confirm':
        final station = _station;
        if (station == null || !station.canConfirm || !_stationReady) {
          throw StateError('Finish the station interaction before keeping it.');
        }
        station.confirm();
        _cancelStation();
        _clearInput();
        simulation.setPaused(false);
      case 'cancel':
        _cancelStation();
        _clearInput();
        simulation.setPaused(false);
      case 'dispose':
        _cancelStation();
        _clearInput();
        simulation.setPaused(true);
        _disposed = true;
      default:
        throw ArgumentError('Unknown desktop playtest command.');
    }
    return snapshot();
  }

  void _advance(int steps, PlayerInputFrame movement, double climbIntent) {
    var pending = movement;
    for (var index = 0; index < steps; index++) {
      final station = _station;
      if (station != null) {
        station.step(_stationInput!.takeFrame(station.tick + 1));
        if (station.view.entity.kind == ComponentKind.resonanceSwitch &&
            station.view.active) {
          _stationPulsed = true;
        }
        continue;
      }
      if (simulation.paused || simulation.phase == LevelPhase.completed) break;
      _syncTransport();
      _syncMovingEligibility();
      final frame = _worldInput.takeFrame(simulation.ticks + 1);
      final events = simulation.step(
        pending,
        worldInput: WorldInputFrame(
          frame.samples,
          targets: frame.targets,
          excludedEntityIds: _needsFreshInputIds,
        ),
        climbIntent: climbIntent,
      );
      pending = PlayerInputFrame(
        horizontal: pending.horizontal,
        jumpHeld: pending.jumpHeld,
      );
      if (events.contains(LevelEvent.died) ||
          events.contains(LevelEvent.respawned) ||
          events.contains(LevelEvent.completed)) {
        _clearInput();
        simulation.clearInput();
        pending = PlayerInputFrame.idle;
        climbIntent = 0;
      }
      _syncTransport();
      _syncMovingEligibility();
    }
  }

  void _syncTransport() {
    final actual = simulation.riddenTransport;
    final ridden = actual?.entity.movingMarkedShore == true ? null : actual;
    if (simulation.paused || ridden?.entity.id != _transportId) {
      _clearTransport();
    }
    if (simulation.paused || ridden == null || _transportId != null) return;
    _transportId = ridden.entity.id;
    final source = _sourceOf(ridden);
    _transportSource = source;
    // The visible live control starts centred on every boarding. No previous
    // slider value or held button can silently depart a newly boarded vehicle.
    _worldInput.setValue(source, 0);
    _worldInput.setEnabled(source, true);
  }

  void _setTransport(Map<String, Object?> command) {
    final id = command['id'];
    if (id is! String) throw ArgumentError('Vehicle id is required.');
    final view = simulation.mechanisms!.view(id);
    if (view.entity.movingMarkedShore) {
      if (!isRideableTransport(view.entity.kind)) {
        throw ArgumentError(
          'Use the matching sensor channel for this platform.',
        );
      }
      if (command['value'] == null) {
        _needsFreshInputIds.add(id);
        return;
      }
      if (simulation.paused || simulation.phase != LevelPhase.playing) return;
      final value = _integer(command['value'], 'value');
      if (value < -1000 || value > 1000)
        throw ArgumentError('Vehicle tilt must be between -1000 and 1000.');
      if (!_eligibleMovingIds.contains(id)) {
        if (value == 0) {
          _needsFreshInputIds.add(id);
          return;
        }
        throw StateError('Move inside this vehicle’s moving Marked shore.');
      }
      final source = _sourceOf(view);
      _worldInput.setValue(source, value);
      _worldInput.setEnabled(source, true);
      if (command['fresh'] == null || _boolean(command['fresh'], 'fresh'))
        _armMovingSource(source);
      _controlledTransportId = id;
      return;
    }
    if (command['value'] == null) {
      if (_transportId == id) _clearTransport();
      return;
    }
    if (simulation.paused || simulation.phase != LevelPhase.playing) {
      _clearTransport();
      return;
    }
    final value = _integer(command['value'], 'value');
    if (value < -1000 || value > 1000)
      throw ArgumentError('Vehicle tilt must be between -1000 and 1000.');
    final ridden = simulation.riddenTransport;
    if (ridden == null || ridden.entity.id != id) {
      if (value == 0) {
        if (_transportId == id) _clearTransport();
        return;
      }
      throw StateError('Stand on this vehicle before using its live controls.');
    }
    _syncTransport();
    _worldInput.setValue(_transportSource!, value);
    _worldInput.setEnabled(_transportSource!, true);
  }

  void _clearTransport() {
    final source = _transportSource;
    if (source != null) {
      _worldInput.setValue(source, 0);
      _worldInput.setEnabled(source, false);
    }
    _transportId = null;
    _transportSource = null;
  }

  void _setInput(
    Map<String, Object?> command, {
    bool enableByDefault = false,
    bool userAction = true,
  }) {
    final name = command['source'];
    if (name is! String) throw ArgumentError('Input source is required.');
    final source = ChannelSource.values.byName(name);
    final input = _input;
    if (!input.sources.contains(source)) {
      throw ArgumentError('This input source is not used here.');
    }
    final value = command['value'] == null
        ? null
        : _integer(command['value'], 'value');
    final enabled = command['enabled'] == null
        ? (enableByDefault ? true : input.enabled(source))
        : _boolean(command['enabled'], 'enabled');
    final pulse = command['pulse'] == null
        ? false
        : _boolean(command['pulse'], 'pulse');
    if (pulse && !input.isPulse(source)) {
      throw ArgumentError('This channel does not accept pulses.');
    }
    if (value != null) input.setValue(source, value);
    input.setEnabled(source, enabled);
    if (pulse) input.pulse(source);
    if (_station == null) {
      if (!enabled) {
        _needsFreshInputIds.addAll(
          _movingIds.where(
            (id) => _sourceOf(simulation.mechanisms!.view(id)) == source,
          ),
        );
      } else if (userAction &&
          (command['fresh'] == null || _boolean(command['fresh'], 'fresh'))) {
        _armMovingSource(source);
      }
    }
  }

  void _clearInput() {
    _clearTransport();
    _worldInput.clear();
    _stationInput?.clear();
    _needsFreshInputIds.addAll(_movingIds);
    _controlledTransportId = null;
  }

  void _cancelStation() {
    _station?.cancel();
    _stationInput?.clear();
    _station = null;
    _stationInput = null;
    _stationPulsed = false;
  }

  Map<String, Object?> snapshot() {
    final player = simulation.player;
    final station = _station;
    final mechanisms = station?.preview ?? simulation.mechanisms!;
    final input = _input;
    final ridden = simulation.riddenTransport;
    _syncMovingEligibility();
    final controlled = _controlledTransport;
    Map<String, Object?>? transportSnapshot(MechanismView? view) {
      if (view == null) return null;
      final source = _sourceOf(view);
      return {
        'id': view.entity.id,
        'kind': view.entity.kind.name,
        'source': source.name,
        'docked': view.docked,
        'departureReady': view.departureReady,
        'reboardRequired': view.reboardRequired,
        'enabled':
            _worldInput.enabled(source) &&
            !_needsFreshInputIds.contains(view.entity.id),
        'value': _worldInput.value(source),
      };
    }

    return {
      'phase': simulation.phase.name,
      'paused': simulation.paused,
      'tick': simulation.ticks,
      'fixedStep': simulation.tuning.fixedStep,
      'elapsedSeconds': simulation.elapsedSeconds,
      'attempts': simulation.attempts,
      'deaths': simulation.deaths,
      'player': {
        'x': player.x,
        'y': player.y,
        'velocityX': player.velocityX,
        'velocityY': player.velocityY,
        'grounded': player.grounded,
      },
      'checkpoints': [
        for (
          var index = 0;
          index < simulation.geometry.checkpoints.length;
          index++
        )
          if (simulation.isCheckpointVisited(index)) index,
      ],
      'flames': [
        for (final f in simulation.flames?.views ?? const <FlameView>[])
          {
            'id': f.entity.id,
            'phase': f.phase.name,
            'progress': f.progress,
            'bounds': {
              'left': f.bounds.left,
              'top': f.bounds.top,
              'right': f.bounds.right,
              'bottom': f.bounds.bottom,
            },
          },
      ],
      'alpine': simulation.alpine == null
          ? null
          : {
              'climbing': simulation.alpine!.climbing,
              'resisting': simulation.alpine!.resisting,
              'ropeTaut': simulation.alpine!.ropeTaut,
              'hammerSeconds': simulation.alpine!.hammerSeconds,
              'confirmed': simulation.alpine!.confirmed.toList()..sort(),
              'storm': simulation.alpine!.storm?.id,
              'anchor': simulation.alpine!.anchor == null
                  ? null
                  : {
                      'x': (simulation.alpine!.anchor!.x + .5) * 32,
                      'y': (simulation.alpine!.anchor!.y + .5) * 32,
                    },
              'hazards': [
                for (final h in simulation.alpine!.hazards)
                  {
                    'id': h.entity.id,
                    'phase': h.phase.name,
                    'front': h.front == null
                        ? null
                        : {
                            'left': h.front!.left,
                            'top': h.front!.top,
                            'right': h.front!.right,
                            'bottom': h.front!.bottom,
                          },
                  },
              ],
            },
      'cavern': simulation.cavern == null
          ? null
          : {
              'sliding': simulation.cavern!.sliding,
              'facing': simulation.cavern!.facing,
              'lampSeconds': simulation.cavern!.lampSeconds,
              'lampRadius': simulation.cavern!.lampRadius,
              'cracks': {
                for (final e in simulation.cavern!.of(
                  ComponentKind.crumblingLedge,
                ))
                  e.id: simulation.cavern!.crackFraction(e),
              },
              'swarms': [
                for (final s in simulation.cavern!.swarms)
                  {
                    'x': s.x,
                    'y': s.y,
                    'radius': s.radius,
                    'remaining': s.remaining,
                  },
              ],
            },
      'mechanisms': [
        for (final view in mechanisms.views)
          {
            'id': view.entity.id,
            'x': view.x,
            'y': view.y,
            'active': view.active,
            'enabled': view.enabled,
            'progress': view.progress,
            'blocked': view.blocked,
            'seed': view.seed,
            'windStrength': view.windStrength,
            'inputValue': view.inputValue,
            'remainingMs': view.remainingMs,
            'beats': view.beats,
            'beatAgeMs': view.beatAgeMs,
            'materialized': view.materialized,
            'foldProgress': view.foldProgress,
            'locked': view.locked,
            'bridgeAngle': view.bridgeAngle,
            'lockedAgeMs': view.lockedAgeMs,
            'docked': view.docked,
            'departureReady': view.departureReady,
            'reboardRequired': view.reboardRequired,
            'activationBounds': view.activationBounds == null
                ? null
                : {
                    'x': view.activationBounds!.left,
                    'y': view.activationBounds!.top,
                    'width':
                        view.activationBounds!.right -
                        view.activationBounds!.left,
                    'height':
                        view.activationBounds!.bottom -
                        view.activationBounds!.top,
                  },
          },
      ],
      'nearbyStations': simulation.nearbyStations,
      'eligibleMovingIds': _eligibleMovingIds.toList()..sort(),
      'needsFreshInputIds': _needsFreshInputIds.toList()..sort(),
      'riddenTransport': transportSnapshot(ridden),
      'controlledTransport': transportSnapshot(controlled),
      'station': station == null
          ? null
          : {
              'id': station.entityId,
              'source': station.source.name,
              'tick': station.tick,
              'canConfirm': station.canConfirm && _stationReady,
              'ready': _stationReady,
            },
      'inputs': [
        for (final source in input.sources)
          {
            'source': source.name,
            'enabled': input.enabled(source),
            'value': input.value(source),
          },
      ],
    };
  }

  static PlayerInputFrame _movement(Object? value) {
    if (value == null) return PlayerInputFrame.idle;
    final data = _record(value);
    final horizontal = data['horizontal'] ?? 0;
    if (horizontal is! num ||
        !horizontal.isFinite ||
        horizontal < -1 ||
        horizontal > 1) {
      throw ArgumentError('Movement direction must be between -1 and 1.');
    }
    bool flag(String key) =>
        data[key] == null ? false : _boolean(data[key], key);
    return PlayerInputFrame(
      horizontal: horizontal.toDouble(),
      jumpPressed: flag('jumpPressed'),
      jumpHeld: flag('jumpHeld'),
      jumpReleased: flag('jumpReleased'),
    );
  }

  static Map<String, Object?> _record(Object? value) {
    if (value is! Map<String, Object?>) {
      throw ArgumentError('Command must be a JSON object.');
    }
    return value;
  }

  static int _integer(Object? value, String name) {
    if (value is! num || !value.isFinite || value != value.roundToDouble()) {
      throw ArgumentError('$name must be a finite integer.');
    }
    return value.toInt();
  }

  static bool _boolean(Object? value, String name) {
    if (value is! bool) throw ArgumentError('$name must be a boolean.');
    return value;
  }
}
