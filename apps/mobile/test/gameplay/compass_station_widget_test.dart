import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/compass_dial.dart';
import 'package:journalocracy_mobile/gameplay/mechanism_lesson.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/gameplay/station_scene_preview.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';

import '../support/v2_room.dart';

LevelSimulation _northGarden() {
  final level = LevelSimulation.fromV2(
    LevelDocumentV2.parse(
      jsonDecode(File('assets/levels/north-garden.v2.json').readAsStringSync()),
    ),
  );
  for (var i = 0; i < 180 && level.player.x < 196; i++) {
    level.step(const PlayerInputFrame(horizontal: 1));
  }
  for (var i = 0; i < 60; i++) {
    level.step(PlayerInputFrame.idle);
  }
  expect(level.nearbyStations, contains('north-bridge'));
  level.setPaused(true);
  return level;
}

Future<void> _frames(WidgetTester tester, int count) async {
  for (var i = 0; i < count; i++) {
    await tester.pump(const Duration(milliseconds: 17));
  }
}

void main() {
  final evidence = Platform.environment['SWAYBOUND_COMPASS_EVIDENCE'];
  if (evidence != null) {
    setUpAll(() async {
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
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
  }
  test(
    'each authored bearing has a matching lesson and a deliberate touch start',
    () async {
      for (final (target, direction) in [
        (0, 'north'),
        (250, 'east'),
        (500, 'south'),
        (750, 'west'),
      ]) {
        final room = V2Room()
          ..add(
            ComponentKind.compassBeacon,
            'beacon',
            4,
            16,
            parameters: {'target': target},
          );
        final level = LevelSimulation.fromV2(room.level);
        for (var i = 0; i < 20; i++) {
          level.step(PlayerInputFrame.idle);
        }
        level.setPaused(true);
        final c = StationController(level, 'beacon');
        expect(
          MechanismLesson.forEntity(c.view.entity).action,
          'Point $direction to light the beacon',
        );
        await c.start();
        for (var i = 0; i < 15; i++) {
          c.advance(.1);
        }
        expect(c.view.active, false);
        expect(c.view.inputValue, (target + 500) % 1000);
        await c.stop();
        await c.start();
        c.advance(.1);
        expect(c.view.inputValue, (target + 500) % 1000);
        c.dispose();
      }
    },
  );
  for (final (size, safeArea, scale) in [
    (const Size(844, 390), EdgeInsets.zero, 1.0),
    (const Size(640, 360), EdgeInsets.zero, 1.0),
    (const Size(568, 320), const EdgeInsets.fromLTRB(40, 0, 40, 20), 2.0),
  ]) {
    testWidgets(
      'North Garden dial locks the real bridge at ${size.width.toInt()}px / text $scale',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final level = _northGarden();
        var confirmed = false;
        await tester.pumpWidget(
          MaterialApp(
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context).copyWith(
                padding: safeArea,
                viewPadding: safeArea,
                textScaler: TextScaler.linear(scale),
              ),
              child: child!,
            ),
            theme: ThemeData(
              fontFamily: evidence == null ? null : 'Roboto',
              colorScheme: ColorScheme.fromSeed(
                seedColor: PaperPalette.ink,
                surface: PaperPalette.paper,
              ),
            ),
            home: RepaintBoundary(
              key: const ValueKey('compass-capture'),
              child: StationPage(
                level: level,
                ids: const ['north-bridge'],
                replays: {},
                onConfirmed: (_) => confirmed = true,
              ),
            ),
          ),
        );
        await tester.pump();
        final c = tester
            .widget<StationScenePreview>(find.byType(StationScenePreview))
            .controller;
        final dial = find.byKey(const ValueKey('station-compass-dial'));
        FilledButton keep() => tester.widget(
          find.widgetWithText(FilledButton, 'Keep result & play'),
        );
        Future<void> capture(String name) async {
          if (evidence == null) return;
          final boundary = tester.renderObject<RenderRepaintBoundary>(
            find.byKey(const ValueKey('compass-capture')),
          );
          await tester.runAsync(() async {
            final image = await boundary.toImage();
            final data = (await image.toByteData(
              format: ui.ImageByteFormat.png,
            ))!;
            Directory(evidence).createSync(recursive: true);
            File('$evidence/${size.width.toInt()}-$name.png')
                .writeAsBytesSync(data.buffer.asUint8List());
            image.dispose();
          });
        }

        expect(tester.widget<CompassDial>(dial).onChanged, isNull);
        expect(keep().onPressed, isNull);
        expect(find.byType(Slider), findsNothing);
        await tester.tap(find.text('Start input'));
        await _frames(tester, 65);
        expect(
          c.view.active,
          false,
          reason: 'Starting alone must not solve north.',
        );
        await tester.ensureVisible(dial);
        await tester.pump();
        expect(dial.hitTestable(), findsOneWidget);
        await capture('turn-to-north');
        final centre = tester.getCenter(dial);
        final radius = tester.getSize(dial).width * .32;
        await tester.tapAt(centre + Offset(radius, 0));
        await _frames(tester, 50);
        expect(c.view.inputValue, 250);
        expect(c.preview.view('north-bridge').active, false);
        await tester.tapAt(centre - Offset(0, radius));
        // Version 2 starts the hold when the heading enters the arc.
        await _frames(tester, 25);
        expect(c.view.progress, inExclusiveRange(0, 1));
        expect(c.preview.view('north-bridge').active, false);
        expect(keep().onPressed, isNull);
        expect(find.textContaining('Hold north —'), findsOneWidget);
        await capture('holding-north');
        await _frames(tester, 80);
        expect(c.preview.view('north-bridge').active, true);
        expect(level.mechanisms!.view('north-bridge').active, false);
        expect(find.text('Bridge locked — safe to cross'), findsWidgets);
        expect(keep().onPressed, isNotNull);
        await capture('bridge-locked');
        expect(tester.takeException(), isNull);
        if (size.width == 844) {
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.inactive,
          );
          await tester.pump();
          expect(c.preview.view('north-bridge').active, false);
          expect(keep().onPressed, isNull);
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.resumed,
          );
          await tester.pump();
          await tester.tap(find.text('Start input'));
          await tester.pump();
          await tester.tapAt(centre - Offset(0, radius));
          await _frames(tester, 130);
        }
        await tester.tap(find.text('Keep result & play'));
        await tester.pump();
        expect(confirmed, true);
        expect(level.mechanisms!.view('north-bridge').active, true);
        level.setPaused(false);
        for (var i = 0; i < 100; i++) {
          level.step(PlayerInputFrame.idle);
        }
        expect(
          level.mechanisms!.view('north-bridge').active,
          true,
          reason: 'Keeping the direction must survive stopping input.',
        );
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );
  }
}
