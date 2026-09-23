import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_activation_area.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/world/level_geometry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import '../support/v2_room.dart';

Future<Uint8List> _pixels(MechanismView view, {bool selected = false}) async {
  final recorder = PictureRecorder();
  paintPaperActivationArea(Canvas(recorder), view, selected: selected);
  final picture = recorder.endRecording();
  final image = await picture.toImage(512, 576);
  final result = (await image.toByteData(format: ImageByteFormat.rawRgba))!
      .buffer
      .asUint8List();
  image.dispose();
  picture.dispose();
  return result;
}

int _alpha(Uint8List pixels, double x, double y) =>
    pixels[(y.floor() * 512 + x.floor()) * 4 + 3];

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('a gold standing area is visible inside its bounds without inventing a floor', () async {
    final level = LevelDocumentV2.parse(
      jsonDecode(
        File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
      ),
    );
    final simulation = LevelSimulation.fromV2(level);
    final view = simulation.mechanisms!.view('folding-bridge');
    final bounds = view.activationBounds!;
    final idle = await _pixels(view);
    final selected = await _pixels(view, selected: true);
    final centerX = (bounds.left + bounds.right) / 2;
    // The previous corner-only marking left the entire interior transparent.
    expect(_alpha(idle, centerX, bounds.top + 24), greaterThan(20));
    expect(
      _alpha(selected, centerX, bounds.top + 24),
      greaterThan(_alpha(idle, centerX, bounds.top + 24)),
    );
    expect(_alpha(idle, centerX, bounds.bottom - 14), greaterThan(200));
    for (final point in [
      Offset(bounds.left - 1, bounds.top + 20),
      Offset(bounds.right + 1, bounds.top + 20),
      Offset(centerX, bounds.top - 1),
      Offset(centerX, bounds.bottom + 1),
    ]) {
      expect(_alpha(selected, point.dx, point.dy), 0);
    }
    var gaps = 0;
    for (var x = bounds.left + 16; x < bounds.right - 16; x++) {
      if (_alpha(selected, x, bounds.bottom - 1) < 100) gaps++;
    }
    expect(
      gaps,
      greaterThan(48),
      reason: 'A zone is not a solid paper platform',
    );

    // Optional evidence renders the real stage and traveller, including the
    // eligible/selected state after walking onto its solid marked shore.
    final output = Platform.environment['SWAYBOUND_ACTIVATION_CAPTURE'];
    if (output != null) {
      for (final inside in [false, true]) {
        if (inside) {
          for (
            var tick = 0;
            tick < 120 && simulation.nearbyStations.isEmpty;
            tick++
          ) {
            simulation.step(const PlayerInputFrame(horizontal: 1));
          }
          expect(simulation.nearbyStations, contains(view.entity.id));
        }
        final scene = LevelPaperScene(
          terrain: level.terrain,
          columns: level.width,
          simulation: simulation,
          documentV2: level,
          hazardDirections: const [],
          visibleBounds: () => const Rect.fromLTWH(0, 0, 768, 432),
          controlTargetId: () => inside ? view.entity.id : null,
        );
        final recorder = PictureRecorder();
        scene.render(Canvas(recorder));
        final picture = recorder.endRecording();
        final image = await picture.toImage(768, 432);
        final bytes = (await image.toByteData(format: ImageByteFormat.png))!;
        final file = File(
          '$output/marked-shore-${inside ? 'inside' : 'approach'}.png',
        )..parent.createSync(recursive: true);
        file.writeAsBytesSync(bytes.buffer.asUint8List());
        image.dispose();
        picture.dispose();
        scene.atlas.dispose();
      }
    }
  });

  for (final kind in [
    ComponentKind.ferryPlatform,
    ComponentKind.tiltElevator,
  ]) {
    test(
      '${kind.name} moves its visible standing area with its actual deck',
      () async {
        final room = V2Room()..add(kind, 'ride', 4, 10);
        room.entity('ride')['activation'] = {
          'x': 4,
          'y': 8,
          'width': 3,
          'height': 2,
        };
        final level = room.level;
        final simulation = MechanismSimulation(
          level,
          LevelGeometry.fromV2(level).collision,
        );
        final before = simulation.view('ride');
        const tuning = GameTuning();
        var player = const PlayerKinematicState(x: 176, y: 306, grounded: true);
        final source = kind == ComponentKind.ferryPlatform
            ? ChannelSource.tiltX
            : ChannelSource.tiltY;
        for (var tick = 1; tick <= 274; tick++) {
          player = simulation
              .step(
                player: player,
                input: WorldInputFrame({
                  source: WorldSample(
                    value: tick <= 24 ? 0 : 1000,
                    tick: tick,
                    origin: WorldInputOrigin.synthetic,
                  ),
                }),
                tick: tick,
                tuning: tuning,
              )
              .player;
        }
        final after = simulation.view('ride');
        final initialArea = before.activationBounds!;
        final arrivedArea = after.activationBounds!;
        final initialCenter = Offset(
          (initialArea.left + initialArea.right) / 2,
          initialArea.bottom - 14,
        );
        final arrivedCenter = Offset(
          (arrivedArea.left + arrivedArea.right) / 2,
          arrivedArea.bottom - 14,
        );
        expect((arrivedCenter - initialCenter).distance, greaterThan(96));
        final initialPixels = await _pixels(before, selected: true);
        final arrivedPixels = await _pixels(after, selected: true);
        expect(
          _alpha(initialPixels, initialCenter.dx, initialCenter.dy),
          greaterThan(200),
        );
        expect(_alpha(arrivedPixels, initialCenter.dx, initialCenter.dy), 0);
        expect(
          _alpha(arrivedPixels, arrivedCenter.dx, arrivedCenter.dy),
          greaterThan(200),
        );
      },
    );
  }
}
