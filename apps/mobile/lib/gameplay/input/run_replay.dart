import 'dart:convert';

import '../../levels/component_catalogue.dart';
import '../../levels/level_document_v2.dart';
import '../movement/player_input_frame.dart';
import '../world/mechanism_simulation.dart';
import 'world_input_frame.dart';

/// Immutable fixed-step intentions. Contains no positions or world snapshots.
/// Each step holds its values for its duration; omitted world channels are disabled.
class RunReplay {
  RunReplay._(
    this.schemaVersion,
    this.contentHash,
    this._steps,
    this.totalTicks,
  );
  static const maxBytes = 512 * 1024;
  static const maxTicks = 72000;
  static const tickHz = 120;
  static const rulesVersion = MechanismStation.rulesVersion;
  final int schemaVersion;
  final String contentHash;
  final List<_Step> _steps;
  final int totalTicks;

  factory RunReplay.parse(String text, {required LevelDocumentV2 level}) {
    Never invalid(String message) => throw FormatException(message);
    if (text.length > maxBytes || utf8.encode(text).length > maxBytes) {
      invalid('Run replay exceeds 512 KiB.');
    }
    Map<String, dynamic> object(Object? value, Set<String> keys) {
      if (value is! Map<String, dynamic> ||
          value.keys.toSet().difference(keys).isNotEmpty ||
          keys.difference(value.keys.toSet()).isNotEmpty) {
        invalid('Run replay has missing or unknown fields.');
      }
      return value;
    }

    final root = object(jsonDecode(text), {
      'schemaVersion',
      'contentHash',
      'rulesVersion',
      'tickHz',
      'steps',
    });
    if (root['schemaVersion'] is! int ||
        root['tickHz'] is! int ||
        !const {1, 2}.contains(root['schemaVersion']) ||
        root['rulesVersion'] != rulesVersion ||
        root['tickHz'] != tickHz) {
      invalid('Unsupported run replay version or tick rate.');
    }
    final version = root['schemaVersion'] as int;
    if (root['contentHash'] != level.contentHash) {
      invalid('This replay belongs to a different map snapshot.');
    }
    final rows = root['steps'];
    if (rows is! List || rows.isEmpty || rows.length > 4096) {
      invalid('Run replay needs 1 to 4096 steps.');
    }
    final sources = {
      for (final channel in level.channels) channel.source.name: channel.source,
    };
    final entities = {for (final entity in level.entities) entity.id: entity};
    final channels = {
      for (final channel in level.channels) channel.id: channel,
    };
    var end = 0;
    final steps = <_Step>[];
    for (final raw in rows) {
      final row = object(raw, {
        'ticks',
        'horizontal',
        'jump',
        'world',
        if (version == 2) 'worldTargets',
      });
      final ticks = row['ticks'],
          horizontal = row['horizontal'],
          jump = row['jump'];
      if (ticks is! int ||
          ticks < 1 ||
          ticks > maxTicks ||
          horizontal is! int ||
          horizontal < -1 ||
          horizontal > 1 ||
          jump is! bool) {
        invalid('Invalid duration or movement intention.');
      }
      end += ticks;
      if (end > maxTicks) invalid('Run replay exceeds ten minutes.');
      final rawWorld = row['world'];
      if (rawWorld is! Map<String, dynamic> ||
          rawWorld.length > sources.length) {
        invalid('Invalid derived world inputs.');
      }
      final world = <ChannelSource, int>{};
      for (final entry in rawWorld.entries) {
        final source = sources[entry.key];
        if (source == null) {
          invalid('Replay uses a channel absent from this map.');
        }
        final metadata = ComponentCatalogue.standard.channels[source]!;
        final value = entry.value;
        if (value is! int ||
            value < (metadata['min'] as int) ||
            value > (metadata['max'] as int)) {
          invalid('Replay value is outside its normalized range.');
        }
        if (metadata['signal'] == 'pulse' && value == 1 && ticks != 1) {
          invalid('A pulse must occupy exactly one replay tick.');
        }
        world[source] = value;
      }
      final targets = <ChannelSource, String>{};
      if (version == 2) {
        final rawTargets = row['worldTargets'];
        if (rawTargets is! Map<String, dynamic> ||
            rawTargets.keys
                .toSet()
                .difference(rawWorld.keys.toSet())
                .isNotEmpty ||
            rawWorld.keys
                .toSet()
                .difference(rawTargets.keys.toSet())
                .isNotEmpty) {
          invalid(
            'Replay targets must name exactly the sampled world sources.',
          );
        }
        for (final entry in rawTargets.entries) {
          final source = sources[entry.key]!;
          final id = entry.value;
          final entity = id is String ? entities[id] : null;
          if (entity == null || channels[entity.binding]?.source != source) {
            invalid('Replay target must exist and bind the sampled source.');
          }
          targets[source] = id as String;
        }
      }
      steps.add(
        _Step(
          end,
          horizontal,
          jump,
          Map.unmodifiable(world),
          Map.unmodifiable(targets),
        ),
      );
    }
    return RunReplay._(
      version,
      level.contentHash,
      List.unmodifiable(steps),
      end,
    );
  }

  _Step? _at(int tick) {
    if (tick < 1 || tick > totalTicks) return null;
    var low = 0, high = _steps.length - 1;
    while (low < high) {
      final middle = (low + high) ~/ 2;
      if (_steps[middle].end < tick) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return _steps[low];
  }

  /// One-based simulation tick. Reading again never consumes an edge or pulse.
  RunReplayFrame frame(int tick) {
    if (tick < 1) throw ArgumentError.value(tick, 'tick');
    final now = _at(tick), before = _at(tick - 1);
    final held = now?.jump ?? false;
    return RunReplayFrame(
      PlayerInputFrame(
        horizontal: (now?.horizontal ?? 0).toDouble(),
        jumpHeld: held,
        jumpPressed: held && !(before?.jump ?? false),
        jumpReleased: !held && (before?.jump ?? false),
      ),
      WorldInputFrame({
        for (final entry
            in now?.world.entries ?? <MapEntry<ChannelSource, int>>[])
          entry.key: WorldSample(
            value: entry.value,
            tick: tick,
            sequence: tick,
            origin: WorldInputOrigin.replay,
          ),
      }, targets: now?.targets ?? const {}),
    );
  }
}

class RunReplayFrame {
  const RunReplayFrame(this.movement, this.world);
  final PlayerInputFrame movement;
  final WorldInputFrame world;
}

class _Step {
  const _Step(this.end, this.horizontal, this.jump, this.world, this.targets);
  final int end, horizontal;
  final bool jump;
  final Map<ChannelSource, int> world;
  final Map<ChannelSource, String> targets;
}
