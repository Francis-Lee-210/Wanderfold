import 'dart:convert';

enum ControlSize { compact, standard, large }

enum DefaultStationInput { equivalent, native }

/// Device preferences, independent of map identity and versioned world rules.
class PlayerPreferences {
  const PlayerPreferences({
    this.tapToHold = false,
    this.controlSize = ControlSize.standard,
    this.controlInset = 0,
    this.controlLift = 0,
    this.mirrorControls = false,
    this.reducedMotion = false,
    this.motionSensitivity = 100,
    this.defaultStationInput = DefaultStationInput.equivalent,
    this.haptics = true,
    this.volume = 70,
    this.music = true,
    this.soundEffects = true,
  });
  final bool tapToHold, mirrorControls, reducedMotion, haptics;
  final bool music, soundEffects;
  final int volume;
  final ControlSize controlSize;
  final int controlInset, controlLift, motionSensitivity;
  final DefaultStationInput defaultStationInput;
  double get controlHeight => switch (controlSize) {
    ControlSize.compact => 64,
    ControlSize.standard => 76,
    ControlSize.large => 88,
  };

  PlayerPreferences copyWith({
    bool? tapToHold,
    ControlSize? controlSize,
    int? controlInset,
    int? controlLift,
    bool? mirrorControls,
    bool? reducedMotion,
    int? motionSensitivity,
    DefaultStationInput? defaultStationInput,
    bool? haptics,
    int? volume,
    bool? music,
    bool? soundEffects,
  }) => PlayerPreferences(
    tapToHold: tapToHold ?? this.tapToHold,
    controlSize: controlSize ?? this.controlSize,
    controlInset: controlInset ?? this.controlInset,
    controlLift: controlLift ?? this.controlLift,
    mirrorControls: mirrorControls ?? this.mirrorControls,
    reducedMotion: reducedMotion ?? this.reducedMotion,
    motionSensitivity: motionSensitivity ?? this.motionSensitivity,
    defaultStationInput: defaultStationInput ?? this.defaultStationInput,
    haptics: haptics ?? this.haptics,
    volume: volume ?? this.volume,
    music: music ?? this.music,
    soundEffects: soundEffects ?? this.soundEffects,
  );

  Map<String, Object> toJson() => {
    'schemaVersion': 2,
    'tapToHold': tapToHold,
    'controlSize': controlSize.name,
    'controlInset': controlInset,
    'controlLift': controlLift,
    'mirrorControls': mirrorControls,
    'reducedMotion': reducedMotion,
    'motionSensitivity': motionSensitivity,
    'defaultStationInput': defaultStationInput.name,
    'haptics': haptics,
    'volume': volume,
    'music': music,
    'soundEffects': soundEffects,
  };

  static const maxBytes = 2048;
  String encode() {
    final text = jsonEncode(toJson());
    PlayerPreferences.decode(text);
    return text;
  }

  factory PlayerPreferences.decode(String text) {
    const invalid = FormatException('Unsupported player preferences.');
    if (utf8.encode(text).length > maxBytes) throw invalid;
    final row = jsonDecode(text);
    final legacy = row is Map && row['schemaVersion'] == 1;
    final keys = const PlayerPreferences().toJson().keys.where(
      (key) => !legacy || !['volume', 'music', 'soundEffects'].contains(key),
    );
    if (row is! Map ||
        row.length != keys.length ||
        keys.any((key) => !row.containsKey(key)) ||
        ![1, 2].contains(row['schemaVersion'])) {
      throw invalid;
    }
    bool flag(String key) {
      if (row[key] is! bool) throw invalid;
      return row[key] as bool;
    }

    int number(String key, int min, int max, int step) {
      final value = row[key];
      if (value is! int ||
          value < min ||
          value > max ||
          (value - min) % step != 0) {
        throw invalid;
      }
      return value;
    }

    T choice<T extends Enum>(String key, List<T> values) => values.firstWhere(
      (value) => value.name == row[key],
      orElse: () => throw invalid,
    );
    return PlayerPreferences(
      tapToHold: flag('tapToHold'),
      controlSize: choice('controlSize', ControlSize.values),
      controlInset: number('controlInset', 0, 32, 8),
      controlLift: number('controlLift', 0, 24, 8),
      mirrorControls: flag('mirrorControls'),
      reducedMotion: flag('reducedMotion'),
      motionSensitivity: number('motionSensitivity', 50, 200, 25),
      defaultStationInput: choice(
        'defaultStationInput',
        DefaultStationInput.values,
      ),
      haptics: flag('haptics'),
      volume: legacy ? 70 : number('volume', 0, 100, 1),
      music: legacy ? true : flag('music'),
      soundEffects: legacy ? true : flag('soundEffects'),
    );
  }
}
