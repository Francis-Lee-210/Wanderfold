import 'dart:convert';

import 'generated/component_catalogue_data.dart';
import 'level_json.dart';

enum ComponentKind {
  playerSpawn,
  goal,
  checkpoint,
  spikeUp,
  spikeDown,
  spikeLeft,
  spikeRight,
  gate,
  railPlatform,
  ferryPlatform,
  tiltElevator,
  windField,
  stabilityBridge,
  resonanceSwitch,
  prismWheel,
  prismBridge,
  compassBeacon,
  compassBridge,
  echoBellows,
  rhythmLock,
  pitchBloom,
  // Legacy wire identity only; this mechanism is retired.
  colourLens,
  // Legacy wire identity only; this mechanism is retired.
  shadowGate,
  proximityWard,
  ambientBloom,
  pressureLift,
  regionStar,
  quietCrystal,
  foldingBridge,
  slope,
  slideZone,
  headlamp,
  lightSwarm,
  glowThread,
  sideCurrent,
  crumblingLedge,
  lowArch,
  fixedLamp,
  rockfall,
  avalanche,
  blizzard,
  climbWall,
  piton,
  fallZone,
  flameVent,
}

enum ChannelSource {
  tiltX,
  tiltY,
  motionPulse,
  stability,
  relativeRotation,
  heading,
  audioLevel,
  audioPulse,
  pitch,
  // Legacy wire identity only; no gameplay capture or processing.
  cameraHue,
  // Legacy wire identity only; no gameplay capture or processing.
  cameraLuminance,
  proximityRelease,
  ambientLux,
  pressure,
  regionSeed,
}

class ComponentDefinition {
  ComponentDefinition(this.kind, this.data);
  final ComponentKind kind;
  final Map<String, Object?> data;
  List<int> get supportedVersions =>
      (data['supportedVersions']! as List).cast<int>();
  int get version => data['version']! as int;
  String get label => data['label']! as String;
  String get terrain => data['terrain']! as String;
  String get occupancy => data['occupancy']! as String;
  String get track => data['track']! as String;
  List<int> get width => (data['width']! as List).cast<int>();
  List<int> get height => (data['height']! as List).cast<int>();
  List<ChannelSource> get sources => (data['sources']! as List)
      .map((source) => ChannelSource.values.byName(source as String))
      .toList(growable: false);
  Map<String, Object?> get parameters =>
      data['parameters']! as Map<String, Object?>;
  Map<String, Object?> parametersForVersion(int version) =>
      (data['parametersByVersion'] as Map<String, Object?>?)?[version
              .toString()]
          as Map<String, Object?>? ??
      parameters;
  Map<String, Object?> defaultsForVersion(int version) => {
    for (final entry in parametersForVersion(version).entries)
      entry.key: (entry.value! as Map)['default'],
  };
  Map<String, Object?> get inputs => data['inputs']! as Map<String, Object?>;
  Map<String, Object?> get outputs => data['outputs']! as Map<String, Object?>;
  Map<String, Object?> get defaults => {
    for (final entry in parameters.entries)
      entry.key: (entry.value! as Map)['default'],
  };
}

/// These definitions only validate authoring data. Runtime factories must be
/// registered independently and tested before snapshot execution is allowed.
class ComponentCatalogue {
  ComponentCatalogue._(this.data) {
    components = Map.unmodifiable({
      for (final entry in (data['components']! as Map<String, Object?>).entries)
        ComponentKind.values.byName(entry.key): ComponentDefinition(
          ComponentKind.values.byName(entry.key),
          entry.value! as Map<String, Object?>,
        ),
    });
    channels = Map.unmodifiable({
      for (final entry in (data['channels']! as Map<String, Object?>).entries)
        ChannelSource.values.byName(entry.key):
            entry.value! as Map<String, Object?>,
    });
  }
  static final standard = ComponentCatalogue._(
    freezeLevelJson(jsonDecode(componentCatalogueJson))!
        as Map<String, Object?>,
  );
  final Map<String, Object?> data;
  late final Map<ComponentKind, ComponentDefinition> components;
  late final Map<ChannelSource, Map<String, Object?>> channels;
  String get rulesVersion => data['rulesVersion']! as String;
  List<String> get assetPacks => (data['assetPacks']! as List).cast<String>();
  List<String> get decorationKinds =>
      (data['decorationKinds']! as List).cast<String>();
  int limit(String key) => (data['limits']! as Map)[key] as int;
}

Map<String, Object?> componentDefaults(ComponentKind kind, [int? version]) {
  final definition = ComponentCatalogue.standard.components[kind]!;
  return definition.defaultsForVersion(version ?? definition.version);
}
