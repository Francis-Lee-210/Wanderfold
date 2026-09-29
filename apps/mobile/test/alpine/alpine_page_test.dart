import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_page.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/sensor_capture.dart'
    show loadSensorCaptureFonts, sensorCaptureBuilder;
import 'authored_route_test.dart' show loadStage;

void main() {
  setUpAll(loadSensorCaptureFonts);
  for (final size in [const Size(844, 390), const Size(667, 375)]) {
    testWidgets('shared menus and climb controls remain usable at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = (await tester.runAsync(loadStage))!;
      final c = AlpineController(
        stage: stage,
        capture: CavernCapture(author: true, device: FakeDevice()),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      c.assets = await tester.runAsync(
        () => GouacheAssets.load(root: 'assets/art/alpine'),
      );
      final section = size.width == 844 ? 4 : 3;
      c.run.inspectSection(section);
      c.run.world.placeAtSafeSupport(
        x: section == 4 ? 304 : 592,
        feet: section == 4 ? 1856 : 832,
      );
      final boundaryKey = GlobalKey();
      await tester.pumpWidget(
        MaterialApp(
          builder: sensorCaptureBuilder,
          home: RepaintBoundary(
            key: boundaryKey,
            child: AlpinePage(controller: c),
          ),
        ),
      );
      await tester.pump();
      expect(find.byType(LevelHud), findsOneWidget);
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(c.run.paused, false);
      expect(
        find.text('CLIMB UP'),
        section == 4 ? findsOneWidget : findsNothing,
      );
      final before = c.run.player.y;
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyW);
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      if (section == 4) {
        expect(c.run.player.y, lessThan(before));
      } else {
        expect(c.run.world.alpine!.climbing, false);
        expect(
          c.run.player.y,
          greaterThanOrEqualTo(before),
          reason: 'Up is not a slope movement control',
        );
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyW);
      final dir = Platform.environment['ALPINE_CAPTURE_DIR'];
      if (dir != null) {
        await tester.runAsync(() async {
          final boundary =
              boundaryKey.currentContext!.findRenderObject()!
                  as RenderRepaintBoundary;
          final image = await boundary.toImage();
          final bytes = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!.buffer.asUint8List();
          await Directory(dir).create(recursive: true);
          await File(
            '$dir/${section == 4 ? 'cliff' : 'upper'}-ui-${size.width.toInt()}.png',
          ).writeAsBytes(bytes);
          image.dispose();
        });
      }
      await tester.tap(find.byTooltip('Pause level'));
      await tester.pump();
      final tick = c.run.ticks;
      await tester.pump(const Duration(seconds: 1));
      expect(c.run.ticks, tick);
      expect(c.run.paused, true);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
