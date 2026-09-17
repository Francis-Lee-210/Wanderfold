import 'dart:convert';

import '../../levels/component_catalogue.dart';
import 'world_input_frame.dart';

/// A bounded, map/implementation-bound recording of normalized world input.
/// No movement trajectory, raw sensor/media data or permission operation.
class WorldInputReplay {
  WorldInputReplay._(
    this.mapHash,
    this.entityId,
    this.rulesVersion,
    this.sources,
    this._frames,
    this.endReason,
  );

  static const maxTicks = 7200; // 60 seconds at the game's 120 Hz fixed step.
  static const maxSamples = 20000;
  static const maxBytes = 2 * 1024 * 1024;
  final String mapHash, entityId, rulesVersion, endReason;
  final List<ChannelSource> sources;
  final List<List<List<Object>>> _frames;
  int get durationTicks => _frames.length;
  Set<WorldInputOrigin> get recordedOrigins => {
    for (final frame in _frames)
      for (final row in frame) WorldInputOrigin.values.byName(row[8] as String),
  };

  String encode() => jsonEncode({
    'version': 1,
    'mapHash': mapHash,
    'entityId': entityId,
    'rulesVersion': rulesVersion,
    'channels': sources.map((s) => s.name).toList(),
    'endReason': endReason,
    'frames': _frames,
  });

  factory WorldInputReplay.decode(
    String text, {
    required String mapHash,
    required String entityId,
    required String rulesVersion,
  }) {
    if (text.length > maxBytes || utf8.encode(text).length > maxBytes) {
      throw const FormatException('Replay exceeds its byte budget');
    }
    var depth = 0;
    var quoted = false;
    var escaped = false;
    for (final code in text.codeUnits) {
      if (quoted) {
        if (escaped) {
          escaped = false;
        } else if (code == 92) {
          escaped = true;
        } else if (code == 34) {
          quoted = false;
        }
      } else if (code == 34) {
        quoted = true;
      } else if (code == 91 || code == 123) {
        if (++depth > 4) {
          throw const FormatException('Replay nesting exceeds its schema');
        }
      } else if (code == 93 || code == 125) {
        if (--depth < 0) throw const FormatException('Unbalanced replay JSON');
      }
    }
    final data = jsonDecode(text);
    const keys = {
      'version',
      'mapHash',
      'entityId',
      'rulesVersion',
      'channels',
      'endReason',
      'frames',
    };
    if (data is! Map ||
        data.length != keys.length ||
        !keys.containsAll(data.keys) ||
        data['version'] is! int ||
        data['version'] != 1 ||
        data['mapHash'] != mapHash ||
        data['entityId'] != entityId ||
        data['rulesVersion'] != rulesVersion ||
        !{
          'manual',
          'durationLimit',
          'sampleLimit',
        }.contains(data['endReason'])) {
      throw const FormatException(
        'Replay format or level context does not match',
      );
    }
    _checkContext(mapHash, entityId, rulesVersion);
    final channels = data['channels'];
    if (channels is! List ||
        channels.isEmpty ||
        channels.length > ChannelSource.values.length ||
        channels.toSet().length != channels.length ||
        channels.any(
          (c) => c is! String || !ChannelSource.values.any((s) => s.name == c),
        )) {
      throw const FormatException('Invalid replay channels');
    }
    final sources = List<ChannelSource>.unmodifiable(
      channels.map((c) => ChannelSource.values.byName(c as String)),
    );
    final frames = data['frames'];
    if (frames is! List || frames.isEmpty || frames.length > maxTicks) {
      throw const FormatException('Invalid replay duration');
    }
    var total = 0;
    final checked = <List<List<Object>>>[];
    for (final frame in frames) {
      if (frame is! List ||
          frame.length > sources.length ||
          (total += frame.length) > maxSamples) {
        throw const FormatException('Invalid replay sample budget');
      }
      final seen = <int>{};
      final rows = <List<Object>>[];
      for (final row in frame) {
        if (row is! List ||
            row.length != 9 ||
            row.take(7).any((v) => v is! int) ||
            row[0] < 0 ||
            row[0] >= sources.length ||
            !seen.add(row[0] as int) ||
            row[2] < 0 ||
            row[2] > WorldInputFrame.staleAfterTicks ||
            row[3] < 0 ||
            row[3] > 2147483647 ||
            row.skip(4).take(3).any((v) => v < 0 || v > 1000) ||
            !InputReadiness.values.any((s) => s.name == row[7]) ||
            !WorldInputOrigin.values.any((s) => s.name == row[8])) {
          throw const FormatException('Invalid replay sample');
        }
        final definition =
            ComponentCatalogue.standard.channels[sources[row[0] as int]]!;
        if (row[1] < definition['min'] || row[1] > definition['max']) {
          throw const FormatException('Replay value outside normalized range');
        }
        rows.add(List<Object>.unmodifiable(row));
      }
      checked.add(List.unmodifiable(rows));
    }
    return WorldInputReplay._(
      mapHash,
      entityId,
      rulesVersion,
      sources,
      List.unmodifiable(checked),
      data['endReason'] as String,
    );
  }

