import 'dart:io';
import 'dart:convert';
import 'dart:typed_data' show BytesBuilder;
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/services.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_mechanisms.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_traversal_cues.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_shared_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_traversal_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/ordinary_gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../support/v2_room.dart';

const themes = {
  'glowworm-outdoor': 'glowworm-gouache-v1',
  'glowworm-cave': 'glowworm-gouache-v1',
  'alpine-rain': 'alpine-gouache-v1',
  'alpine-snow': 'alpine-gouache-v1',
  'alpine-storm': 'alpine-gouache-v1',
  'alpine-cliff': 'alpine-gouache-v1',
  'round-door-pastoral': 'round-door-gouache-v1',
  'round-door-volcanic': 'round-door-gouache-v1',
};

V2Room themed(String theme) {
  final room = V2Room();
  room.data['themeId'] = theme;
  room.data['assetPackId'] = themes[theme];
  return room;
}

Future<Uint8List> raster(
  void Function(ui.Canvas) paint, {
  ui.Rect view = const ui.Rect.fromLTWH(0, 0, 768, 576),
}) async {
  final recorder = ui.PictureRecorder();
  paint(ui.Canvas(recorder)..translate(-view.left, -view.top));
  final picture = recorder.endRecording();
  final image = await picture.toImage(view.width.ceil(), view.height.ceil());
  final bytes = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!
      .buffer
      .asUint8List();
  image.dispose();
  picture.dispose();
  return bytes;
}

Future<Uint8List> scene(
  GouacheAssets assets,
  LevelSimulation world, {
  MechanismSimulation? preview,
}) => raster((canvas) {
  paintOrdinaryGouacheScene(
    canvas,
    const ui.Size(1024, 576),
    assets,
    world,
    reducedMotion: true,
    mechanismPreview: preview,
    viewport: const ui.Rect.fromLTWH(0, 0, 1024, 576),
  );
}, view: const ui.Rect.fromLTWH(0, 0, 1024, 576));

Future<void> captureScene(
  String name,
  GouacheAssets assets,
  LevelSimulation world, {
  MechanismSimulation? preview,
}) async {
  await capturePainter(name, (canvas) {
    paintOrdinaryGouacheScene(
      canvas,
      const ui.Size(1024, 576),
      assets,
      world,
      reducedMotion: true,
      mechanismPreview: preview,
      viewport: const ui.Rect.fromLTWH(0, 0, 1024, 576),
    );
  });
}

