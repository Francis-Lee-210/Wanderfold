// Regenerate the local review gallery with the production renderer and physics:
// arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub \
//   tool/capture_mechanism_review.dart
// These purpose-built rooms use synthetic processed input, not device readings.
import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_pack.generated.dart';

import '../test/support/v2_room.dart';

const frameWidth = 600, frameHeight = 360, columns = 6;
final output = Directory('../../docs/assets/mechanism-review');
const kinds = [
  ComponentKind.railPlatform,
  ComponentKind.windField,
  ComponentKind.stabilityBridge,
  ComponentKind.foldingBridge,
  ComponentKind.compassBridge,
  ComponentKind.resonanceSwitch,
  ComponentKind.prismWheel,
  ComponentKind.compassBeacon,
  ComponentKind.echoBellows,
  ComponentKind.rhythmLock,
  ComponentKind.pitchBloom,
  ComponentKind.colourLens,
  ComponentKind.shadowGate,
  ComponentKind.quietCrystal,
  ComponentKind.proximityWard,
  ComponentKind.ambientBloom,
  ComponentKind.pressureLift,
  ComponentKind.regionStar,
  ComponentKind.gate,
];

class ReviewRoom {
  ReviewRoom(this.kind) {
    final room = V2Room();
    final moving =
        kind == ComponentKind.railPlatform ||
        kind == ComponentKind.pressureLift;
    final bridge =
        kind == ComponentKind.stabilityBridge ||
        kind == ComponentKind.foldingBridge ||
        kind == ComponentKind.compassBridge;
    final compass = kind == ComponentKind.compassBridge;
    final floor = compass
        ? 8
        : bridge
        ? 12
        : moving
        ? 14
        : 13;
    final definition = ComponentCatalogue.standard.components[kind]!;
    room.data['decorations'] = {
      'back': List.filled(576, 'none'),
      'front': List.filled(576, 'none'),
    };
    room.data['terrain'] = List.generate(576, (index) {
      final x = index % 32, y = index ~/ 32;
      final gap = bridge && x >= 4 && x < 4 + definition.width[2];
      return y >= floor && !gap ? 'solid' : 'empty';
    });
    room.entity('start')['y'] = floor - 1;
    room.entity('exit')['y'] = floor - 1;
    if (kind == ComponentKind.gate) {
      room.add(ComponentKind.resonanceSwitch, 'driver', 4, 12);
      room.add(kind, 'device', 7, 10);
      room.link('driver', 'pulse', 'device', 'toggle');
    } else {
      room.add(
        kind,
        'device',
        4,
        compass
            ? 4
            : kind == ComponentKind.windField
            ? 10
            : 12,
        track: kind == ComponentKind.pressureLift
            ? [
                {'x': 4, 'y': 12},
                {'x': 4, 'y': 8},
              ]
            : null,
      );
      if (!moving && !bridge && kind != ComponentKind.windField) {
        room.add(ComponentKind.gate, 'linked', 7, 10);
        room.link(
          'device',
          kind == ComponentKind.resonanceSwitch ? 'pulse' : 'active',
          'linked',
          kind == ComponentKind.resonanceSwitch ? 'toggle' : 'open',
        );
      }
    }
    crop = switch (kind) {
      ComponentKind.compassBridge => const Rect.fromLTWH(16, 96, 528, 316.8),
      ComponentKind.foldingBridge => const Rect.fromLTWH(32, 208, 384, 230.4),
      ComponentKind.stabilityBridge => const Rect.fromLTWH(48, 268, 304, 182.4),
      ComponentKind.railPlatform => const Rect.fromLTWH(48, 272, 416, 249.6),
      ComponentKind.pressureLift => const Rect.fromLTWH(32, 224, 416, 249.6),
      ComponentKind.windField => const Rect.fromLTWH(48, 272, 304, 182.4),
      _ => const Rect.fromLTWH(48, 304, 256, 153.6),
    };
    simulation = LevelSimulation.fromV2(room.level);
    // Settle the traveller on the ordinary static ground before the showcase.
    for (var i = 0; i < 60; i++) {
      simulation.step(const PlayerInputFrame());
    }
    engine = simulation.mechanisms!;
    scene = LevelPaperScene(
      terrain: room.level.terrain,
      columns: room.level.width,
      simulation: simulation,
      documentV2: room.level,
      visibleBounds: () => crop,
      hazardDirections: const [],
    )..update(.1);
    entity = engine.view('device').entity;
    channel = kind == ComponentKind.gate
        ? ChannelSource.motionPulse
        : definition.sources.first;
  }
  final ComponentKind kind;
  late final LevelSimulation simulation;
  late final MechanismSimulation engine;
  late final LevelPaperScene scene;
  late final Rect crop;
  late final LevelEntity entity;
  late final ChannelSource channel;

