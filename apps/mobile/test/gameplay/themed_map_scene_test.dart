import 'dart:ui' as ui;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_module_cache.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/ordinary_gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_map_scene.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

Future<Uint8List> ordinaryPixels(GouacheAssets assets, V2Room room) async {
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder);
  final world = LevelSimulation.fromV2(room.level);
  if (room.level.assetPackId == 'glowworm-gouache-v1') {
    GouacheScene(
      assets: assets,
      world: world,
      outdoor: ordinaryCaveOutdoors(room.level),
    ).paint(canvas, const ui.Size(768, 432));
  } else {
    RoundDoorMapScene(
      assets: assets,
      world: world,
    ).paint(canvas, const ui.Size(768, 432));
  }
  final picture = recorder.endRecording();
  final image = await picture.toImage(768, 432);
  final bytes = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!
      .buffer
      .asUint8List();
  image.dispose();
  picture.dispose();
  return bytes;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'ordinary round-door gameplay retains visible old decoration layers',
    () async {
      final assets = await GouacheAssets.load(
        root: 'assets/art/round-door',
        assetIds: roundDoorMapAssetIds,
        maxDecodeWidth: 256,
        chapterCues: true,
      );
      addTearDown(assets.dispose);
      for (final layer in ['back', 'front']) {
        final room = V2Room();
        room.data['assetPackId'] = 'round-door-gouache-v1';
        room.data['themeId'] = 'round-door-pastoral';
        final baseline = await ordinaryPixels(assets, room);
        room.data['decorations'][layer][12 * 32 + 8] = 'star';
        final retained = await ordinaryPixels(assets, room);
        expect(
          retained,
          isNot(orderedEquals(baseline)),
          reason: '$layer decoration must remain visible',
        );
      }
    },
  );
  test(
    'ordinary cave goals and retained layers remain visible in both scenes',
    () async {
      final assets = await GouacheAssets.load(
        root: 'assets/art/glowworm',
        maxDecodeWidth: 256,
        chapterCues: true,
      );
      addTearDown(assets.dispose);
      for (final scene in ['glowworm-outdoor', 'glowworm-cave']) {
        final room = V2Room();
        room.data['assetPackId'] = 'glowworm-gouache-v1';
        room.data['themeId'] = scene;
        room.entity('exit')['x'] = 8;
        final firstGoal = await ordinaryPixels(assets, room);
        room.entity('exit')['x'] = 14;
        final movedGoal = await ordinaryPixels(assets, room);
        expect(
          movedGoal,
          isNot(orderedEquals(firstGoal)),
          reason: '$scene must draw the ordinary exit',
        );
        for (final layer in ['back', 'front']) {
          room.data['decorations'][layer][12 * 32 + 8] = 'star';
          final retained = await ordinaryPixels(assets, room);
          expect(
            retained,
            isNot(orderedEquals(movedGoal)),
            reason: '$scene $layer decoration must remain visible',
          );
          room.data['decorations'][layer][12 * 32 + 8] = 'none';
        }
      }
    },
  );
  test('explicit cave scenery is independent of headlamp placement and indoor empty maps render safely', () async {
    final assets = await GouacheAssets.load(
      root: 'assets/art/glowworm',
      maxDecodeWidth: 256,
      chapterCues: true,
    );
    addTearDown(assets.dispose);
    for (final indoor in [false, true]) {
      for (final lamp in [false, true]) {
        final room = V2Room();
        room.data['assetPackId'] = 'glowworm-gouache-v1';
        room.data['themeId'] = indoor ? 'glowworm-cave' : 'glowworm-outdoor';
        if (lamp) room.add(ComponentKind.headlamp, 'lamp', 0, 0);
        final world = LevelSimulation.fromV2(room.level);
        expect(ordinaryCaveOutdoors(room.level), !indoor);
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: world,
          outdoor: ordinaryCaveOutdoors(room.level),
        ).paint(ui.Canvas(recorder), const ui.Size(844, 390));
        final picture = recorder.endRecording();
        final image = await picture.toImage(844, 390);
        expect(image.width, 844);
        image.dispose();
        picture.dispose();
      }
    }
    final legacy = V2Room()..add(ComponentKind.headlamp, 'lamp', 0, 0);
    legacy.data['assetPackId'] = 'glowworm-gouache-v1';
    expect(ordinaryCaveOutdoors(legacy.level), false);
  });

  test('ordinary round-door maps render both scenes without official story ownership', () async {
    for (final theme in ['round-door-pastoral', 'round-door-volcanic']) {
      final room = V2Room();
      room.data['assetPackId'] = 'round-door-gouache-v1';
      room.data['themeId'] = theme;
      room.add(ComponentKind.gate, 'door', 12, 12);
      room.add(ComponentKind.spikeUp, 'spike', 26, 16);
      room.add(ComponentKind.rockfall, 'falling-rock', 20, 2);
      room.add(ComponentKind.flameVent, 'fire', 24, 13);
      room.add(ComponentKind.crumblingLedge, 'crumble', 22, 16);
      room.add(ComponentKind.checkpoint, 'rest', 12, 16);
      room.add(ComponentKind.foldingBridge, 'fold', 8, 14);
      room.add(ComponentKind.prismBridge, 'mirror-bridge', 16, 14);
      room.add(ComponentKind.tiltElevator, 'lift', 4, 12)['activation'] = {
        'x': 4,
        'y': 11,
        'width': 3,
        'height': 1,
      };
      final assets = await loadOrdinaryGouacheAssets(
        room.level,
        maxDecodeWidth: 256,
      );
      addTearDown(assets.dispose);
      expect(assets.images.keys, contains('cue-signs-v2'));
      final world = LevelSimulation.fromV2(room.level);
      for (var tick = 0; tick < 1200; tick++) {
        world.step(PlayerInputFrame.idle);
        if (world.flames!.views.single.phase == FlamePhase.active) break;
      }
      expect(world.flames!.views.single.phase, FlamePhase.active);
      final recorder = ui.PictureRecorder();
      RoundDoorMapScene(
        assets: assets,
        world: world,
      ).paint(ui.Canvas(recorder), const ui.Size(844, 390));
      final picture = recorder.endRecording();
      final image = await picture.toImage(844, 390);
      image.dispose();
      picture.dispose();
      expect(world.mechanisms!.level.contentHash, room.level.contentHash);
      expect(assets.images.keys, isNot(contains('hero-cloak-v1')));
      expect(assets.images.keys, isNot(contains('village-friends-v4')));
    }
  });

  test('ordinary alpine maps render every modular scene without official scenery or changed geometry', () async {
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine',
      maxDecodeWidth: 256,
      chapterCues: true,
      extraRoot: 'assets/art/alpine-mountain-modules',
    );
    addTearDown(assets.dispose);
    expect(assets.images.keys, contains('cue-signs-v2'));
    expect(assets.manifest['sprites'], contains('rain-top'));
    expect(assets.images.keys, isNot(contains('rain-top')));
    for (final theme in [
      'alpine-rain',
      'alpine-snow',
      'alpine-storm',
      'alpine-cliff',
    ]) {
      final room = V2Room();
      room.data['assetPackId'] = 'alpine-gouache-v1';
      room.data['themeId'] = theme;
      room.data['alpineBackground'] = 'mountain-modules-v1';
      final level = room.level;
      final world = LevelSimulation.fromV2(level);
      final modules = AlpineModuleCache(assets, level);
      addTearDown(modules.dispose);
      await modules.prepare(const ui.Rect.fromLTWH(0, 0, 1024, 576));
      expect(modules.imageCount, greaterThan(0));
      final recorder = ui.PictureRecorder();
      AlpineScene(
        assets: assets,
        world: world,
        modules: modules,
      ).paint(ui.Canvas(recorder), const ui.Size(844, 390));
      final picture = recorder.endRecording();
      final image = await picture.toImage(844, 390);
      image.dispose();
      picture.dispose();
      expect(world.mechanisms!.level.contentHash, level.contentHash);
      expect(world.geometry.width, 1024);
      expect(world.geometry.height, 576);
      modules.dispose();
    }
  });
}
