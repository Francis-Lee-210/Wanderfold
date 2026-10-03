import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';

import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:flutter/painting.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_mechanism_shapes.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';

import '../support/v2_room.dart';

MechanismSimulation _example(ComponentKind kind, {required bool activated}) {
  final room = V2Room()
    ..add(kind, 'device', 4, kind == ComponentKind.compassBridge ? 4 : 12);
  if (kind == ComponentKind.ferryPlatform ||
      kind == ComponentKind.tiltElevator) {
    room.entity('device')['activation'] = {
      'x': 4,
      'y': 10,
      'width': 3,
      'height': 2,
    };
  }
  final definition = ComponentCatalogue.standard.components[kind]!;
  if (definition.outputs.containsKey('active')) {
    room.add(ComponentKind.gate, 'gate', 5 + definition.width[2], 10);
    room.link('device', 'active', 'gate', 'open');
  }
  final level = room.level;
  final sim = MechanismSimulation(level, LevelGeometry.fromV2(level).collision);
  if (!activated || definition.sources.isEmpty) return sim;
  final entity = level.entities.singleWhere((entity) => entity.id == 'device');
  final source = level.channels
      .singleWhere((c) => c.id == entity.binding)
      .source;
  final value = kind == ComponentKind.compassBridge
      ? 0
      : (entity.parameters['target'] as int?) ??
            (entity.parameters['threshold'] as int?) ??
            800;
  for (var tick = 1; tick <= 240; tick++) {
    final interval =
        (entity.parameters['intervalMs'] as int? ?? 500) ~/ (1000 / 120);
    final pulse = tick == 1 || (tick - 1) % interval == 0;
    sim.step(
      player: const PlayerKinematicState(x: 80, y: 530, grounded: true),
      input: WorldInputFrame({
        source: WorldSample(
          value:
              definition.sources.first == ChannelSource.audioPulse ||
                  definition.sources.first == ChannelSource.motionPulse ||
                  definition.sources.first == ChannelSource.proximityRelease
              ? (pulse ? 1 : 0)
              : value,
          tick: tick,
          sequence: pulse ? tick : tick - 1,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
      tick: tick,
      tuning: const GameTuning(),
    );
  }
  return sim;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('the actual folding campaign renders upright, moving and collidable states on its real replay', () async {
    final level = LevelDocumentV2.parse(
      jsonDecode(
        File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
      ),
    );
    final replay = RunReplay.parse(
      File('assets/replays/prism-crossing-folding-cleanup.json')
          .readAsStringSync(),
      level: level,
    );
    final sim = LevelSimulation.fromV2(level);
    final scene = LevelPaperScene(
      terrain: level.terrain,
      columns: level.width,
      simulation: sim,
      documentV2: level,
      hazardDirections: const [],
      visibleBounds: () => const Rect.fromLTWH(0, 0, 768, 432),
    );
    addTearDown(scene.atlas.dispose);
    final captured = <String>{};
    for (var tick = 0; tick <= replay.totalTicks; tick++) {
      if (tick > 0) {
        final input = replay.frame(tick);
        sim.step(input.movement, worldInput: input.world);
      }
      final bridge = sim.mechanisms!.views.singleWhere(
        (view) => view.entity.kind.name == 'foldingBridge',
      );
      final state = bridge.materialized
          ? 'formed'
          : bridge.foldProgress > .3 && bridge.foldProgress < .7
          ? 'turning'
          : bridge.foldProgress == 0
          ? 'upright'
          : null;
      if (state == null || !captured.add(state)) continue;
      scene.update(0);
      final recorder = PictureRecorder();
      scene.render(Canvas(recorder));
      final picture = recorder.endRecording();
      final image = await picture.toImage(768, 432);
      final png = (await image.toByteData(format: ImageByteFormat.png))!;
      final output = Platform.environment['SWAYBOUND_MECHANISM_CAPTURE'];
      if (output != null) {
        File('${File(output).parent.path}/folding-$state.png')
            .writeAsBytesSync(png.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    }
    expect(captured, {'upright', 'turning', 'formed'});
    expect(sim.phase, LevelPhase.completed);
    expect(sim.deaths, 0);
  });
  test(
    'rotation instruments change orientation before their target is satisfied',
    () async {
      for (final kind in [
        ComponentKind.prismWheel,
        ComponentKind.compassBeacon,
      ]) {
        final room = V2Room()
          ..add(
            kind,
            'device',
            4,
            kind == ComponentKind.compassBridge ? 4 : 12,
          );
        final level = room.level;
        final engine = MechanismSimulation(
          level,
          LevelGeometry.fromV2(level).collision,
        );
        final source =
            ComponentCatalogue.standard.components[kind]!.sources.first;
        final images = <Uint8List>[];
        for (var tick = 1; tick <= 2; tick++) {
          engine.step(
            player: const PlayerKinematicState(x: 80, y: 530, grounded: true),
            input: WorldInputFrame({
              source: WorldSample(
                value: tick == 1 ? 100 : 800,
                tick: tick,
                origin: WorldInputOrigin.synthetic,
              ),
            }),
            tick: tick,
            tuning: const GameTuning(),
          );
          final view = engine.view('device');
          expect(view.active, isFalse);
          final recorder = PictureRecorder();
          paintPaperMechanismDevice(
            Canvas(recorder),
            view,
            const Rect.fromLTWH(16, 16, 32, 32),
          );
          final picture = recorder.endRecording();
          final image = await picture.toImage(64, 64);
          images.add(
            (await image.toByteData(format: ImageByteFormat.rawRgba))!.buffer
                .asUint8List(),
          );
          image.dispose();
          picture.dispose();
        }
        var changed = 0;
        for (var pixel = 0; pixel < images[0].length; pixel += 4) {
          if (images[0][pixel] != images[1][pixel] ||
              images[0][pixel + 1] != images[1][pixel + 1]) {
            changed++;
          }
        }
        expect(changed, greaterThan(100), reason: kind.name);
      }
    },
  );
  test('a charged bridge blocked by a traveller never paints a solid walking surface', () async {
    final room = V2Room()
      ..add(
        ComponentKind.stabilityBridge,
        'bridge',
        4,
        12,
        parameters: {'chargeMs': 100},
      );
    final level = room.level;
    final captures = <bool, int>{};
    for (final overlaps in [true, false]) {
      final engine = MechanismSimulation(
        level,
        LevelGeometry.fromV2(level).collision,
      );
      for (var tick = 1; tick <= 15; tick++) {
        engine.step(
          player: PlayerKinematicState(
            x: overlaps ? 160 : 80,
            y: overlaps ? 390 : 530,
          ),
          input: WorldInputFrame({
            ChannelSource.stability: WorldSample(
              value: 1000,
              tick: tick,
              origin: WorldInputOrigin.synthetic,
            ),
          }),
          tick: tick,
          tuning: const GameTuning(),
        );
      }
      expect(engine.view('bridge').active, isTrue);
      expect(engine.view('bridge').materialized, !overlaps);
      final recorder = PictureRecorder();
      final atlas = PaperAtlas();
      paintPaperMechanisms(
        Canvas(recorder)..translate(-128, -384),
        engine,
        const Rect.fromLTWH(128, 384, 128, 40),
        atlas,
      );
      final picture = recorder.endRecording();
      final image = await picture.toImage(128, 40);
      final bytes = (await image.toByteData(format: ImageByteFormat.rawRgba))!
          .buffer
          .asUint8List();
      var surface = 0;
      for (var y = 0; y < 5; y++) {
        for (var x = 8; x < 120; x++) {
          if (bytes[(y * 128 + x) * 4 + 3] > 100) surface++;
        }
      }
      captures[overlaps] = surface;
      image.dispose();
      picture.dispose();
      atlas.dispose();
    }
    expect(captures[true], 0);
    expect(captures[false], greaterThan(300));
  });
  test(
    'real mechanism views render distinct inactive and responding objects',
    () async {
      final font = Platform.environment['SWAYBOUND_MECHANISM_FONT'];
      if (font != null) {
        await (FontLoader('MechanismCaption')..addFont(
              Future.value(ByteData.sublistView(File(font).readAsBytesSync())),
            ))
            .load();
      }
      final kinds = ComponentCatalogue.standard.components.values
          .where(
            (definition) =>
                !cavernKinds.contains(definition.kind) &&
                definition.kind != ComponentKind.colourLens &&
                definition.kind != ComponentKind.shadowGate &&
                !alpineKinds.contains(definition.kind) &&
                definition.sources.isNotEmpty &&
                !(Platform.environment['SWAYBOUND_MECHANISM_CAPTURE']?.endsWith(
                          '/before.png',
                        ) ==
                        true &&
                    definition.kind.name == 'foldingBridge'),
          )
          .map((definition) => definition.kind)
          .toList();
      final recorder = PictureRecorder();
      final canvas = Canvas(recorder);
      final atlas = PaperAtlas();
      addTearDown(atlas.dispose);
      canvas.drawColor(PaperPalette.paper, BlendMode.src);
      for (var index = 0; index < kinds.length; index++) {
        final origin = Offset((index % 2) * 620.0, (index ~/ 2) * 190.0);
        final label = TextPainter(
          text: TextSpan(
            text: '${kinds[index].name}     idle / responding',
            style: const TextStyle(
              color: PaperPalette.ink,
              fontSize: 16,
              fontFamily: 'MechanismCaption',
            ),
          ),
          textDirection: TextDirection.ltr,
        )..layout();
        label.paint(canvas, origin + const Offset(10, 8));
        for (final active in [false, true]) {
          final sim = _example(kinds[index], activated: active);
          canvas.save();
          canvas.translate(origin.dx + (active ? 310 : 0), origin.dy + 35);
          canvas.clipRect(const Rect.fromLTWH(0, 0, 300, 150));
          canvas.scale(
            kinds[index] == ComponentKind.compassBridge
                ? .5
                : kinds[index] == ComponentKind.prismBridge
                ? 1.25
                : 2,
          );
          final view = sim.view('device');
          final moving =
              kinds[index] == ComponentKind.railPlatform ||
              kinds[index] == ComponentKind.pressureLift ||
              kinds[index] == ComponentKind.ferryPlatform ||
              kinds[index] == ComponentKind.tiltElevator;
          final crop = kinds[index] == ComponentKind.compassBridge
              ? Rect.fromLTWH(view.x - 160, view.y - 12, 600, 300)
              : kinds[index] == ComponentKind.prismBridge
              ? Rect.fromLTWH(view.x - 12, view.y - 12, 240, 120)
              : moving
              ? Rect.fromLTWH(view.x - 12, view.y - 32, 150, 75)
              : const Rect.fromLTWH(116, 352, 150, 75);
          canvas.translate(-crop.left, -crop.top);
          paintPaperMechanisms(canvas, sim, crop, atlas);
          canvas.restore();
        }
      }
      final picture = recorder.endRecording();
      final image = await picture.toImage(
        1240,
        ((kinds.length + 1) ~/ 2) * 190,
      );
      final png = (await image.toByteData(format: ImageByteFormat.png))!;
      final output = Platform.environment['SWAYBOUND_MECHANISM_CAPTURE'];
      if (output != null) {
        final file = File(output)..parent.createSync(recursive: true);
        file.writeAsBytesSync(png.buffer.asUint8List());
      }
      expect(png.lengthInBytes, greaterThan(1000));
      image.dispose();
      picture.dispose();
    },
  );
}