  int get end => switch (kind) {
    ComponentKind.stabilityBridge => 1380,
    ComponentKind.proximityWard => 1200,
    _ => 480,
  };

  List<int> get anchors => [
    0,
    switch (kind) {
      ComponentKind.foldingBridge || ComponentKind.compassBridge => 100,
      ComponentKind.resonanceSwitch ||
      ComponentKind.gate ||
      ComponentKind.proximityWard ||
      ComponentKind.regionStar => 120,
      ComponentKind.rhythmLock => 192,
      ComponentKind.railPlatform ||
      ComponentKind.pressureLift ||
      ComponentKind.windField => 180,
      _ =>
        120 +
            (((entity.parameters['chargeMs'] ?? entity.parameters['dwellMs'])
                        as int) *
                    .06)
                .round(),
    },
    switch (kind) {
      ComponentKind.proximityWard => 600,
      ComponentKind.windField => 320,
      ComponentKind.railPlatform ||
      ComponentKind.pressureLift ||
      ComponentKind.regionStar ||
      ComponentKind.gate => 420,
      _ => 350,
    },
  ];

  int? valueAt(int t) {
    if (t < 60) return null;
    switch (kind) {
      case ComponentKind.resonanceSwitch:
      case ComponentKind.gate:
      case ComponentKind.proximityWard:
        return t == 120 ? 1 : 0;
      case ComponentKind.regionStar:
        return t == 120 ? 317 : null;
      case ComponentKind.rhythmLock:
        return [120, 192, 264].contains(t) ? 1 : 0;
      case ComponentKind.windField:
        return t < 240
            ? 800
            : t < 400
            ? -800
            : null;
      default:
        if (t >= 360) return null;
        final int target = switch (kind) {
          ComponentKind.railPlatform ||
          ComponentKind.pressureLift ||
          ComponentKind.stabilityBridge => 1000,
          ComponentKind.compassBridge => 1000,
          ComponentKind.quietCrystal || ComponentKind.shadowGate => 100,
          ComponentKind.echoBellows || ComponentKind.ambientBloom => 800,
          _ => entity.parameters['target'] as int,
        };
        final start = switch (kind) {
          ComponentKind.prismWheel => -800,
          ComponentKind.compassBeacon || ComponentKind.compassBridge => 750,
          ComponentKind.colourLens => 500,
          ComponentKind.quietCrystal || ComponentKind.shadowGate => 900,
          _ => 0,
        };
        final p = ((t - 60) / 60).clamp(0.0, 1.0);
        return (start + (target - start) * p).round();
    }
  }

  void step(int t) {
    final value = valueAt(t);
    engine.step(
      player: simulation.player,
      tick: t + 60,
      input: WorldInputFrame({
        if (value != null)
          channel: WorldSample(
            value: value,
            tick: t + 60,
            sequence: t,
            quality: 1000,
            saturation: 1000,
            confidence: 1000,
            origin: WorldInputOrigin.synthetic,
          ),
      }),
      tuning: const GameTuning(),
    );
    scene.update(1 / 120);
  }

  Map<String, Object?> state(int t) {
    final view = engine.view('device');
    return {
      'tick': t,
      'value': view.inputValue,
      'active': view.active,
      'progress': view.progress,
      'materialized': view.materialized,
      'locked': view.locked,
      'x': view.x,
      'y': view.y,
      'remainingMs': view.remainingMs,
      'beats': view.beats,
      'foldProgress': view.foldProgress,
      'bridgeAngle': view.bridgeAngle,
      'seed': view.seed,
      if (engine.level.entities.any((e) => e.id == 'linked'))
        'linkedOpen': engine.view('linked').active,
    };
  }
}

