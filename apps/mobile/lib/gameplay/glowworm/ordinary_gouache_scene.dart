import 'dart:ui';

import 'package:flutter/services.dart';

import '../../levels/level_document_v2.dart';
import '../alpine/alpine_module_cache.dart';
import '../alpine/alpine_scene.dart';
import '../round_door/round_door_map_scene.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import 'gouache_assets.dart';
import 'gouache_scene.dart';
import 'gouache_shared_mechanisms.dart';

bool isOrdinaryGouachePack(LevelDocumentV2 document) => const {
  'glowworm-gouache-v1',
  'alpine-gouache-v1',
  'round-door-gouache-v1',
}.contains(document.assetPackId);

Future<GouacheAssets> loadOrdinaryGouacheAssets(
  LevelDocumentV2 document, {
  AssetBundle? bundle,
  int? maxDecodeWidth,
}) => GouacheAssets.load(
  bundle: bundle,
  root: document.assetPackId == 'alpine-gouache-v1'
      ? 'assets/art/alpine'
      : document.assetPackId == 'round-door-gouache-v1'
      ? 'assets/art/round-door'
      : 'assets/art/glowworm',
  assetIds: document.assetPackId == 'round-door-gouache-v1'
      ? roundDoorMapAssetIds
      : null,
  spriteIds: sharedGouacheSpriteIds(document),
  chapterCues: true,
  maxDecodeWidth: maxDecodeWidth,
  extraRoot: document.alpineBackground == null
      ? null
      : 'assets/art/alpine-mountain-modules',
);

/// Ordinary game and diagnostic station use one pack/scene selection. A
/// transaction override is presentation-only; the live world stays unchanged.
void paintOrdinaryGouacheScene(
  Canvas canvas,
  Size size,
  GouacheAssets assets,
  LevelSimulation world, {
  bool reducedMotion = false,
  MechanismSimulation? mechanismPreview,
  Rect? viewport,
  String? activeTargetId,
  AlpineModuleCache? modules,
}) {
  final document = world.mechanisms!.level;
  if (document.assetPackId == 'alpine-gouache-v1') {
    AlpineScene(
      assets: assets,
      world: world,
      reducedMotion: reducedMotion,
      modules: modules,
      mechanismPreview: mechanismPreview,
      viewport: viewport,
      activeTargetId: activeTargetId,
    ).paint(canvas, size);
  } else if (document.assetPackId == 'round-door-gouache-v1') {
    RoundDoorMapScene(
      assets: assets,
      world: world,
      reducedMotion: reducedMotion,
      mechanismPreview: mechanismPreview,
      viewport: viewport,
      activeTargetId: activeTargetId,
    ).paint(canvas, size);
  } else {
    GouacheScene(
      assets: assets,
      world: world,
      reducedMotion: reducedMotion,
      outdoor: ordinaryCaveOutdoors(document),
      time: world.elapsedSeconds,
      mechanismPreview: mechanismPreview,
      viewport: viewport,
      activeTargetId: activeTargetId,
    ).paint(canvas, size);
  }
}
