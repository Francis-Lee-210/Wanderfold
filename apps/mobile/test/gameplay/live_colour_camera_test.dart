import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flame/game.dart' show GameWidget;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/colour_camera_preview.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/level_menu.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/media_sensor_device_test.dart'
    show FixtureCamera, FixtureNative;
import '../support/game_audio.dart';
import '../support/sensor_capture.dart';
import '../support/v2_room.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  for (final (size, scale) in [
    (const Size(844, 390), 1.0),
    (const Size(568, 320), 1.8),
  ]) {
    testWidgets(
      'raw colour frames update the shared preview and unlock the gate at $scale',
      (tester) async {
        final h = _Harness();
        await h.open(tester, size: size, scale: scale);
        addTearDown(() => h.close(tester));
        expect(h.devices, isEmpty);
        expect(find.text('Start aiming'), findsOneWidget);
        expect(find.byType(CameraPreview), findsNothing);
        await captureSensorGame(tester, 'colour-camera-idle-$scale');
        await h.start(tester);
        expect(h.cameras, hasLength(1));
        expect(h.cameras.single.streamStarts, 1);
        expect(
          tester.widget<CameraPreview>(find.byType(CameraPreview)).controller,
          same(h.camera),
        );
        for (var i = 0; i < 6; i++) {
          await h.frame(tester, Colors.blue);
        }
        expect(h.game.simulation.mechanisms!.view('lens').active, isFalse);
        expect(find.text('Stop aiming'), findsOneWidget);
        expect(
          tester
              .getRect(find.byType(ColourCameraPreview))
              .overlaps(tester.getRect(find.text('JUMP'))),
          isFalse,
        );
        await captureSensorGame(tester, 'colour-camera-blue-$scale');
        await h.frame(tester, Colors.red);
        expect(h.camera.frameColour, Colors.red);
        expect(find.byType(CameraPreview), findsOneWidget);
        await captureSensorGame(tester, 'colour-camera-red-$scale');
        for (var i = 0; i < 8; i++) {
          if (!h.camera.disposed) await h.frame(tester, Colors.red);
        }
        await h.flush(tester);
        expect(h.game.simulation.mechanisms!.view('lens').active, isTrue);
        expect(h.game.simulation.mechanisms!.view('door').active, isTrue);
        expect(h.camera.disposed, isTrue);
        expect(find.byType(CameraPreview), findsNothing);
        expect(find.text('Start aiming'), findsNothing);
        expect(find.text('Colour matched'), findsOneWidget);
        expect(h.game.simulation.paused, isFalse);
        await captureSensorGame(tester, 'colour-camera-complete-$scale');
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets(
    'manual stop releases the shared camera and waits for another tap',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.start(tester);
      final first = h.camera;
      await tester.tap(find.text('Stop aiming'));
      await h.flush(tester);
      await tester.pump(const Duration(milliseconds: 200));
      expect(first.disposed, isTrue);
      expect(find.byType(CameraPreview), findsNothing);
      expect(find.text('Start aiming'), findsOneWidget);
      expect(h.cameras, hasLength(1));
      await h.start(tester);
      expect(h.cameras, hasLength(2));
      expect(h.camera.disposed, isFalse);
    },
  );

  for (final background in [false, true]) {
    testWidgets(
      '${background ? 'background' : 'pause'} hides preview and requires a fresh aiming tap',
      (tester) async {
        final h = _Harness();
        await h.open(tester);
        addTearDown(() => h.close(tester));
        await h.start(tester);
        if (background) {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.inactive,
          );
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.paused,
          );
        } else {
          await tester.tap(find.byTooltip('Pause level'));
        }
        await h.flush(tester);
        expect(h.camera.disposed, isTrue);
        expect(find.byType(CameraPreview), findsNothing);
        if (background) {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.resumed,
          );
          await h.flush(tester);
        }
        expect(h.game.simulation.paused, isTrue);
        await tester.tap(find.text('Continue'));
        await tester.pump(const Duration(milliseconds: 20));
        await h.flush(tester);
        expect(h.cameras, hasLength(1));
        expect(find.byType(CameraPreview), findsNothing);
        await h.start(tester);
        expect(h.cameras, hasLength(2));
        expect(find.byType(CameraPreview), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets(
    'leaving the mark releases capture and returning cannot reopen it',
    (tester) async {
      final h = _Harness();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.start(tester);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.arrowRight);
      for (var i = 0; i < 300 && h.game.simulation.player.x < 360; i++) {
        h.game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      await h.flush(tester);
      expect(h.camera.disposed, isTrue);
      expect(find.byType(CameraPreview), findsNothing);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.arrowLeft);
      for (var i = 0; i < 300 && h.game.simulation.player.x > 80; i++) {
        h.game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowLeft);
      await h.flush(tester);
      expect(find.text('Start aiming'), findsOneWidget);
      expect(h.cameras, hasLength(1));
    },
  );

  testWidgets(
    'repeated taps and leaving during initialization cannot create a late preview',
    (tester) async {
      final h = _Harness()..initializeGate = Completer<void>();
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await tester.tap(find.text('Start aiming'));
      await h.flush(tester);
      expect(h.cameras, hasLength(1));
      await tester.tap(find.text('Starting…'));
      await h.flush(tester);
      expect(h.cameras, hasLength(1));
      expect(find.byType(CameraPreview), findsNothing);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await tester.pump();
      h.initializeGate!.complete();
      await h.flush(tester);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await h.flush(tester);
      expect(h.camera.disposed, isTrue);
      expect(h.camera.streamStarts, 0);
      expect(find.byType(CameraPreview), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('denied access opens no camera or preview and exposes help', (
    tester,
  ) async {
    final h = _Harness()..permission = SensorPermission.denied;
    await h.open(tester);
    addTearDown(() => h.close(tester));
    await h.start(tester);
    expect(h.cameras, isEmpty);
    expect(find.text('Camera is off in Settings'), findsOneWidget);
    expect(find.text('Camera help'), findsOneWidget);
    expect(find.byType(CameraPreview), findsNothing);
    await tester.tap(find.text('Camera help'));
    await tester.pump();
    expect(find.byType(LevelMenuPanel), findsOneWidget);
    expect(find.byType(AlertDialog), findsNothing);
    expect(find.text('Take a breath'), findsNothing);
    expect(find.textContaining('Allow Camera for Swaybound'), findsOneWidget);
    await captureSensorGame(tester, 'camera-help-menu');
    await tester.tap(find.text('Back to pause'));
    await tester.pump();
    expect(find.text('Take a breath'), findsOneWidget);
    expect(h.cameras, isEmpty);
  });

  testWidgets(
    'choosing an overlapping lens closes the old preview and waits for its own start',
    (tester) async {
      final h = _Harness(overlapping: true);
      await h.open(tester);
      addTearDown(() => h.close(tester));
      await h.start(tester);
      final first = h.camera;
      await tester.tap(find.byKey(const ValueKey('choose-mechanism')));
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 20));
      }
      await h.flush(tester);
      expect(first.disposed, isTrue);
      await tester.tap(find.text('Borrowed colour 2'));
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 20));
      }
      await h.flush(tester);
      h.game.update(1 / 60);
      await h.flush(tester);
      expect(h.cameras, hasLength(1));
      expect(find.byType(CameraPreview), findsNothing);
      await h.start(tester);
      for (var i = 0; i < 10; i++) {
        if (!h.camera.disposed) await h.frame(tester, Colors.red);
      }
      expect(h.game.simulation.mechanisms!.view('other-lens').active, isTrue);
      expect(h.game.simulation.mechanisms!.view('lens').active, isFalse);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('disposing a playing route closes its preview camera', (
    tester,
  ) async {
    final h = _Harness();
    await h.open(tester);
    await h.start(tester);
    await h.close(tester);
    expect(h.camera.disposed, isTrue);
    expect(find.byType(CameraPreview), findsNothing);
    expect(tester.takeException(), isNull);
  });
}

