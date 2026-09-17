import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_compass_bridge.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_folding_bridge.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_prism_bridge.dart';
import 'package:journalocracy_mobile/gameplay/flame/paper_transport_platforms.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_atlas.dart';

import '../support/v2_room.dart';

LevelEntity _entity(
  ComponentKind kind, {
  String direction = 'north',
  int definitionVersion = 1,
}) {
  final room = V2Room()
    ..add(
      kind,
      'device',
      4,
      4,
      parameters: kind == ComponentKind.compassBridge
          ? {'direction': direction}
          : {},
    );
  room.entity('device')['definitionVersion'] = definitionVersion;
  if (kind == ComponentKind.ferryPlatform ||
      kind == ComponentKind.tiltElevator) {
    room.entity('device')['activation'] = {
      'x': 4,
      'y': 2,
      'width': 3,
      'height': 2,
    };
  }
  if (kind == ComponentKind.tiltElevator) {
    room.entity('device')['track'] = [
      {'x': 4, 'y': 4},
      {'x': 4, 'y': 7},
      {'x': 4, 'y': 10},
    ];
  }
  return room.level.entities.singleWhere((e) => e.id == 'device');
}

MechanismView _view(
  LevelEntity entity, {
  bool active = false,
  bool locked = false,
  bool blocked = false,
  bool docked = false,
  bool ready = false,
  int? input,
  double progress = 0,
  double fold = 0,
  double angle = -.7,
  double age = 0,
}) => MechanismView(
  entity: entity,
  x: entity.x * 32.0,
  y: entity.y * 32.0,
  active: active,
  enabled: true,
  progress: progress,
  blocked: blocked,
  seed: 0,
  inputValue: input,
  materialized: active,
  locked: locked,
  foldProgress: fold,
  bridgeAngle: angle,
  docked: docked,
  departureReady: ready,
  lockedAgeMs: age,
);

typedef _Painter = void Function(Canvas, MechanismView, PaperAtlas);

class _Raster {
  const _Raster(this.bytes, this.width, this.offset);
  final Uint8List bytes;
  final int width;
  final Offset offset;
  List<int> region(Rect region) {
    final result = <int>[];
    for (var y = region.top.round(); y < region.bottom.round(); y++) {
      for (var x = region.left.round(); x < region.right.round(); x++) {
        result.addAll(
          bytes.sublist((y * width + x) * 4, (y * width + x) * 4 + 4),
        );
      }
    }
    return result;
  }
}

