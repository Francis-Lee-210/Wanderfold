import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_prism_bridge.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

MechanismView _view(
  int input, {
  int version = 2,
  int target = 0,
  bool locked = false,
}) {
  final room = V2Room()
    ..add(
      ComponentKind.prismBridge,
      'prism',
      5,
      10,
      parameters: {'target': target, 'tolerance': 20},
    );
  room.entity('prism')['definitionVersion'] = version;
  final entity = room.level.entities.singleWhere((e) => e.id == 'prism');
  return MechanismView(
    entity: entity,
    x: 160,
    y: 320,
    active: false,
    enabled: true,
    progress: 0,
    blocked: false,
    seed: 0,
    inputValue: input,
    locked: locked,
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const visible = Rect.fromLTWH(0, 0, 1024, 576);
  test(
    'new prism ray covers a full circle and reaches the visible map edge',
    () {
      for (final (input, edge) in [
        (-500, 'top'),
        (500, 'bottom'),
        (1000, 'left'),
        (250, 'bottom'),
      ]) {
        final beam = PaperPrismBeam.fromView(
          _view(input),
          visibleBounds: visible,
        );
        final angle = input * math.pi / 1000;
        final ray = beam.end - beam.mirror;
        expect(beam.aimed, isFalse);
        expect(ray.dx / ray.distance, closeTo(math.cos(angle), 1e-9));
        expect(ray.dy / ray.distance, closeTo(math.sin(angle), 1e-9));
        switch (edge) {
          case 'left':
            expect(beam.end.dx, closeTo(visible.left, 1e-7));
          case 'top':
            expect(beam.end.dy, closeTo(visible.top, 1e-7));
          case 'bottom':
            expect(beam.end.dy, closeTo(visible.bottom, 1e-7));
        }
        expect(ray.distance, greaterThan(100));
        expect(
          math.cos(2 * beam.mirrorRotation - math.pi / 2),
          closeTo(math.cos(angle), 1e-9),
        );
        expect(
          math.sin(2 * beam.mirrorRotation - math.pi / 2),
          closeTo(math.sin(angle), 1e-9),
        );
      }
    },
  );

  test('v2 beam and simulation share circular receiver tolerance', () {
    final beam = PaperPrismBeam.fromView(
      _view(-995, target: 990),
      visibleBounds: visible,
    );
    expect(beam.aimed, isTrue);
    expect(beam.end, beam.receiver);
  });

  test('legacy snapshots keep their bounded beam pose', () {
    final old = PaperPrismBeam.fromView(
      _view(1000, version: 1),
      visibleBounds: visible,
    );
    final ray = old.end - old.mirror;
    expect(math.atan2(ray.dy, ray.dx), closeTo(math.pi * .38, 1e-10));
    expect(ray.distance, lessThan(100));
  });

  test(
    'full-circle rays enter a viewport even when the mirror is outside it',
    () {
      const leftOfMirror = Rect.fromLTWH(-400, 200, 100, 250);
      final incoming = PaperPrismBeam.fromView(
        _view(1000),
        visibleBounds: leftOfMirror,
      );
      expect(incoming.end.dx, closeTo(leftOfMirror.left, 1e-7));
      expect(incoming.end.dy, closeTo(incoming.mirror.dy, 1e-7));
      final pointingAway = PaperPrismBeam.fromView(
        _view(500),
        visibleBounds: leftOfMirror,
      );
      expect(pointingAway.end, pointingAway.mirror);
    },
  );

  test('the game scene keeps the ray visible after its prefab leaves the camera', () async {
    final room = V2Room()
      ..add(
        ComponentKind.prismBridge,
        'prism',
        5,
        10,
        parameters: {'target': 0, 'tolerance': 20},
      );
    room.entity('prism')['definitionVersion'] = 2;
    final document = room.level;
    final simulation = LevelSimulation.fromV2(document);
    for (var frame = 0; frame < 30; frame++) {
      simulation.step(
        PlayerInputFrame.idle,
        worldInput: WorldInputFrame({
          ChannelSource.relativeRotation: WorldSample(
            value: 40,
            tick: simulation.ticks + 1,
            origin: WorldInputOrigin.equivalent,
          ),
        }),
      );
    }
    expect(simulation.mechanisms!.view('prism').inputValue, 40);
    const camera = Rect.fromLTWH(520, 280, 360, 240);
    final scene = LevelPaperScene(
      terrain: document.terrain,
      columns: document.width,
      simulation: simulation,
      visibleBounds: () => camera,
      hazardDirections: const [],
      documentV2: document,
    );
    final recorder = PictureRecorder();
    final canvas = Canvas(recorder)..translate(-camera.left, -camera.top);
    scene.render(canvas);
    final picture = recorder.endRecording();
    final image = await picture.toImage(360, 240);
    final bytes = (await image.toByteData(format: ImageByteFormat.rawRgba))!
        .buffer
        .asUint8List();
    // At world x=700, a 7.2-degree ray from (188,354) passes y=418.7.
    final rayPixels = [
      for (var y = 136; y <= 142; y++)
        bytes.sublist((y * 360 + 180) * 4, (y * 360 + 180) * 4 + 4),
    ];
    expect(
      rayPixels.any((rgba) => rgba[0] > 200 && rgba[1] > 165 && rgba[2] < 180),
      isTrue,
      reason:
          'The rendered beam must cross the camera after the source is culled.',
    );
    image.dispose();
    picture.dispose();
    scene.atlas.dispose();
  });
}
