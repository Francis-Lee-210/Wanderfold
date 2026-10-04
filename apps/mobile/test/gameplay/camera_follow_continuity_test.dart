import '../support/touch_controls.dart';
import 'dart:convert';
import 'dart:io';

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/levels/level_document_v1.dart';

import '../support/game_audio.dart';
import '../support/sensor_capture.dart';

void main() {
  setUpAll(loadSensorCaptureFonts);
  for (final size in [const Size(844, 390), const Size(568, 320)]) {
    testWidgets('touch rebuild preserves the camera mid-jump at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: LevelScreen(
            document: LevelDocumentV1.parse(
              jsonDecode(
                File('assets/levels/first-fold.v1.json').readAsStringSync(),
              ),
            ),
            title: 'Camera continuity',
            audio: AudioProbe(),
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      var captureFrame = 0;
      Future<void> drawFrame() async {
        await tester.pump();
        await captureSensorGame(
          tester,
          '${size.width.toInt()}/frame-${(captureFrame++).toString().padLeft(3, '0')}',
        );
      }

      for (var frame = 0; frame < 10; frame++) {
        game.update(1 / 60);
        await drawFrame();
      }
      final jump = await tester.startGesture(
        tester.getCenter(actionCircle),
      );
      await tester.pump();
      for (var frame = 0; frame < 12; frame++) {
        game.update(1 / 60);
        await drawFrame();
      }
      expect(game.simulation.player.velocityY, isNegative);
      final before = game.camera.viewfinder.position;
      final ticks = game.simulation.ticks;
      await jump.up();
      // Releasing a thumb rebuilds LevelScreen / GameWidget, but neither the
      // canvas size nor the game clock changes. It must not move the camera.
      await tester.pump();
      expect(game.simulation.ticks, ticks);
      expect(game.camera.viewfinder.position.x, closeTo(before.x, .001));
      expect(
        game.camera.viewfinder.position.y,
        closeTo(before.y, .001),
        reason: 'A touch-state rebuild must not snap the vertical follow.',
      );
      expect(game.camera.viewport.size.x, closeTo(size.width, .01));
      expect(game.camera.viewport.size.y, closeTo(size.height, .01));
      for (var frame = 0; frame < 60; frame++) {
        final previous = game.camera.viewfinder.position.y;
        game.update(1 / 60);
        await drawFrame();
        expect(
          (game.camera.viewfinder.position.y - previous).abs(),
          lessThan(10),
          reason: 'Following through the apex and landing must be continuous.',
        );
      }
      expect(game.simulation.player.grounded, isTrue);
      // A genuine host resize still updates the full-screen viewport and zoom.
      tester.view.physicalSize = Size(size.width + 40, size.height + 20);
      await tester.pump();
      expect(game.camera.viewport.size.x, closeTo(size.width + 40, .01));
      expect(game.camera.viewport.size.y, closeTo(size.height + 20, .01));
      expect(game.worldViewHeight, closeTo(432, .01));
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    });
  }
}
