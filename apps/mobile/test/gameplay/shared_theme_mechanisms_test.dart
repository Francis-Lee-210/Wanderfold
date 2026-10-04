import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_shared_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/ordinary_gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/station_scene_preview.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

const scenes = {
  'glowworm-outdoor': 'glowworm-gouache-v1',
  'glowworm-cave': 'glowworm-gouache-v1',
  'alpine-rain': 'alpine-gouache-v1',
  'alpine-snow': 'alpine-gouache-v1',
  'alpine-storm': 'alpine-gouache-v1',
  'alpine-cliff': 'alpine-gouache-v1',
  'round-door-pastoral': 'round-door-gouache-v1',
  'round-door-volcanic': 'round-door-gouache-v1',
};

V2Room roomFor(String theme) {
  final room = V2Room();
  room.data['assetPackId'] = scenes[theme];
  room.data['themeId'] = theme;
  return room;
}

MechanismSimulation mechanisms(V2Room room) =>
    MechanismSimulation(room.level, LevelGeometry.fromV2(room.level).collision);

void step(
  MechanismSimulation simulation,
  int tick,
  ChannelSource source,
  int value, {
  int sequence = 0,
}) {
  simulation.step(
    player: const PlayerKinematicState(x: 80, y: 530, grounded: true),
    input: WorldInputFrame({
      source: WorldSample(
        value: value,
        tick: tick,
        sequence: sequence,
        origin: WorldInputOrigin.synthetic,
      ),
    }),
    tick: tick,
    tuning: const GameTuning(),
  );
}

Future<Uint8List> pixels(
  GouacheAssets assets,
  MechanismSimulation simulation, {
  ui.Rect view = const ui.Rect.fromLTWH(0, 250, 768, 220),
  bool paintLinks = true,
}) async {
  final recorder = ui.PictureRecorder();
  final canvas = ui.Canvas(recorder)..translate(-view.left, -view.top);
  paintSharedGouacheMechanisms(
    canvas,
    simulation,
    assets,
    view,
    paintLinks: paintLinks,
  );
  final picture = recorder.endRecording();
  final image = await picture.toImage(view.width.ceil(), view.height.ceil());
  final bytes = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!
      .buffer
      .asUint8List();
  image.dispose();
  picture.dispose();
  return bytes;
}