class _Harness {
  _Harness({this.overlapping = false});
  final bool overlapping;
  int time = 0;
  SensorPermission permission = SensorPermission.granted;
  Completer<void>? initializeGate;
  final devices = <FixtureNative>[];
  final cameras = <_Camera>[];
  _Camera get camera => cameras.last;
  late LevelGame game;

  Future<void> open(
    WidgetTester tester, {
    Size size = const Size(844, 390),
    double scale = 1,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final room = V2Room()
      ..add(
        ComponentKind.colourLens,
        'lens',
        12,
        14,
        parameters: {'target': 0, 'dwellMs': 500, 'latch': true},
      )
      ..add(ComponentKind.gate, 'door', 22, 14);
    room.entity('lens')['activation'] = {
      'x': 0,
      'y': 0,
      'width': 10,
      'height': 18,
    };
    room.link('lens', 'active', 'door', 'open');
    if (overlapping) {
      room.add(
        ComponentKind.colourLens,
        'other-lens',
        16,
        14,
        parameters: {'target': 0, 'dwellMs': 500, 'latch': true},
      );
    }
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context)
              .copyWith(textScaler: TextScaler.linear(scale)),
          child: sensorCaptureBuilder(context, child),
        ),
        home: LevelScreen.v2(
          document: room.level,
          audio: AudioProbe(),
          sensorClockUs: () => time,
          sensorDevice: () {
            final native = FixtureNative()..permission = permission;
            devices.add(native);
            return MediaSensorDevice(
              native: native,
              clockUs: () => time,
              cameras: () async => [
                const CameraDescription(
                  name: 'fixture',
                  lensDirection: CameraLensDirection.back,
                  sensorOrientation: 90,
                ),
              ],
              cameraFactory: (description) {
                final camera = _Camera(description)..gate = initializeGate;
                cameras.add(camera);
                return camera;
              },
            );
          },
        ),
      ),
    );
    await tester.pump();
    game = tester
        .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
        .game!;
    for (var i = 0; i < 30; i++) {
      game.update(1 / 60);
    }
    await flush(tester);
    expect(game.simulation.nearbyStations, contains('lens'));
  }

  Future<void> flush(WidgetTester tester) async {
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
    await tester.pump();
  }

  Future<void> start(WidgetTester tester) async {
    await tester.tap(find.text('Start aiming'));
    await flush(tester);
  }

  Future<void> frame(WidgetTester tester, Color colour) async {
    time += 100000;
    camera.emit(colour);
    await tester.pump(const Duration(milliseconds: 100));
    await flush(tester);
  }

  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await flush(tester);
  }
}