Future<_Raster> _render(
  MechanismView view,
  _Painter paint, {
  String? name,
}) async {
  const width = 512, height = 360;
  final origin = Offset(
    40,
    view.entity.kind == ComponentKind.foldingBridge ? 200 : 40,
  );
  final offset = origin - Offset(view.x, view.y);
  final recorder = PictureRecorder();
  final atlas = PaperAtlas();
  final canvas = Canvas(recorder)..translate(offset.dx, offset.dy);
  paint(canvas, view, atlas);
  final picture = recorder.endRecording();
  final image = await picture.toImage(width, height);
  final bytes = (await image.toByteData(format: ImageByteFormat.rawRgba))!
      .buffer
      .asUint8List();
  final output = Platform.environment['SWAYBOUND_REDESIGN_CAPTURE'];
  if (output != null && name != null) {
    final png = (await image.toByteData(format: ImageByteFormat.png))!.buffer
        .asUint8List();
    final file = File('$output/$name.png')..parent.createSync(recursive: true);
    file.writeAsBytesSync(png);
  }
  image.dispose();
  picture.dispose();
  atlas.dispose();
  return _Raster(bytes, width, offset);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('north bridge and needle remain perpendicular and snap together in the accepted zone', () {
    final entity = _entity(ComponentKind.compassBridge);
    for (final input in [250, 900]) {
      final pose = PaperCompassPose.fromView(
        _view(entity, input: input, angle: .45),
      );
      expect(pose.deckRotation, .45);
      final needle = Offset(
        math.sin(pose.needleRotation),
        -math.cos(pose.needleRotation),
      );
      final deck = Offset(
        math.cos(pose.deckRotation),
        math.sin(pose.deckRotation),
      );
      expect(needle.dx * deck.dx + needle.dy * deck.dy, closeTo(0, 1e-10));
    }
    for (final input in [0, 60, 940]) {
      final pose = PaperCompassPose.fromView(
        _view(entity, input: input, angle: .45),
      );
      expect(pose.deckRotation, 0);
      expect(pose.needleRotation, 0);
    }
    final locked = PaperCompassPose.fromView(
      _view(entity, locked: true, input: 500),
    );
    expect(locked.deckRotation, 0);
    expect(locked.needleRotation, 0);
  });

  test('older non-north targets keep their bearing while the deck stays horizontal on lock', () {
    for (final entry in {
      'east': math.pi / 2,
      'south': math.pi,
      'west': math.pi * 1.5,
    }.entries) {
      final view = _view(
        _entity(ComponentKind.compassBridge, direction: entry.key),
        locked: true,
        angle: 0,
      );
      final pose = PaperCompassPose.fromView(view);
      expect(pose.deckRotation, 0);
      expect(pose.needleRotation, closeTo(entry.value, 1e-10));
    }
  });

  test('v2 compass renders its complete physical turn without an early target snap', () {
    final entity = _entity(ComponentKind.compassBridge, definitionVersion: 2);
    for (final angle in [
      -.3,
      math.pi / 2,
      math.pi,
      math.pi * 1.5,
      math.pi * 2 + .4,
    ]) {
      for (final input in [0, 60, 940]) {
        final pose = PaperCompassPose.fromView(
          _view(entity, input: input, angle: angle),
        );
        expect(pose.deckRotation, angle);
        expect(pose.needleRotation, angle);
        expect(pose.showNeedle, isTrue);
      }
    }
    final locked = PaperCompassPose.fromView(
      _view(entity, locked: true, input: 500, angle: math.pi * 2),
    );
    expect(locked.deckRotation, math.pi * 2);
    expect(locked.needleRotation, math.pi * 2);
  });

  test(
    'v2 full rotation leaves the W and E badges fixed at the shores',
    () async {
      final entity = _entity(ComponentKind.compassBridge, definitionVersion: 2);
      final initial = await _render(
        _view(entity, angle: 0, input: 0),
        paintPaperCompassBridge,
      );
      for (final entry in {
        'east': math.pi / 2,
        'south': math.pi,
        'west': math.pi * 1.5,
        'north': math.pi * 2,
      }.entries) {
        final turned = await _render(
          _view(
            entity,
            angle: entry.value,
            input: (entry.value * 500 / math.pi).round() % 1000,
          ),
          paintPaperCompassBridge,
          name: 'compass-v2-${entry.key}',
        );
        for (final center in [const Offset(59, 174), const Offset(277, 174)]) {
          final letters = Rect.fromCenter(
            center: center,
            width: 18,
            height: 18,
          );
          expect(turned.region(letters), initial.region(letters));
        }
      }
    },
  );

  test(
    'opening and closing the compass fittings leaves W and E fully unchanged',
    () async {
      final entity = _entity(ComponentKind.compassBridge);
      final before = await _render(
        _view(entity, input: 0),
        paintPaperCompassBridge,
        name: 'compass-aligned',
      );
      final after = await _render(
        _view(
          entity,
          input: 0,
          locked: true,
          active: true,
          progress: 1,
          angle: 0,
          age: 500,
        ),
        paintPaperCompassBridge,
        name: 'compass-locked',
      );
      for (final center in [const Offset(59, 174), const Offset(277, 174)]) {
        final letters = Rect.fromCenter(center: center, width: 18, height: 18);
        expect(before.region(letters), after.region(letters));
        expect(before.region(letters).where((value) => value != 0), isNotEmpty);
      }
      expect(before.bytes, isNot(after.bytes));
    },
  );

  test(
    'folding pressure plate settles after lock without moving its walking edge',
    () async {
      final entity = _entity(ComponentKind.foldingBridge);
      void paint(Canvas canvas, MechanismView view, PaperAtlas atlas) =>
          paintPaperFoldingBridge(
            canvas,
            view,
            Rect.fromLTWH(view.x, view.y, entity.width * 32.0, 32),
            atlas,
          );
      await _render(_view(entity), paint, name: 'folding-upright');
      final justLocked = await _render(
        _view(entity, locked: true, active: true, fold: 1),
        paint,
        name: 'folding-lock-start',
      );
      final settled = await _render(
        _view(entity, locked: true, active: true, fold: 1, age: 300),
        paint,
        name: 'folding-locked',
      );
      final later = await _render(
        _view(entity, locked: true, active: true, fold: 1, age: 1000),
        paint,
      );
      final edge = Rect.fromLTWH(56, 200, entity.width * 32 - 40, 6);
      expect(justLocked.region(edge), settled.region(edge));
      expect(justLocked.bytes, isNot(settled.bytes));
      expect(settled.bytes, later.bytes);
    },
  );

  test('prism mirror and ray agree before aiming and remain aimed after input stops', () {
    final entity = _entity(ComponentKind.prismBridge);
    final target = entity.integer('target');
    final missed = PaperPrismBeam.fromView(_view(entity, input: target - 400));
    expect(missed.aimed, isFalse);
    expect((missed.end - missed.receiver).distance, greaterThan(20));
    final ray = missed.end - missed.mirror;
    expect(
      math.atan2(ray.dy, ray.dx),
      closeTo(2 * missed.mirrorRotation - math.pi / 2, 1e-10),
    );
    final aligned = PaperPrismBeam.fromView(_view(entity, input: target));
    expect(aligned.aimed, isTrue);
    expect(aligned.end, aligned.receiver);
    final retained = PaperPrismBeam.fromView(_view(entity, locked: true));
    expect(retained.aimed, isTrue);
    expect(retained.end, retained.receiver);
  });

  test('prism folds follow deployment and never paint a blocked bridge as a solid edge', () async {
    final entity = _entity(ComponentKind.prismBridge);
    await _render(_view(entity), paintPaperPrismBridge, name: 'prism-unlit');
    final deploying = await _render(
      _view(entity, locked: true, progress: 1, fold: .45),
      paintPaperPrismBridge,
      name: 'prism-deploying',
    );
    final blocked = await _render(
      _view(entity, locked: true, blocked: true, progress: 1, fold: 1),
      paintPaperPrismBridge,
      name: 'prism-blocked',
    );
    final solid = await _render(
      _view(entity, locked: true, active: true, progress: 1, fold: 1),
      paintPaperPrismBridge,
      name: 'prism-locked',
    );
    final edge = Rect.fromLTWH(48, 104, entity.width * 32 - 28, 3);
    int opaque(_Raster raster) {
      final rgba = raster.region(edge);
      return [
        for (var i = 3; i < rgba.length; i += 4)
          if (rgba[i] > 180) rgba[i],
      ].length;
    }

    expect(opaque(blocked), lessThan(30));
    expect(opaque(solid), greaterThan(300));
    expect(deploying.bytes, isNot(blocked.bytes));
  });

  test('transport body motion leaves the actual deck flat and paints its fixed docks', () async {
    for (final kind in [
      ComponentKind.ferryPlatform,
      ComponentKind.tiltElevator,
    ]) {
      final entity = _entity(kind);
      void paint(Canvas canvas, MechanismView view, PaperAtlas atlas) {
        paintPaperTransportTrack(
          canvas,
          view,
          const Rect.fromLTWH(0, 0, 1024, 576),
        );
        if (kind == ComponentKind.ferryPlatform) {
          paintPaperFerry(canvas, view, atlas);
        } else {
          paintPaperTiltElevator(canvas, view, atlas);
        }
      }

      final docked = await _render(
        _view(entity, docked: true, ready: true),
        paint,
        name: '${kind.name}-docked',
      );
      final steering = await _render(
        _view(entity, input: 800),
        paint,
        name: '${kind.name}-steering',
      );
      final edge = Rect.fromLTWH(68, 40, entity.width * 32 - 40, 5);
      expect(docked.region(edge), steering.region(edge), reason: kind.name);
      expect(docked.bytes, isNot(steering.bytes), reason: kind.name);
    }
  });
}