Future<Uint8List> scenePixels(
  GouacheAssets assets,
  LevelSimulation world, {
  MechanismSimulation? preview,
}) async {
  final recorder = ui.PictureRecorder();
  paintOrdinaryGouacheScene(
    ui.Canvas(recorder),
    const ui.Size(768, 432),
    assets,
    world,
    mechanismPreview: preview,
    viewport: const ui.Rect.fromLTWH(0, 180, 768, 432),
  );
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
    'ordinary cave feedback stays visible beyond the authored headlamp',
    () async {
      final room = roomFor('glowworm-cave')
        ..add(ComponentKind.headlamp, 'lamp', 0, 0, parameters: {'radius': 64})
        ..add(ComponentKind.railPlatform, 'rail', 18, 12)
        ..add(
          ComponentKind.stabilityBridge,
          'bridge',
          20,
          10,
          parameters: {'chargeMs': 100, 'holdMs': 500},
        )
        ..add(ComponentKind.resonanceSwitch, 'switch', 21, 9)
        ..add(ComponentKind.rhythmLock, 'rhythm', 18, 9)
        ..add(ComponentKind.windField, 'wind', 15, 7);
      final world = LevelSimulation.fromV2(room.level);
      for (var i = 0; i < 10; i++) {
        world.step(PlayerInputFrame.idle);
      }
      world.cavern!.lampSeconds = 2;
      world.setPaused(true);
      final assets = await loadOrdinaryGouacheAssets(
        room.level,
        maxDecodeWidth: 256,
      );
      addTearDown(assets.dispose);
      Future<Uint8List> beyondLamp(MechanismSimulation preview) async {
        final image = await scenePixels(assets, world, preview: preview);
        final crop = BytesBuilder();
        // Every device lies more than 400 px to the right of the 64 px lamp.
        for (var row = 0; row < 432; row++) {
          crop.add(image.sublist((row * 768 + 460) * 4, (row * 768 + 768) * 4));
        }
        return crop.toBytes();
      }

      final idle = mechanisms(room);
      final resting = await beyondLamp(idle);
      final wind = mechanisms(room);
      step(wind, 1, ChannelSource.tiltY, 700);
      expect(
        await beyondLamp(wind),
        isNot(orderedEquals(resting)),
        reason: 'Signed wind arrows must remain visible through the cave mask.',
      );
      final resonance = mechanisms(room);
      step(resonance, 1, ChannelSource.motionPulse, 1, sequence: 1);
      expect(
        await beyondLamp(resonance),
        isNot(orderedEquals(resting)),
        reason: 'Strike feedback must remain visible through the cave mask.',
      );
      final bridge = mechanisms(room);
      for (var tick = 1; tick <= 12; tick++) {
        step(bridge, tick, ChannelSource.stability, 1000);
      }
      expect(bridge.view('bridge').materialized, isTrue);
      expect(
        await beyondLamp(bridge),
        isNot(orderedEquals(resting)),
        reason:
            'Charge and time lights must remain visible through the cave mask.',
      );
      final rhythm = mechanisms(room);
      step(rhythm, 1, ChannelSource.audioPulse, 1, sequence: 1);
      expect(
        await beyondLamp(rhythm),
        isNot(orderedEquals(resting)),
        reason: 'Beat progress must remain visible through the cave mask.',
      );
    },
  );
  for (final theme in scenes.keys) {
    test(
      '$theme paints six authoritative mechanism states and loads only required shared art',
      () async {
        final room = roomFor(theme)
          ..add(ComponentKind.gate, 'gate', 12, 10)
          ..add(
            ComponentKind.railPlatform,
            'rail',
            2,
            10,
            track: [
              {'x': 2, 'y': 10},
              {'x': 24, 'y': 10},
            ],
          )
          ..add(
            ComponentKind.windField,
            'wind',
            15,
            8,
            parameters: {'axis': 'vertical'},
          )
          ..add(
            ComponentKind.stabilityBridge,
            'bridge',
            20,
            10,
            parameters: {'chargeMs': 100, 'holdMs': 500},
          )
          ..add(
            ComponentKind.resonanceSwitch,
            'switch',
            8,
            10,
            parameters: {'cooldownMs': 100},
          )
          ..add(
            ComponentKind.rhythmLock,
            'rhythm',
            10,
            10,
            parameters: {'intervalMs': 200, 'toleranceMs': 50},
          )
          ..link('switch', 'pulse', 'gate', 'toggle');
        final assets = await loadOrdinaryGouacheAssets(
          room.level,
          maxDecodeWidth: 256,
        );
        addTearDown(assets.dispose);
        expect(assets.images, contains('shared-mechanisms-v1'));
        final empty = await loadOrdinaryGouacheAssets(
          roomFor(theme).level,
          maxDecodeWidth: 128,
        );
        expect(empty.images, isNot(contains('shared-mechanisms-v1')));
        empty.dispose();

        final pulse = mechanisms(room);
        final resting = await pixels(assets, pulse);
        step(pulse, 1, ChannelSource.motionPulse, 1, sequence: 1);
        expect(pulse.view('gate').active, isTrue);
        expect(pulse.view('switch').active, isTrue);
        expect(
          await pixels(assets, pulse),
          isNot(orderedEquals(resting)),
          reason: 'An open doorway and strike rings must be visible.',
        );
        final struck = await pixels(assets, pulse);
        step(pulse, 2, ChannelSource.motionPulse, 0);
        expect(pulse.view('switch').active, isFalse);
        expect(
          await pixels(assets, pulse),
          isNot(orderedEquals(struck)),
          reason: 'Cooldown feedback follows the decaying response.',
        );

        final bridge = mechanisms(room);
        final unformed = await pixels(assets, bridge);
        for (var tick = 1; tick <= 12; tick++) {
          step(bridge, tick, ChannelSource.stability, 1000);
        }
        expect(bridge.view('bridge').materialized, isTrue);
        final formed = await pixels(assets, bridge);
        expect(formed, isNot(orderedEquals(unformed)));
        for (var tick = 13; tick <= 40; tick++) {
          step(bridge, tick, ChannelSource.stability, 0);
        }
        final expiring = await pixels(assets, bridge);
        expect(
          expiring,
          isNot(orderedEquals(formed)),
          reason: 'Time lights must show the diminishing crossing interval.',
        );
        for (var tick = 41; tick <= 80; tick++) {
          step(bridge, tick, ChannelSource.stability, 0);
        }
        expect(bridge.view('bridge').materialized, isFalse);
        expect(await pixels(assets, bridge), isNot(orderedEquals(formed)));

        final wind = mechanisms(room);
        const windView = ui.Rect.fromLTWH(460, 250, 160, 120);
        final neutral = await pixels(assets, wind, view: windView);
        final capturedNeutral = mechanisms(room);
        step(capturedNeutral, 1, ChannelSource.tiltY, 0);
        expect(capturedNeutral.view('wind').inputValue, 0);
        final captured = await pixels(assets, capturedNeutral, view: windView);
        expect(
          captured,
          isNot(orderedEquals(neutral)),
          reason: 'A valid neutral reading has a capture marker, with no force arrows.',
        );
        final disabledRoom = roomFor(theme)
          ..add(
            ComponentKind.windField,
            'wind',
            15,
            8,
            parameters: {'axis': 'vertical'},
          )
          ..add(ComponentKind.stabilityBridge, 'control', 0, 10)
          ..link('control', 'active', 'wind', 'enabled');
        final disabled = mechanisms(disabledRoom);
        step(disabled, 1, ChannelSource.tiltY, 700);
        expect(disabled.view('wind').enabled, isFalse);
        final dimmed = await pixels(
          assets,
          disabled,
          view: windView,
          paintLinks: false,
        );
        expect(dimmed, isNot(orderedEquals(neutral)));
        expect(dimmed, isNot(orderedEquals(captured)));
        step(wind, 1, ChannelSource.tiltY, 700);
        final upward = await pixels(assets, wind, view: windView);
        step(wind, 2, ChannelSource.tiltY, -700);
        final downward = await pixels(assets, wind, view: windView);
        expect(upward, isNot(orderedEquals(neutral)));
        expect(downward, isNot(orderedEquals(upward)));

        final rhythm = mechanisms(room);
        step(rhythm, 1, ChannelSource.audioPulse, 1, sequence: 1);
        final firstBeat = await pixels(assets, rhythm);
        step(rhythm, 2, ChannelSource.audioPulse, 1, sequence: 2);
        expect(rhythm.view('rhythm').rhythmFeedback, RhythmFeedback.tooFast);
        expect(await pixels(assets, rhythm), isNot(orderedEquals(firstBeat)));

        final railRoom = roomFor(theme)
          ..add(
            ComponentKind.railPlatform,
            'rail',
            2,
            10,
            track: [
              {'x': 2, 'y': 10},
              {'x': 24, 'y': 10},
            ],
          );
        final rail = mechanisms(railRoom);
        const railView = ui.Rect.fromLTWH(400, 270, 240, 160);
        final before = await pixels(assets, rail, view: railView);
        for (var tick = 1; tick <= 500; tick++) {
          step(rail, tick, ChannelSource.tiltX, 1000);
        }
        expect(rail.view('rail').x, greaterThan(400));
        expect(
          await pixels(assets, rail, view: railView),
          isNot(orderedEquals(before)),
          reason: 'The current deck must render after its authored start leaves view.',
        );
        final detachedMark = roomFor(theme)
          ..add(ComponentKind.resonanceSwitch, 'remote', 25, 10);
        detachedMark.entity('remote')['activation'] = {
          'x': 1,
          'y': 10,
          'width': 3,
          'height': 2,
        };
        final mark = await pixels(
          assets,
          mechanisms(detachedMark),
          view: const ui.Rect.fromLTWH(0, 300, 160, 100),
        );
        expect(
          [for (var i = 3; i < mark.length; i += 4) mark[i]],
          contains(isPositive),
          reason: 'A visible detached Marked shore survives offscreen body culling.',
        );
      },
    );

    test(
      '$theme station preview paints the fork without applying it to the live world',
      () async {
        final room = roomFor(theme)
          ..add(ComponentKind.resonanceSwitch, 'switch', 8, 10)
          ..add(ComponentKind.gate, 'gate', 12, 10)
          ..link('switch', 'pulse', 'gate', 'toggle');
        final world = LevelSimulation.fromV2(room.level);
        for (var i = 0; i < 10; i++) {
          world.step(PlayerInputFrame.idle);
        }
        world.setPaused(true);
        final controller = StationController(world, 'switch');
        addTearDown(controller.dispose);
        final assets = await loadOrdinaryGouacheAssets(
          room.level,
          maxDecodeWidth: 256,
        );
        addTearDown(assets.dispose);
        final resting = await scenePixels(assets, world);
        await controller.start();
        controller.equivalent.pulse(ChannelSource.motionPulse);
        controller.advance(1 / 120);
        expect(controller.preview.view('gate').active, isTrue);
        expect(world.mechanisms!.view('gate').active, isFalse);
        expect(
          await scenePixels(assets, world, preview: controller.preview),
          isNot(orderedEquals(resting)),
        );
        expect(world.mechanisms!.view('gate').active, isFalse);
        controller.interrupt();
        expect(
          await scenePixels(assets, world, preview: controller.preview),
          orderedEquals(resting),
        );
      },
    );
  }

  test(
    'a short Round Door gate keeps its tall frame visible above the leaf',
    () async {
      final room = roomFor('round-door-pastoral')
        ..add(ComponentKind.gate, 'gate', 2, 10);
      room.entity('gate')['height'] = 1;
      final assets = await loadOrdinaryGouacheAssets(
        room.level,
        maxDecodeWidth: 256,
      );
      addTearDown(assets.dispose);
      final image = await pixels(
        assets,
        mechanisms(room),
        view: const ui.Rect.fromLTWH(16, 202, 160, 37),
      );
      expect(
        [for (var i = 3; i < image.length; i += 4) image[i]],
        contains(isPositive),
        reason: 'The actual frame extends 118 px above the one-cell leaf.',
      );
    },
  );

  for (final theme in [
    'glowworm-outdoor',
    'alpine-rain',
    'round-door-volcanic',
  ]) {
    testWidgets('$theme station widget loads theme art and repaints the fork', (
      tester,
    ) async {
      final room = roomFor(theme)
        ..add(ComponentKind.resonanceSwitch, 'switch', 8, 10)
        ..add(ComponentKind.gate, 'gate', 12, 10)
        ..link('switch', 'pulse', 'gate', 'toggle');
      final world = LevelSimulation.fromV2(room.level);
      for (var i = 0; i < 10; i++) {
        world.step(PlayerInputFrame.idle);
      }
      world.setPaused(true);
      final controller = StationController(world, 'switch');
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Center(
            child: SizedBox(
              width: 768,
              height: 432,
              child: StationScenePreview(controller: controller),
            ),
          ),
        ),
      );
      final preview = find.byKey(const ValueKey('station-scene-preview'));
      for (
        var attempt = 0;
        attempt < 100 && preview.evaluate().isEmpty;
        attempt++
      ) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump();
      }
      expect(preview, findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsNothing);
      Future<Uint8List> rendered() async {
        return (await tester.runAsync(() async {
          final boundary = tester.renderObject<RenderRepaintBoundary>(preview);
          final image = await boundary.toImage();
          final result = (await image.toByteData(
            format: ui.ImageByteFormat.rawRgba,
          ))!.buffer.asUint8List();
          image.dispose();
          return result;
        }))!;
      }

      final resting = await rendered();
      await controller.start();
      controller.equivalent.pulse(ChannelSource.motionPulse);
      controller.advance(1 / 120);
      await tester.pump();
      expect(controller.preview.view('gate').active, isTrue);
      expect(world.mechanisms!.view('gate').active, isFalse);
      expect(await rendered(), isNot(orderedEquals(resting)));
      controller.interrupt();
      await tester.pump();
      expect(await rendered(), orderedEquals(resting));
      await tester.pumpWidget(const SizedBox.shrink());
      expect(tester.takeException(), isNull);
    });
  }
}
