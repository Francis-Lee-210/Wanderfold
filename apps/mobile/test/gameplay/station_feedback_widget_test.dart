import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/station_equivalent_control.dart';
import 'package:journalocracy_mobile/gameplay/station_scene_preview.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

void main() {
  test('folding bridge target areas include full tilt in either direction', () {
    for (final direction in ['right', 'left']) {
      final room = V2Room()
        ..add(
          ComponentKind.foldingBridge,
          'bridge',
          6,
          10,
          parameters: {'foldDirection': direction},
        );
      final bridge = room.level.entities.singleWhere((e) => e.id == 'bridge');
      expect(
        stationTargetZones(bridge, -1000, 1000),
        direction == 'right' ? [(0.775, 1.0)] : [(0.0, 0.225)],
      );
    }
  });
  if (Platform.environment['SWAYBOUND_FEEDBACK_EVIDENCE'] != null) {
    setUpAll(() async {
      final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
      for (final entry in {
        'Roboto': 'Roboto-Regular.ttf',
        'MaterialIcons': 'MaterialIcons-Regular.otf',
      }.entries) {
        final file = File(
          '$sdk/bin/cache/artifacts/material_fonts/${entry.value}',
        );
        final loader = FontLoader(entry.key)
          ..addFont(file.readAsBytes().then(ByteData.sublistView));
        await loader.load();
      }
    });
  }
  test('a one-tick strike remains confirmable and interruption restores the original door preview', () async {
    final room = V2Room()
      ..add(ComponentKind.resonanceSwitch, 'strike', 4, 16)
      ..add(ComponentKind.gate, 'door', 9, 14)
      ..link('strike', 'pulse', 'door', 'toggle');
    final level = LevelSimulation.fromV2(room.level);
    for (var tick = 0; tick < 20; tick++) {
      level.step(PlayerInputFrame.idle);
    }
    level.setPaused(true);
    final c = StationController(level, 'strike');
    await c.start();
    c.equivalent.pulse(ChannelSource.motionPulse);
    c.advance(.05);
    expect(c.view.active, false);
    expect(c.preview.view('door').active, true);
    expect(c.canConfirm, true);
    c.interrupt();
    expect(c.preview.view('door').active, false);
    expect(c.canConfirm, false);
    await c.stop();
    c.dispose();
  });
  for (final config in [
    (const Size(844, 390), EdgeInsets.zero, 1.0),
    (const Size(640, 360), EdgeInsets.zero, 1.0),
    (const Size(568, 320), const EdgeInsets.fromLTRB(40, 0, 40, 20), 2.0),
  ]) {
    final (size, safeArea, textScale) = config;
    testWidgets(
      'the ${size.width.toInt()}px station keeps the live object and control visible',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final room = V2Room()
          ..add(
            ComponentKind.prismWheel,
            'wheel',
            4,
            16,
            parameters: {'target': 500, 'tolerance': 100, 'dwellMs': 500},
          )
          ..add(ComponentKind.gate, 'door', 9, 14)
          ..link('wheel', 'active', 'door', 'open');
        final level = LevelSimulation.fromV2(room.level);
        for (var tick = 0; tick < 20; tick++) {
          level.step(PlayerInputFrame.idle);
        }
        level.setPaused(true);
        await tester.pumpWidget(
          MaterialApp(
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context).copyWith(
                padding: safeArea,
                viewPadding: safeArea,
                textScaler: TextScaler.linear(textScale),
              ),
              child: child!,
            ),
            theme: ThemeData(
              fontFamily:
                  Platform.environment['SWAYBOUND_FEEDBACK_EVIDENCE'] != null
                  ? 'Roboto'
                  : null,
              colorScheme: ColorScheme.fromSeed(
                seedColor: PaperPalette.ink,
                surface: PaperPalette.paper,
              ),
            ),
            home: RepaintBoundary(
              key: const ValueKey('station-feedback-capture'),
              child: StationPage(
                level: level,
                ids: const ['wheel'],
                replays: {},
                onConfirmed: (_) {},
              ),
            ),
          ),
        );
        await tester.pump();
        final c = tester
            .widget<StationScenePreview>(find.byType(StationScenePreview))
            .controller;
        FilledButton keep() => tester.widget(
          find.widgetWithText(FilledButton, 'Keep result & play'),
        );
        expect(find.text('Rotate to line up the prism'), findsWidgets);
        expect(
          find.byKey(const ValueKey('station-scene-preview')),
          findsOneWidget,
        );
        final sceneRect = tester.getRect(
          find.byKey(const ValueKey('station-scene-preview')),
        );
        expect(
          sceneRect.width,
          greaterThan((size.width - safeArea.horizontal) / 2),
        );
        expect(sceneRect.height, greaterThan(textScale > 1 ? 120 : 180));
        expect(keep().onPressed, isNull);
        await tester.tap(find.text('Start input'));
        await tester.pump();
        final slider = find.byKey(const ValueKey('station-touch-value'));
        await tester.ensureVisible(slider);
        await tester.pump();
        expect(slider.hitTestable(), findsOneWidget);
        tester.widget<Slider>(slider).onChanged!(-800);
        for (var i = 0; i < 8; i++) {
          await tester.pump(const Duration(milliseconds: 17));
        }
        expect(c.view.inputValue, -800);
        expect(c.view.active, false);
        expect(
          keep().onPressed,
          isNull,
          reason: 'A valid but wrong input must not offer a completed result.',
        );
        tester.widget<Slider>(slider).onChanged!(500);
        for (var i = 0; i < 8; i++) {
          await tester.pump(const Duration(milliseconds: 17));
        }
        expect(c.view.progress, inExclusiveRange(0, 1));
        expect(c.preview.view('door').active, false);
        for (var i = 0; i < 35; i++) {
          await tester.pump(const Duration(milliseconds: 17));
        }
        expect(c.preview.view('door').active, true);
        expect(
          level.mechanisms!.view('door').active,
          false,
          reason: 'A preview must not change the level before Keep.',
        );
        expect(find.text('Light aligned'), findsOneWidget);
        expect(keep().onPressed, isNotNull);
        await tester.ensureVisible(slider);
        await tester.pump();
        expect(slider.hitTestable(), findsOneWidget);
        expect(tester.takeException(), isNull);
        if (Platform.environment['SWAYBOUND_FEEDBACK_EVIDENCE']
            case final path?) {
          final boundary = tester.renderObject<RenderRepaintBoundary>(
            find.byKey(const ValueKey('station-feedback-capture')),
          );
          await tester.runAsync(() async {
            final image = await boundary.toImage();
            final data = (await image.toByteData(
              format: ui.ImageByteFormat.png,
            ))!;
            Directory(path).createSync(recursive: true);
            File('$path/station-${size.width.toInt()}.png')
                .writeAsBytesSync(data.buffer.asUint8List());
            image.dispose();
          });
        }
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.inactive,
        );
        await tester.pump();
        expect(c.previewValid, false);
        expect(c.preview.view('door').active, false);
        expect(find.text('Input stopped — start again'), findsOneWidget);
        expect(keep().onPressed, isNull);
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.resumed,
        );
        await tester.pump();
        expect(c.running, false);
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );
  }
}
