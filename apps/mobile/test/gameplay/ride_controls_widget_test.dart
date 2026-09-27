import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import '../support/level_recovery.dart';
import '../support/v2_room.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    if (Platform.environment['SWAYBOUND_REDESIGN_CAPTURE'] == null) return;
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK'];
    if (sdk == null) return;
    for (final entry in {
      'Roboto': 'Roboto-Regular.ttf',
      'MaterialIcons': 'MaterialIcons-Regular.otf',
    }.entries) {
      final loader = FontLoader(entry.key)
        ..addFont(
          File('$sdk/bin/cache/artifacts/material_fonts/${entry.value}')
              .readAsBytes()
              .then(ByteData.sublistView),
        );
      await loader.load();
    }
  });
  testWidgets(
    'onboard native tilt shares the compact hint and clears on pause and retry',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final devices = <FakeDevice>[];
      var clock = 0;
      FakeDevice fresh() {
        final d = FakeDevice()..time = clock;
        devices.add(d);
        return d;
      }

      final room = V2Room();
      room.entity('start')['x'] = 5;
      room.entity('start')['y'] = 9;
      for (var y = 10; y < 17; y++) {
        for (var x = 13; x < 16; x++) {
          (room.data['terrain'] as List)[y * 32 + x] = 'solid';
        }
      }
      room.add(ComponentKind.ferryPlatform, 'boat', 4, 10)['activation'] = {
        'x': 4,
        'y': 8,
        'width': 3,
        'height': 2,
      };
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(fontFamily: 'Roboto'),
          home: RepaintBoundary(
            key: const ValueKey('ride-capture'),
            child: LevelScreen.v2(
              document: room.level,
              audio: AudioProbe(),
              sensorDevice: fresh,
              sensorClockUs: () => clock,
            ),
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      Future<void> advance(int frames) async {
        for (var i = 0; i < frames; i++) {
          game.update(1 / 60);
        }
        await tester.pump();
      }

      Future<void> settle() async {
        await tester.pump();
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
      }

      Future<void> tilt(double degrees, int frames) async {
        await settle();
        final radians = degrees * math.pi / 180;
        for (var i = 0; i < frames; i++) {
          clock += 20000;
          final d = devices.last..time = clock;
          if (d.active) {
            d.emit(SensorReadingKind.gravity, [
              0,
              math.sin(radians),
              -math.cos(radians),
            ]);
          }
          await tester.pump(const Duration(milliseconds: 20));
        }
      }

      await advance(10);
      await settle();
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(find.text('Use phone tilt'), findsNothing);
      expect(game.simulation.nearbyStations, isEmpty);
      expect(devices.last.active, isTrue);
      await tilt(0, 50);
      expect(game.simulation.mechanisms!.view('boat').departureReady, isTrue);
      await tilt(20, 30);
      final movingX = game.simulation.mechanisms!.view('boat').x;
      expect(movingX, greaterThan(128));
      expect(game.simulation.paused, isFalse);
      await tester.tap(find.byTooltip('Pause level'));
      await settle();
      await advance(30);
      expect(devices.last.active, isFalse);
      expect(game.simulation.mechanisms!.view('boat').x, movingX);
      await tester.ensureVisible(find.text('Continue'));
      await tester.tap(find.text('Continue'));
      await advance(1);
      await tilt(0, 50);
      expect(game.simulation.mechanisms!.view('boat').x, movingX);
      await tilt(20, 250);
      expect(game.simulation.mechanisms!.view('boat').docked, isTrue);
      expect(find.text('Step ashore before sailing again'), findsOneWidget);
      final capture = Platform.environment['SWAYBOUND_REDESIGN_CAPTURE'];
      if (capture != null) {
        final boundary = tester.renderObject<RenderRepaintBoundary>(
          find.byKey(const ValueKey('ride-capture')),
        );
        await tester.runAsync(() async {
          final image = await boundary.toImage(pixelRatio: 2);
          final data = await image.toByteData(format: ui.ImageByteFormat.png);
          await Directory(capture).create(recursive: true);
          await File('$capture/ferry-onboard-controls.png')
              .writeAsBytes(data!.buffer.asUint8List());
          image.dispose();
        });
      }
      // Leaving the actual deck clears only its held tilt, not walking.
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var i = 0; i < 90 && game.simulation.player.x < 440; i++) {
        game.update(1 / 60);
      }
      await tester.pump();
      expect(game.simulation.riddenTransport, isNull);
      expect(game.simulation.player.grounded, isTrue);
      expect(game.inputProvider().horizontal, 1);
      expect(
        game
            .worldInputProvider!(game.simulation.ticks + 1)
            .samples[ChannelSource.tiltX],
        isNull,
      );
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await advance(10);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyA);
      for (var i = 0; i < 90 && game.simulation.player.x > 380; i++) {
        game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyA);
      await advance(10);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(game.simulation.mechanisms!.view('boat').departureReady, isFalse);
      await tilt(0, 50);
      await tilt(-20, 30);
      expect(game.simulation.mechanisms!.view('boat').x, lessThan(320));
      await tester.tap(find.byTooltip('Restart options'));
      await confirmFullRestart(tester);
      await tester.pump();
      await advance(10);
      expect(game.simulation.mechanisms!.view('boat').x, 128);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}