Future<Map<String, Object?>> capture(ReviewRoom room) async {
  final ticks = {
    for (var i = 0; i < 48; i++) (room.end * i / 47).round(),
    ...room.anchors,
    if (room.kind == ComponentKind.resonanceSwitch ||
        room.kind == ComponentKind.gate)
      121,
  }.toList()..sort();
  final rows = (ticks.length / columns).ceil();
  final recorder = PictureRecorder();
  // A separate recorder holds the atlas; each view uses the same world crop.
  final sheet = Canvas(recorder);
  final states = <Map<String, Object?>>[];
  var cursor = 0;
  for (var t = 0; t <= room.end; t++) {
    if (t > 0) room.step(t);
    if (t != ticks[cursor]) continue;
    final index = cursor++;
    states.add(room.state(t));
    sheet.save();
    sheet.translate(
      (index % columns) * frameWidth.toDouble(),
      (index ~/ columns) * frameHeight.toDouble(),
    );
    sheet.clipRect(
      Rect.fromLTWH(0, 0, frameWidth.toDouble(), frameHeight.toDouble()),
    );
    sheet.scale(frameWidth / room.crop.width);
    sheet.translate(-room.crop.left, -room.crop.top);
    room.scene.render(sheet);
    sheet.restore();
    if (cursor == ticks.length) break;
  }
  final picture = recorder.endRecording();
  final image = await picture.toImage(frameWidth * columns, frameHeight * rows);
  final png = (await image.toByteData(format: ImageByteFormat.png))!;
  final file = File('${output.path}/${room.kind.name}.png');
  file.writeAsBytesSync(png.buffer.asUint8List());
  image.dispose();
  picture.dispose();
  room.scene.atlas.dispose();
  final result = states[ticks.indexOf(room.anchors[2])];
  if (room.kind == ComponentKind.railPlatform ||
      room.kind == ComponentKind.pressureLift) {
    expect(result['active'], false, reason: 'The platform is stopped');
    expect(
      result[room.kind == ComponentKind.railPlatform ? 'x' : 'y'],
      isNot(states.first[room.kind == ComponentKind.railPlatform ? 'x' : 'y']),
    );
  } else {
    expect(
      result['active'],
      room.kind != ComponentKind.resonanceSwitch,
      reason: '${room.kind.name} review must reach its actual result',
    );
  }
  if (room.kind == ComponentKind.foldingBridge ||
      room.kind == ComponentKind.compassBridge) {
    expect(result['locked'], true);
    expect(result['materialized'], true);
  }
  if (room.kind == ComponentKind.stabilityBridge ||
      room.kind == ComponentKind.proximityWard) {
    expect(states.last['active'], false, reason: 'Timed effect expires');
  }
  return {
    'kind': room.kind.name,
    'file': '${room.kind.name}.png',
    'width': frameWidth,
    'height': frameHeight,
    'columns': columns,
    'rows': rows,
    'anchors': room.anchors.map(ticks.indexOf).toList(),
    'frames': states,
    'parameters': room.entity.parameters,
    'map': room.engine.level.toJson(),
  };
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'capture every current mechanism through production simulation and art',
    () async {
      output.createSync(recursive: true);
      final catalogueKinds = ComponentCatalogue.standard.components.values
          .where((e) => !['journey', 'hazard'].contains(e.data['category']))
          .map((e) => e.kind)
          .toSet();
      expect(kinds.toSet(), catalogueKinds, reason: 'No mechanism omitted');
      final captures = <Map<String, Object?>>[];
      for (final kind in kinds) {
        captures.add(await capture(ReviewRoom(kind)));
      }
      final data = {
        'schema': 1,
        'renderer': 'LevelPaperScene',
        'input': 'synthetic processed WorldInputFrame',
        'artSha256': sha256
            .convert(utf8.encode(jsonEncode(paperPackData)))
            .toString(),
        'captures': captures,
      };
      File('${output.path}/capture.js').writeAsStringSync(
        '// Generated by apps/mobile/tool/capture_mechanism_review.dart.\n'
        'window.SWAYBOUND_MECHANISM_CAPTURE = ${jsonEncode(data)};\n',
      );
    },
    timeout: const Timeout(Duration(minutes: 3)),
  );
}