/// The real MediaSensorDevice processes these BGRA pixels. Only the native
/// texture is replaced with a matching coloured fixture for widget captures.
class _Camera extends FixtureCamera {
  _Camera(super.description);
  void Function(CameraImage)? onFrame;
  Color frameColour = Colors.blue;
  @override
  Future<void> initialize() async {
    await super.initialize();
    if (!disposed) {
      value = value.copyWith(
        deviceOrientation: DeviceOrientation.landscapeLeft,
      );
    }
  }

  @override
  Future<void> startImageStream(onAvailable) async {
    streamStarts++;
    onFrame = onAvailable;
  }

  @override
  Widget buildPreview() => ColoredBox(
    key: const ValueKey('fixture-camera-texture'),
    color: frameColour,
  );
  void emit(Color colour) {
    frameColour = colour;
    value = value.copyWith();
    onFrame!(_Image(colour));
  }
}

class _Image extends Fake implements CameraImage {
  _Image(Color colour) : planes = [_Plane(colour)];
  @override
  final List<Plane> planes;
  @override
  int get width => 64;
  @override
  int get height => 48;
  @override
  ImageFormat get format => _Format();
}

class _Format extends Fake implements ImageFormat {
  @override
  ImageFormatGroup get group => ImageFormatGroup.bgra8888;
}

class _Plane extends Fake implements Plane {
  _Plane(Color colour) : bytes = Uint8List(64 * 48 * 4) {
    for (var i = 0; i < bytes.length; i += 4) {
      bytes[i] = (colour.b * 255).round();
      bytes[i + 1] = (colour.g * 255).round();
      bytes[i + 2] = (colour.r * 255).round();
      bytes[i + 3] = 255;
    }
  }
  @override
  final Uint8List bytes;
  @override
  int get bytesPerRow => 64 * 4;
  @override
  int get bytesPerPixel => 4;
}