  WorldReplayPlayer play({required int startTick}) =>
      WorldReplayPlayer._(this, startTick);
}

class WorldReplayRecorder {
  WorldReplayRecorder({
    required this.mapHash,
    required this.entityId,
    required this.rulesVersion,
    required Iterable<ChannelSource> sources,
    required this.startTick,
  }) : sources = List.unmodifiable(sources.toSet()) {
    _checkContext(mapHash, entityId, rulesVersion);
    if (startTick < 0 || this.sources.isEmpty) {
      throw ArgumentError('Invalid replay start');
    }
  }
  final String mapHash, entityId, rulesVersion;
  final List<ChannelSource> sources;
  final int startTick;
  final _frames = <List<List<Object>>>[];
  var _sampleCount = 0;
  String? _endReason;
  bool get recording => _endReason == null;
  int get durationTicks => _frames.length;

  /// Every simulation tick must be supplied, including empty/calibration gaps.
  /// Already stale or future values are omitted; they cannot become usable later.
  bool add(int tick, WorldInputFrame input) {
    if (!recording) return false;
    if (tick != startTick + _frames.length) {
      throw ArgumentError('Replay ticks must be consecutive');
    }
    final rows = <List<Object>>[];
    for (var i = 0; i < sources.length; i++) {
      final sample = input.samples[sources[i]];
      if (sample == null ||
          sample.tick > tick ||
          tick - sample.tick > WorldInputFrame.staleAfterTicks) {
        continue;
      }
      if (sample.sequence > 2147483647) {
        throw ArgumentError('Replay sequence budget exceeded');
      }
      rows.add(
        List.unmodifiable([
          i,
          sample.value,
          tick - sample.tick,
          sample.sequence,
          sample.quality,
          sample.confidence,
          sample.saturation,
          sample.readiness.name,
          sample.origin.name,
        ]),
      );
    }
    if (_sampleCount + rows.length > WorldInputReplay.maxSamples) {
      _endReason = 'sampleLimit';
      return false;
    }
    _sampleCount += rows.length;
    _frames.add(List.unmodifiable(rows));
    if (_frames.length == WorldInputReplay.maxTicks) {
      _endReason = 'durationLimit';
    }
    return true;
  }

  WorldInputReplay finish() {
    if (_frames.isEmpty) throw StateError('No replay frames captured');
    _endReason ??= 'manual';
    return WorldInputReplay._(
      mapHash,
      entityId,
      rulesVersion,
      sources,
      List.unmodifiable(_frames),
      _endReason!,
    );
  }
}

class WorldReplayPlayer {
  WorldReplayPlayer._(this.clip, this.startTick) : _lastTick = startTick - 1 {
    if (startTick < WorldInputFrame.staleAfterTicks) {
      throw ArgumentError('Replay needs 60 ticks of timestamp headroom');
    }
  }
  final WorldInputReplay clip;
  final int startTick;
  int _lastTick;
  bool get finished => _lastTick >= startTick + clip.durationTicks - 1;

  WorldInputFrame takeFrame(int tick) {
    if (tick <= _lastTick) {
      throw ArgumentError('Replay playback ticks must advance');
    }
    _lastTick = tick;
    final offset = tick - startTick;
    if (offset < 0 || offset >= clip.durationTicks) {
      return WorldInputFrame.empty;
    }
    return WorldInputFrame({
      for (final row in clip._frames[offset])
        clip.sources[row[0] as int]: WorldSample(
          value: row[1] as int,
          tick: tick - (row[2] as int),
          sequence: row[3] as int,
          quality: row[4] as int,
          confidence: row[5] as int,
          saturation: row[6] as int,
          readiness: InputReadiness.values.byName(row[7] as String),
          origin: WorldInputOrigin.replay,
        ),
    });
  }
}

void _checkContext(String hash, String id, String rules) {
  if (!RegExp(r'^[0-9a-f]{64}$').hasMatch(hash) ||
      !RegExp(r'^[A-Za-z0-9_-]{1,64}$').hasMatch(id) ||
      !RegExp(r'^[A-Za-z0-9_.-]{1,64}$').hasMatch(rules)) {
    throw const FormatException('Invalid replay identity');
  }
}