Future<void> capturePainter(
  String name,
  void Function(ui.Canvas) paint, {
  ui.Size size = const ui.Size(1024, 576),
}) async {
  final dir = Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'];
  if (dir == null) return;
  await Directory(dir).create(recursive: true);
  final recorder = ui.PictureRecorder();
  paint(ui.Canvas(recorder));
  final picture = recorder.endRecording();
  final image = await picture.toImage(size.width.ceil(), size.height.ceil());
  final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
  await File('$dir/$name.png').writeAsBytes(bytes.buffer.asUint8List());
  image.dispose();
  picture.dispose();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    if (Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null) return;
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
    await (FontLoader('Roboto')..addFont(
          File('$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf')
              .readAsBytes()
              .then(ByteData.sublistView),
        ))
        .load();
  });

  for (final theme in themes.keys) {
    test('$theme paints all ten traversal kinds and defers unrelated new art', () async {
      final room = themed(theme)
        ..add(ComponentKind.flameVent, 'flame', 1, 14)
        ..add(ComponentKind.slideZone, 'slide', 1, 8)
        ..add(ComponentKind.compassBridge, 'compass', 14, 3)
        ..add(ComponentKind.fallZone, 'fall', 24, 8)
        ..add(ComponentKind.tiltElevator, 'lift', 8, 14)
        ..add(ComponentKind.ferryPlatform, 'ferry', 22, 4)
        ..add(ComponentKind.spikeUp, 'up', 14, 14)
        ..add(ComponentKind.spikeDown, 'down', 16, 14)
        ..add(ComponentKind.spikeLeft, 'left', 18, 14)
        ..add(ComponentKind.spikeRight, 'right', 20, 14);
      room.entity('ferry')['activation'] = {
        'x': 22,
        'y': 1,
        'width': 3,
        'height': 3,
      };
      room.entity('fall')
        ..['width'] = 8
        ..['height'] = 8;
      room.entity('slide')
        ..['definitionVersion'] = 2
        ..['height'] = 9
        ..['parameters'] = {'speed': 360, 'direction': 'both'};
      room.entity('lift')['activation'] = {
        'x': 8,
        'y': 12,
        'width': 3,
        'height': 2,
      };
      room.entity('compass')['activation'] = {
        'x': 14,
        'y': 3,
        'width': 3,
        'height': 3,
      };
      final world = LevelSimulation.fromV2(room.level);
      world.placeAtSafeSupport(x: world.player.x, feet: 544);
      final assets = await loadOrdinaryGouacheAssets(
        room.level,
        maxDecodeWidth:
            Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
            ? 128
            : null,
      );
      addTearDown(assets.dispose);
      expect(
        assets.images,
        contains(
          theme.startsWith('alpine-')
              ? 'universal-components-v2'
              : 'universal-components-v1',
        ),
      );
      expect(assets.images, contains('universal-flames-v1'));
      final names = sharedGouacheSpriteIds(room.level);
      expect(names, contains(sharedGouacheSprite(room.level, 'slide-hero')));
      for (final name in names) {
        expect(
          assets.images,
          contains(assets.manifest['sprites'][name]['asset']),
        );
      }
      final before = world.elapsedSeconds;
      expect(await scene(assets, world), isNotEmpty);
      expect(world.elapsedSeconds, before);
      expect(world.flames!.ticks, 0);
      await captureScene('$theme-universal', assets, world);
      final standing = await scene(assets, world);
      for (var tick = 1; tick <= 18; tick++) {
        world.step(
          PlayerInputFrame.idle,
          worldInput: WorldInputFrame(
            {
              ChannelSource.tiltX: WorldSample(
                value: tick <= 3 ? 0 : -700,
                tick: tick,
                origin: WorldInputOrigin.synthetic,
              ),
            },
            targets: {ChannelSource.tiltX: 'slide'},
          ),
        );
      }
      expect(
        world.cavern!.sliding,
        isTrue,
        reason:
            'ticks=${world.ticks}, owner=${world.cavern!.slideOwnerId}, player=${world.player.x},${world.player.y}, grounded=${world.player.grounded}, phase=${world.phase}',
      );
      expect(world.cavern!.slideDriveDirection, -1);
      final left = await scene(assets, world);
      expect(left, isNot(orderedEquals(standing)));
      await captureScene('$theme-slide-left', assets, world);
      world.cavern!.slideDriveDirection = 0;
      expect(
        await scene(assets, world),
        isNot(orderedEquals(left)),
        reason: 'A stopped owner retains the lowered traveller and removes drive feedback.',
      );
      await captureScene('$theme-slide-stopped', assets, world);
      for (var tick = 0; tick < 2400; tick++) {
        world.flames!.ticks = tick;
        if (world.flames!.views.single.phase == FlamePhase.active) break;
      }
      await captureScene('$theme-flame-active', assets, world);

      final older = themed(theme)
        ..add(ComponentKind.resonanceSwitch, 'old', 4, 14);
      final oldAssets = await loadOrdinaryGouacheAssets(
        older.level,
        maxDecodeWidth: 128,
      );
      expect(oldAssets.images, isNot(contains('universal-components-v1')));
      expect(oldAssets.images, isNot(contains('universal-components-v2')));
      expect(oldAssets.images, isNot(contains('universal-flames-v1')));
      expect(oldAssets.images, isNot(contains('ordinary-ferries-v1')));
      expect(
        sharedGouacheSpriteIds(older.level),
        isNot(contains(sharedGouacheSprite(older.level, 'ferry-left'))),
      );
      oldAssets.dispose();
    }, timeout: const Timeout(Duration(minutes: 2)));

    test(
      '$theme compass preview changes the painted lock without changing live state',
      () async {
        final room = themed(theme)
          ..add(
            ComponentKind.compassBridge,
            'compass',
            10,
            3,
            parameters: {'dwellMs': 500},
          );
        final world = LevelSimulation.fromV2(room.level);
        for (var tick = 0; tick < 10; tick++) {
          world.step(PlayerInputFrame.idle);
        }
        world.setPaused(true);
        final assets = await loadOrdinaryGouacheAssets(
          room.level,
          maxDecodeWidth: 128,
        );
        addTearDown(assets.dispose);
        final controller = StationController(world, 'compass');
        addTearDown(controller.dispose);
        final before = await scene(assets, world);
        await controller.start();
        controller.equivalent.setValue(ChannelSource.heading, 0);
        for (var tick = 0; tick < 240; tick++) {
          controller.advance(1 / 120);
        }
        expect(controller.preview.view('compass').materialized, isTrue);
        expect(world.mechanisms!.view('compass').materialized, isFalse);
        expect(
          await scene(assets, world, preview: controller.preview),
          isNot(orderedEquals(before)),
        );
        controller.interrupt();
        expect(
          await scene(assets, world, preview: controller.preview),
          orderedEquals(before),
        );
      },
    );
  }

  test(
    'ordinary cave compass bearing stays readable beyond the headlamp',
    () async {
      final room = themed('glowworm-cave')
        ..add(ComponentKind.headlamp, 'lamp', 0, 0, parameters: {'radius': 64})
        ..add(ComponentKind.compassBridge, 'compass', 18, 3);
      final world = LevelSimulation.fromV2(room.level);
      for (var tick = 0; tick < 10; tick++) {
        world.step(PlayerInputFrame.idle);
      }
      world.cavern!
        ..lampSeconds = 2
        ..lampRadius = 64;
      world.setPaused(true);
      final assets = await loadOrdinaryGouacheAssets(
        room.level,
        maxDecodeWidth:
            Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
            ? 128
            : null,
      );
      addTearDown(assets.dispose);
      final before = await scene(assets, world);
      final preview = MechanismSimulation(room.level, world.geometry.collision);
      for (var tick = 1; tick <= 30; tick++) {
        preview.step(
          player: world.player,
          input: WorldInputFrame({
            ChannelSource.heading: WorldSample(
              value: 250,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
          tick: tick,
          tuning: const GameTuning(),
        );
      }
      final after = await scene(assets, world, preview: preview);
      final original = BytesBuilder(), rotated = BytesBuilder();
      for (var row = 90; row < 370; row++) {
        original.add(
          before.sublist((row * 1024 + 576) * 4, (row * 1024 + 832) * 4),
        );
        rotated.add(
          after.sublist((row * 1024 + 576) * 4, (row * 1024 + 832) * 4),
        );
      }
      expect(
        rotated.toBytes(),
        isNot(orderedEquals(original.toBytes())),
        reason: 'Authoritative heading feedback stays visible outside the 64 px lamp.',
      );
      await captureScene(
        'glowworm-cave-compass-beyond-lamp',
        assets,
        world,
        preview: preview,
      );
    },
  );

  test('four spike orientations use authoritative V1, V2 and solid support bounds once', () async {
    final assets = await GouacheAssets.load(maxDecodeWidth: 128);
    addTearDown(assets.dispose);
    for (final version in [1, 2]) {
      for (final support in [false, true]) {
        final room = themed('alpine-snow');
        for (final kind in [
          ComponentKind.spikeUp,
          ComponentKind.spikeDown,
          ComponentKind.spikeLeft,
          ComponentKind.spikeRight,
        ]) {
          final x = 4 + room.data['entities'].length as int;
          final e = room.add(kind, kind.name, x, 10);
          e['definitionVersion'] = version;
          if (support) room.data['terrain'][10 * 32 + x] = 'solid';
        }
        final level = room.level;
        final geometry = LevelGeometry.fromV2(level);
        final simulation = MechanismSimulation(level, geometry.collision);
        final calls = <String, List<ui.Rect>>{};
        await raster((canvas) {
          for (final state in simulation.views.where(
            (s) => isDirectionalSpike(s.entity.kind),
          )) {
            paintGouacheTraversalMechanism(
              canvas,
              state,
              assets,
              level,
              const ui.Rect.fromLTWH(0, 0, 768, 576),
              sprite: (role, rect, {double opacity = 1}) {
                calls.putIfAbsent(state.entity.id, () => []).add(rect);
              },
              ink: const ui.Color(0xff999999),
              gold: const ui.Color(0xffffcc88),
              danger: const ui.Color(0xffcc7777),
              geometry: geometry,
            );
          }
        });
        expect(calls.length, 4);
        for (final state in simulation.views.where(
          (s) => isDirectionalSpike(s.entity.kind),
        )) {
          expect(calls[state.entity.id], hasLength(1));
          final hazard = gouacheSpikeBounds(level, geometry, state.entity.id);
          final sideways =
              state.entity.kind == ComponentKind.spikeLeft ||
              state.entity.kind == ComponentKind.spikeRight;
          expect(
            calls[state.entity.id]!.single.size,
            ui.Size(
              sideways ? hazard.height : hazard.width,
              sideways ? hazard.width : hazard.height,
            ),
          );
          expect(
            sideways ? hazard.width : hazard.height,
            support
                ? 26
                : version == 2
                ? 32
                : 16,
          );
        }
      }
    }
  });

  test('cave ferry feedback and full reach boundaries remain readable beyond the actual headlamp', () async {
    final room = themed('glowworm-cave')
      ..add(ComponentKind.headlamp, 'lamp', 0, 0, parameters: {'radius': 64})
      ..add(ComponentKind.slideZone, 'slide', 12, 8)
      ..add(ComponentKind.fallZone, 'fall', 18, 8)
      ..add(ComponentKind.ferryPlatform, 'boat', 22, 14);
    room.entity('slide')
      ..['width'] = 2
      ..['height'] = 1
      ..['definitionVersion'] = 2
      ..['parameters'] = {'speed': 360, 'direction': 'both'};
    room.entity('fall')
      ..['width'] = 1
      ..['height'] = 4;
    room.entity('boat')['activation'] = {
      'x': 22,
      'y': 11,
      'width': 3,
      'height': 3,
    };
    final world = LevelSimulation.fromV2(room.level);
    world.cavern!
      ..lampSeconds = 2
      ..lampRadius = 64;
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth:
          Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
          ? 128
          : null,
    );
    addTearDown(assets.dispose);
    final bytes = await scene(assets, world);
    int channel(int x, int y, int color) => bytes[(y * 1024 + x) * 4 + color];
    for (final point in [
      const ui.Offset(400, 256),
      const ui.Offset(400, 287),
      const ui.Offset(384, 271),
      const ui.Offset(447, 271),
    ]) {
      expect(channel(point.dx.toInt(), point.dy.toInt(), 1), greaterThan(15));
    }
    for (final point in [
      const ui.Offset(592, 256),
      const ui.Offset(592, 383),
      const ui.Offset(576, 320),
      const ui.Offset(607, 320),
    ]) {
      expect(channel(point.dx.toInt(), point.dy.toInt(), 0), greaterThan(15));
    }
    expect(
      channel(704, 453, 1),
      greaterThan(40),
      reason: 'Docking feedback is painted after darkness.',
    );
    await captureScene(
      'glowworm-cave-ferry-reaches-beyond-lamp',
      assets,
      world,
    );
  });

  test('shared transport fixture renders both versions and all Flow Trace directions in Paper and eight scenes', () async {
    final fixture = jsonDecode(
      File('../../packages/contracts/fixtures/v2/universal-transports.json')
          .readAsStringSync(),
    ) as Map;
    final paperLevel = LevelDocumentV2.parse(fixture['document']);
    expect(paperLevel.canonical, fixture['canonical']);
    expect(paperLevel.contentHash, fixture['sha256']);
    for (final theme in <String?>[null, ...themes.keys]) {
      final data =
          jsonDecode(jsonEncode(fixture['document'])) as Map<String, dynamic>;
      if (theme != null) {
        data['themeId'] = theme;
        data['assetPackId'] = themes[theme];
      }
      final level = LevelDocumentV2.parse(data);
      final world = LevelSimulation.fromV2(level);
      const overview = ui.Rect.fromLTWH(0, 0, 2048, 768);
      const size = ui.Size(1024, 384),
          frame = ui.Rect.fromLTWH(0, 0, 1024, 384);
      if (theme == null) {
        final paper = LevelPaperScene(
          terrain: level.terrain,
          columns: level.width,
          documentV2: level,
          simulation: world,
          visibleBounds: () => overview,
          hazardDirections: [],
        );
        addTearDown(paper.atlas.dispose);
        await capturePainter('paper-transport-fixture', (canvas) {
          canvas.scale(.5);
          paper.render(canvas);
        }, size: size);
      } else {
        final assets = await loadOrdinaryGouacheAssets(
          level,
          maxDecodeWidth:
              Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
              ? 128
              : null,
        );
        try {
          // The same scene adapter accepts a distinct preview and its live
          // positions. Rendering leaves the live fixed-step world untouched.
          final preview = MechanismSimulation(
            level,
            LevelGeometry.fromV2(level).collision,
          );
          final before = world.mechanisms!.view('ferry-v2');
          for (var tick = 1; tick <= 120; tick++) {
            final boat = preview.view('ferry-v2');
            preview.step(
              player: PlayerKinematicState(
                x: boat.x + 32,
                y: boat.y - 14,
                grounded: true,
              ),
              input: WorldInputFrame(
                {
                  ChannelSource.tiltX: WorldSample(
                    value: tick <= 24 ? 0 : 700,
                    tick: tick,
                    origin: WorldInputOrigin.synthetic,
                  ),
                },
                targets: {ChannelSource.tiltX: 'ferry-v2'},
              ),
              tick: tick,
              tuning: const GameTuning(),
            );
          }
          expect(preview.view('ferry-v2').x, greaterThan(before.x));
          final live = await raster(
            (canvas) => paintOrdinaryGouacheScene(
              canvas,
              size,
              assets,
              world,
              viewport: overview,
            ),
            view: frame,
          );
          final altered = await raster(
            (canvas) => paintOrdinaryGouacheScene(
              canvas,
              size,
              assets,
              world,
              viewport: overview,
              mechanismPreview: preview,
            ),
            view: frame,
          );
          expect(altered, isNot(orderedEquals(live)));
          expect(world.mechanisms!.view('ferry-v2').x, before.x);
          expect(world.ticks, 0);
          await capturePainter(
            '$theme-transport-fixture',
            (canvas) => paintOrdinaryGouacheScene(
              canvas,
              size,
              assets,
              world,
              viewport: overview,
              reducedMotion: true,
            ),
            size: size,
          );
          await capturePainter(
            '$theme-transport-preview',
            (canvas) => paintOrdinaryGouacheScene(
              canvas,
              size,
              assets,
              world,
              viewport: overview,
              reducedMotion: true,
              mechanismPreview: preview,
            ),
            size: size,
          );
        } finally {
          assets.dispose();
        }
      }
    }
  }, timeout: const Timeout(Duration(minutes: 2)));

  test('ferry caps follow the live deck and endpoint docks remain independently visible', () async {
    final room = themed('alpine-rain')
      ..add(ComponentKind.ferryPlatform, 'boat', 2, 10);
    room.entity('boat')
      ..['width'] = 2
      ..['activation'] = {'x': 2, 'y': 7, 'width': 2, 'height': 3};
    final world = LevelSimulation.fromV2(room.level);
    // No body pixels are needed for this painter-contract check.
    final assets = await GouacheAssets.load(
      root: 'assets/art/alpine',
      maxDecodeWidth: 64,
    );
    addTearDown(assets.dispose);
    final original = world.mechanisms!.view('boat');
    final live = MechanismView(
      entity: original.entity,
      x: 608,
      y: 320,
      active: true,
      enabled: true,
      progress: 0,
      blocked: false,
      seed: 0,
      inputValue: 700,
    );
    final calls = <String, List<ui.Rect>>{};
    Future<void> paint(ui.Rect visible, {bool bodies = true}) async {
      calls.clear();
      await raster(
        (canvas) => paintGouacheTraversalMechanism(
          canvas,
          live,
          assets,
          room.level,
          visible,
          sprite: (role, rect, {double opacity = 1}) {
            calls.putIfAbsent(role, () => []).add(rect);
          },
          ink: const ui.Color(0xff999999),
          gold: const ui.Color(0xffffcc88),
          danger: const ui.Color(0xffcc7777),
          geometry: world.geometry,
          paintBodies: bodies,
        ),
        view: visible,
      );
    }

    await paint(const ui.Rect.fromLTWH(584, 288, 128, 96));
    expect(
      calls.keys,
      containsAll(['ferry-left', 'ferry-middle', 'ferry-right']),
    );
    expect(
      calls['ferry-left']!.single,
      const ui.Rect.fromLTWH(608, 320, 24, 28),
    );
    expect(
      calls['ferry-middle']!.single,
      const ui.Rect.fromLTWH(632, 320, 16, 28),
    );
    expect(
      calls['ferry-right']!.single,
      const ui.Rect.fromLTWH(648, 320, 24, 28),
    );
    await paint(const ui.Rect.fromLTWH(36, 296, 136, 72));
    expect(calls.keys, ['ferry-dock']);
    expect(calls['ferry-dock'], hasLength(2));
    await paint(const ui.Rect.fromLTWH(228, 296, 136, 72));
    expect(calls.keys, ['ferry-dock']);
    expect(calls['ferry-dock'], hasLength(2));
    await paint(const ui.Rect.fromLTWH(584, 288, 128, 96), bodies: false);
    expect(
      calls,
      isEmpty,
      reason:
          'The above-darkness feedback pass never duplicates ferry body art.',
    );
  });

  test('ferry dock, neutral readiness, reboard and blocked feedback are distinct authoritative states', () async {
    final room = themed('glowworm-cave')
      ..add(ComponentKind.ferryPlatform, 'boat', 4, 10);
    room.entity('boat')['activation'] = {
      'x': 4,
      'y': 7,
      'width': 3,
      'height': 3,
    };
    final world = LevelSimulation.fromV2(room.level);
    final assets = await GouacheAssets.load(maxDecodeWidth: 64);
    addTearDown(assets.dispose);
    final entity = world.mechanisms!.view('boat').entity;
    Future<Uint8List> feedback({
      bool ready = false,
      bool reboard = false,
      bool blocked = false,
    }) => raster((canvas) {
      paintGouacheTraversalMechanism(
        canvas,
        MechanismView(
          entity: entity,
          x: 128,
          y: 320,
          active: false,
          enabled: true,
          progress: 0,
          blocked: blocked,
          seed: 0,
          docked: true,
          departureReady: ready,
          reboardRequired: reboard,
        ),
        assets,
        room.level,
        const ui.Rect.fromLTWH(96, 296, 160, 72),
        sprite: (role, rect, {double opacity = 1}) =>
            fail('Feedback must not draw $role.'),
        ink: const ui.Color(0xff999999),
        gold: const ui.Color(0xffffcc88),
        danger: const ui.Color(0xffcc7777),
        geometry: world.geometry,
        paintBodies: false,
      );
    }, view: const ui.Rect.fromLTWH(96, 296, 160, 72));
    final states = [
      await feedback(),
      await feedback(ready: true),
      await feedback(reboard: true),
      await feedback(blocked: true),
    ];
    for (var i = 0; i < states.length; i++) {
      expect([
        for (var p = 3; p < states[i].length; p += 4) states[i][p],
      ], contains(isPositive));
      for (var j = i + 1; j < states.length; j++) {
        expect(states[i], isNot(orderedEquals(states[j])));
      }
    }
  });

  test('an elevator paints at its live height when the authored start is offscreen', () async {
    final room = themed('glowworm-outdoor')
      ..add(
        ComponentKind.tiltElevator,
        'lift',
        4,
        14,
        track: [
          {'x': 4, 'y': 14},
          {'x': 4, 'y': 3},
        ],
      );
    room.entity('lift')['activation'] = {
      'x': 4,
      'y': 12,
      'width': 3,
      'height': 2,
    };
    final world = LevelSimulation.fromV2(room.level);
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth: 128,
    );
    addTearDown(assets.dispose);
    final sim = world.mechanisms!;
    for (var tick = 1; tick <= 600; tick++) {
      final lift = sim.view('lift');
      sim.step(
        player: PlayerKinematicState(
          x: lift.x + 32,
          y: lift.y - 14,
          grounded: true,
        ),
        input: WorldInputFrame({
          ChannelSource.tiltY: WorldSample(
            value: tick < 25 ? 0 : 1000,
            tick: tick,
            origin: WorldInputOrigin.synthetic,
          ),
        }),
        tick: tick,
        tuning: const GameTuning(),
      );
    }
    expect(sim.view('lift').y, lessThan(180));
    const view = ui.Rect.fromLTWH(80, 48, 176, 160);
    final image = await raster(
      (canvas) =>
          paintSharedGouacheMechanisms(canvas, sim, assets, view, world: world),
      view: view,
    );
    expect([
      for (var i = 3; i < image.length; i += 4) image[i],
    ], contains(isPositive));
    final mark = sim.view('lift').activationBounds!;
    // V1 retains its authored mark; V2 dynamic marks are covered by core tests.
    expect(mark.top, sim.view('lift').y - 64);
  });

  test('the cave feedback pass does not repaint an elevator body', () async {
    final room = themed('glowworm-cave')
      ..add(ComponentKind.tiltElevator, 'lift', 4, 14);
    room.entity('lift')['activation'] = {
      'x': 4,
      'y': 12,
      'width': 3,
      'height': 2,
    };
    final world = LevelSimulation.fromV2(room.level);
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth: 128,
    );
    addTearDown(assets.dispose);
    final bodies = <String>[];
    final feedback = <String>[];
    await raster((canvas) {
      for (final paintBodies in [true, false]) {
        paintGouacheTraversalMechanism(
          canvas,
          world.mechanisms!.view('lift'),
          assets,
          room.level,
          const ui.Rect.fromLTWH(0, 0, 768, 576),
          sprite: (role, rect, {double opacity = 1}) {
            (paintBodies ? bodies : feedback).add(role);
          },
          ink: const ui.Color(0xff999999),
          gold: const ui.Color(0xffffcc88),
          danger: const ui.Color(0xffcc7777),
          geometry: world.geometry,
          world: world,
          paintBodies: paintBodies,
          paintFeedback: !paintBodies,
        );
      }
    });
    expect(bodies.where((role) => role == 'deck'), hasLength(1));
    expect(feedback, isEmpty);
  });

  test('flame phases have one themed base and distinct harmless warning/cooling paint', () async {
    final room = themed('round-door-pastoral')
      ..add(ComponentKind.flameVent, 'flame', 4, 12);
    final world = LevelSimulation.fromV2(room.level);
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth: 128,
    );
    addTearDown(assets.dispose);
    final pictures = <FlamePhase, Uint8List>{};
    for (var tick = 0; tick < 2400 && pictures.length < 4; tick++) {
      world.flames!.ticks = tick;
      final phase = world.flames!.views.single.phase;
      if (pictures.containsKey(phase)) continue;
      var bases = 0;
      pictures[phase] = await raster(
        (canvas) => paintGouacheFlames(
          canvas,
          world,
          assets,
          const ui.Rect.fromLTWH(0, 0, 768, 576),
          sprite: (role, rect, {double opacity = 1}) {
            expect(role, 'vent');
            bases++;
            assets.draw(canvas, sharedGouacheSprite(room.level, role), rect);
          },
          spriteId: (role) => sharedGouacheSprite(room.level, role),
          reducedMotion: true,
        ),
      );
      expect(bases, 1);
    }
    expect(pictures.keys, containsAll(FlamePhase.values));
    for (final phase in [
      FlamePhase.warning,
      FlamePhase.active,
      FlamePhase.cooling,
    ]) {
      expect(
        pictures[phase],
        isNot(orderedEquals(pictures[FlamePhase.dormant]!)),
      );
    }
  });

  test('cave flame phases remain readable beyond an authored headlamp with one base', () async {
    final room = themed('glowworm-cave')
      ..add(ComponentKind.headlamp, 'lamp', 0, 0, parameters: {'radius': 64})
      ..add(ComponentKind.flameVent, 'flame', 18, 12);
    final world = LevelSimulation.fromV2(room.level);
    world.cavern!
      ..lampSeconds = 2
      ..lampRadius = 64;
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth:
          Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
          ? 128
          : null,
    );
    addTearDown(assets.dispose);
    final images = <FlamePhase, Uint8List>{};
    for (var tick = 0; tick < 2400 && images.length < 4; tick++) {
      world.flames!.ticks = tick;
      final phase = world.flames!.views.single.phase;
      if (images.containsKey(phase)) continue;
      images[phase] = await scene(assets, world);
      var bases = 0;
      await raster((canvas) {
        for (final paintBodies in [true, false]) {
          paintGouacheFlames(
            canvas,
            world,
            assets,
            const ui.Rect.fromLTWH(0, 0, 1024, 576),
            sprite: (role, rect, {double opacity = 1}) {
              bases++;
            },
            spriteId: (role) => sharedGouacheSprite(room.level, role),
            reducedMotion: true,
            paintBodies: paintBodies,
            paintFeedback: !paintBodies,
          );
        }
      });
      expect(bases, 1);
      await captureScene(
        'glowworm-cave-flame-beyond-lamp-${phase.name}',
        assets,
        world,
      );
    }
    for (final phase in [
      FlamePhase.warning,
      FlamePhase.active,
      FlamePhase.cooling,
    ]) {
      expect(images[phase], isNot(orderedEquals(images[FlamePhase.dormant]!)));
    }
    final active = images[FlamePhase.active]!;
    var orange = 0;
    for (var y = 380; y < 490; y++) {
      for (var x = 560; x < 632; x++) {
        final i = (y * 1024 + x) * 4;
        if (active[i] > 150 &&
            active[i] > active[i + 1] * 1.2 &&
            active[i + 1] > active[i + 2] * 1.2) {
          orange++;
        }
      }
    }
    expect(
      orange,
      greaterThan(20),
      reason: 'Active orange fire stays readable outside the 64 px headlamp.',
    );
  }, timeout: const Timeout(Duration(minutes: 2)));

  test('Paper slide and fall cues show signed ownership without filling their regions', () async {
    final room = V2Room()
      ..add(ComponentKind.slideZone, 'slide', 2, 8)
      ..add(ComponentKind.fallZone, 'fall', 16, 8);
    room.entity('fall')
      ..['width'] = 12
      ..['height'] = 8;
    room.entity('slide')['definitionVersion'] = 2;
    room.entity('slide')['parameters'] = {'speed': 360, 'direction': 'both'};
    final world = LevelSimulation.fromV2(room.level);
    final state = world.mechanisms!.view('slide');
    const view = ui.Rect.fromLTWH(0, 240, 768, 256);
    Future<Uint8List> cues(
      int direction, {
      String? owner = 'slide',
      bool crouched = true,
    }) => raster((canvas) {
      paintSlideReachCue(
        canvas,
        state,
        view,
        ownerId: owner,
        driveDirection: direction,
        crouched: crouched,
      );
      paintFallReachCue(canvas, world.mechanisms!.view('fall'), view);
    }, view: view);
    final left = await cues(-1),
        right = await cues(1),
        stopped = await cues(0),
        other = await cues(-1, owner: 'another');
    expect(left, isNot(orderedEquals(right)));
    expect(stopped, isNot(orderedEquals(left)));
    expect(other, isNot(orderedEquals(left)));
    final opaque = [
      for (var i = 3; i < stopped.length; i += 4)
        if (stopped[i] > 0) i,
    ].length;
    expect(
      opaque,
      lessThan(6000),
      reason: 'Open reach cues cannot suggest a solid pit or slide floor.',
    );

    final paper = LevelPaperScene(
      terrain: room.level.terrain,
      columns: room.level.width,
      documentV2: room.level,
      simulation: world,
      visibleBounds: () => view,
      hazardDirections: [],
    );
    addTearDown(paper.atlas.dispose);
    world.cavern!
      ..sliding = true
      ..slideOwnerId = 'slide'
      ..slideDriveDirection = 0;
    final feet = world.player.y + 8;
    expect(paper.travellerBounds.height, 22);
    expect(paper.travellerBounds.bottom, feet + 2);
  });

  test('entry painters do not duplicate inactive Flow reach with gold standing badges or chevrons', () async {
    final room = V2Room()..add(ComponentKind.slideZone, 'slide', 2, 8);
    room.entity('slide')
      ..['width'] = 2
      ..['height'] = 1
      ..['definitionVersion'] = 2
      ..['parameters'] = {'speed': 360, 'direction': 'both'};
    final paperWorld = LevelSimulation.fromV2(room.level);
    final atlas = PaperAtlas();
    addTearDown(atlas.dispose);
    final logicalMark = paperWorld.mechanisms!.view('slide').activationBounds!;
    const view = ui.Rect.fromLTWH(0, 0, 1024, 576);
    final paper = await raster(
      (canvas) =>
          paintPaperMechanisms(canvas, paperWorld.mechanisms!, view, atlas),
      view: view,
    );
    room.data['assetPackId'] = 'glowworm-gouache-v1';
    room.data['themeId'] = 'glowworm-cave';
    final gouacheWorld = LevelSimulation.fromV2(room.level);
    final assets = await loadOrdinaryGouacheAssets(
      room.level,
      maxDecodeWidth: 64,
    );
    addTearDown(assets.dispose);
    final gouache = await raster(
      (canvas) => paintSharedGouacheMechanisms(
        canvas,
        gouacheWorld.mechanisms!,
        assets,
        view,
        world: gouacheWorld,
        paintBodies: false,
      ),
      view: view,
    );
    for (final bytes in [paper, gouache]) {
      var gold = 0;
      for (var p = 0; p < bytes.length; p += 4) {
        if (bytes[p] > 220 &&
            bytes[p + 1] > 150 &&
            bytes[p + 2] < 120 &&
            bytes[p + 3] > 120) {
          gold++;
        }
      }
      expect(
        gold,
        0,
        reason: 'An inactive slide must not gain generic Marked Shore gold.',
      );
    }
    final after = paperWorld.mechanisms!.view('slide').activationBounds!;
    expect(after.left, logicalMark.left);
    expect(after.right, logicalMark.right);
    expect(after.top, logicalMark.top);
    expect(after.bottom, logicalMark.bottom);
  });

  test('Flow Traces retain full boundaries at minimum slide and fall sizes and clip to the actual region', () async {
    final room = V2Room()
      ..add(ComponentKind.slideZone, 'slide', 2, 8)
      ..add(ComponentKind.fallZone, 'fall', 8, 8);
    room.entity('slide')
      ..['width'] = 2
      ..['height'] = 1
      ..['definitionVersion'] = 2
      ..['parameters'] = {'speed': 360, 'direction': 'both'};
    room.entity('fall')
      ..['width'] = 1
      ..['height'] = 4;
    final world = LevelSimulation.fromV2(room.level);
    const view = ui.Rect.fromLTWH(48, 240, 272, 160);
    final bytes = await raster((canvas) {
      paintSlideReachCue(canvas, world.mechanisms!.view('slide'), view);
      paintFallReachCue(canvas, world.mechanisms!.view('fall'), view);
    }, view: view);
    int alpha(int x, int y) =>
        bytes[((y - view.top.toInt()) * view.width.toInt() +
                    x -
                    view.left.toInt()) *
                4 +
            3];
    for (final rect in [
      const ui.Rect.fromLTWH(64, 256, 64, 32),
      const ui.Rect.fromLTWH(256, 256, 32, 128),
    ]) {
      // Every side is identifiable, including the narrow fall and one-row slide.
      expect(alpha(rect.center.dx.floor(), rect.top.floor()), isPositive);
      expect(
        alpha(rect.center.dx.floor(), rect.bottom.floor() - 1),
        isPositive,
      );
      expect(alpha(rect.left.floor(), rect.center.dy.floor()), isPositive);
      expect(alpha(rect.right.floor() - 1, rect.center.dy.floor()), isPositive);
    }
    for (var y = view.top.toInt(); y < view.bottom; y++) {
      for (var x = view.left.toInt(); x < view.right; x++) {
        if (!const ui.Rect.fromLTWH(
              64,
              256,
              64,
              32,
            ).contains(ui.Offset(x + .5, y + .5)) &&
            !const ui.Rect.fromLTWH(
              256,
              256,
              32,
              128,
            ).contains(ui.Offset(x + .5, y + .5))) {
          expect(
            alpha(x, y),
            0,
            reason: 'Reach paint must not escape authored geometry.',
          );
        }
      }
    }
  });

  test('Flow Traces are world anchored across viewports and gold belongs only to the actual drive owner', () async {
    final room = V2Room()
      ..add(ComponentKind.slideZone, 'slide', 2, 2)
      ..add(ComponentKind.fallZone, 'fall', 16, 2);
    room.entity('slide')
      ..['width'] = 12
      ..['height'] = 12
      ..['definitionVersion'] = 2
      ..['parameters'] = {'speed': 360, 'direction': 'both'};
    room.entity('fall')
      ..['width'] = 8
      ..['height'] = 12;
    final world = LevelSimulation.fromV2(room.level);
    const full = ui.Rect.fromLTWH(0, 0, 832, 512),
        crop = ui.Rect.fromLTWH(137, 149, 538, 217);
    Future<Uint8List> paint(
      ui.Rect view, {
      String? owner = 'slide',
      int drive = -1,
    }) => raster((canvas) {
      paintSlideReachCue(
        canvas,
        world.mechanisms!.view('slide'),
        view,
        ownerId: owner,
        driveDirection: drive,
      );
      paintFallReachCue(canvas, world.mechanisms!.view('fall'), view);
    }, view: view);
    final all = await paint(full), clipped = await paint(crop);
    final extracted = BytesBuilder(copy: false);
    for (var y = crop.top.toInt(); y < crop.bottom; y++) {
      final at = (y * full.width.toInt() + crop.left.toInt()) * 4;
      extracted.add(all.sublist(at, at + crop.width.toInt() * 4));
    }
    final reference = extracted.takeBytes();
    for (var p = 0; p < clipped.length; p++) {
      final pixel = p ~/ 4,
          x = pixel % crop.width.toInt(),
          y = pixel ~/ crop.width.toInt();
      if (x > 0 && x < crop.width - 1 && y > 0 && y < crop.height - 1) {
        expect(
          clipped[p],
          reference[p],
          reason: 'World-anchored interior pixel $p',
        );
      }
      // Skia recomputes subpixel coverage on the viewport edge; the interior
      // has exactly the same world-anchored pixels.
    }
    int goldCount(Uint8List bytes) {
      var count = 0;
      for (var p = 0; p < bytes.length; p += 4) {
        if (bytes[p] > 200 &&
            bytes[p + 1] > 140 &&
            bytes[p + 2] < 180 &&
            bytes[p + 3] > 100) {
          count++;
        }
      }
      return count;
    }

    expect(goldCount(all), greaterThan(20));
    expect(goldCount(await paint(full, owner: 'another')), 0);
    expect(goldCount(await paint(full, drive: 0)), 0);
    // Rendering repeatedly makes no progress in the world or gesture clock.
    expect(await paint(crop), orderedEquals(clipped));
    expect(world.ticks, 0);
  });

  test('Alpine crouched facing follows both slide drives while inside a blizzard', () async {
    for (final blowsLeft in [true, false]) {
      for (final direction in [-1, 1]) {
        final room = themed('alpine-storm')
          ..add(ComponentKind.slideZone, 'slide', 1, 8)
          ..add(
            ComponentKind.blizzard,
            'storm',
            1,
            8,
            parameters: {'blowsLeft': blowsLeft},
          );
        room.add(
            ComponentKind.slope,
            'slope',
            1,
            16,
            parameters: {'risesRight': true},
          )
          ..['width'] = 12
          ..['height'] = 1;
        for (final id in ['slide', 'storm']) {
          room.entity(id)
            ..['width'] = 12
            ..['height'] = 9;
        }
        room.entity('slide')
          ..['definitionVersion'] = 2
          ..['parameters'] = {'speed': 360, 'direction': 'both'};
        room.entity('start')
          ..['x'] = 6
          ..['y'] = 15;
        final world = LevelSimulation.fromV2(room.level);
        for (var settle = 0; settle < 30; settle++) {
          world.step(PlayerInputFrame.idle);
        }
        expect(world.player.grounded, isTrue);
        for (var gesture = 1; gesture <= 18; gesture++) {
          final tick = world.ticks + 1;
          world.step(
            PlayerInputFrame.idle,
            worldInput: WorldInputFrame(
              {
                ChannelSource.tiltX: WorldSample(
                  value: gesture <= 3 ? 0 : direction * 700,
                  tick: tick,
                  origin: WorldInputOrigin.synthetic,
                ),
              },
              targets: {ChannelSource.tiltX: 'slide'},
            ),
          );
        }
        expect(world.alpine!.storm, isNotNull);
        expect(world.cavern!.sliding, isTrue);
        expect(world.cavern!.facing, direction);
        final assets = await loadOrdinaryGouacheAssets(
          room.level,
          maxDecodeWidth:
              Platform.environment['UNIVERSAL_SCENE_CAPTURE_DIR'] == null
              ? 128
              : null,
        );
        try {
          final painter = AlpineScene(assets: assets, world: world);
          expect(painter.heroFacing, direction.toDouble());
          final before = world.elapsedSeconds;
          expect(await scene(assets, world), isNotEmpty);
          expect(world.elapsedSeconds, before);
          if (blowsLeft) {
            await captureScene(
              'alpine-storm-blizzard-slide-${direction < 0 ? 'left' : 'right'}',
              assets,
              world,
            );
          }
          world.cavern!.slideDriveDirection = 0;
          expect(
            painter.heroFacing,
            direction.toDouble(),
            reason: 'A stopped crouch retains its authoritative facing.',
          );
        } finally {
          assets.dispose();
        }
      }
    }
  }, timeout: const Timeout(Duration(minutes: 2)));

  test('Paper renders all ten with the lowered leftward traveller', () async {
    final room = V2Room()
      ..add(ComponentKind.flameVent, 'flame', 1, 14)
      ..add(ComponentKind.slideZone, 'slide', 1, 8)
      ..add(ComponentKind.compassBridge, 'compass', 14, 3)
      ..add(ComponentKind.fallZone, 'fall', 24, 8)
      ..add(ComponentKind.tiltElevator, 'lift', 8, 14)
      ..add(ComponentKind.ferryPlatform, 'ferry', 22, 4)
      ..add(ComponentKind.spikeUp, 'up', 14, 14)
      ..add(ComponentKind.spikeDown, 'down', 16, 14)
      ..add(ComponentKind.spikeLeft, 'left', 18, 14)
      ..add(ComponentKind.spikeRight, 'right', 20, 14);
    room.entity('ferry')['activation'] = {
      'x': 22,
      'y': 1,
      'width': 3,
      'height': 3,
    };
    room.entity('fall')
      ..['width'] = 8
      ..['height'] = 8;
    room.entity('slide')
      ..['definitionVersion'] = 2
      ..['height'] = 9
      ..['parameters'] = {'speed': 360, 'direction': 'both'};
    room.entity('lift')['activation'] = {
      'x': 8,
      'y': 12,
      'width': 3,
      'height': 2,
    };
    room.entity('compass')['activation'] = {
      'x': 14,
      'y': 3,
      'width': 3,
      'height': 3,
    };
    final world = LevelSimulation.fromV2(room.level);
    world.placeAtSafeSupport(x: world.player.x, feet: 544);
    final paper = LevelPaperScene(
      terrain: room.level.terrain,
      columns: room.level.width,
      documentV2: room.level,
      simulation: world,
      visibleBounds: () => const ui.Rect.fromLTWH(0, 0, 1024, 576),
      hazardDirections: ['spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight'],
    );
    addTearDown(paper.atlas.dispose);
    final before = world.elapsedSeconds;
    await capturePainter('paper-universal', paper.render);
    expect(await raster(paper.render), isNotEmpty);
    expect(world.elapsedSeconds, before);
    for (var tick = 1; tick <= 18; tick++) {
      world.step(
        PlayerInputFrame.idle,
        worldInput: WorldInputFrame(
          {
            ChannelSource.tiltX: WorldSample(
              value: tick <= 3 ? 0 : -700,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
          },
          targets: {ChannelSource.tiltX: 'slide'},
        ),
      );
    }
    expect(world.cavern!.sliding, isTrue);
    expect(world.cavern!.facing, -1);
    expect(paper.travellerBounds.bottom, 546);
    await capturePainter('paper-slide-left', paper.render);
    world.cavern!.slideDriveDirection = 0;
    await capturePainter('paper-slide-stopped', paper.render);
    for (var tick = 0; tick < 2400; tick++) {
      world.flames!.ticks = tick;
      if (world.flames!.views.single.phase == FlamePhase.active) break;
    }
    await capturePainter('paper-flame-active', paper.render);
  });
}
