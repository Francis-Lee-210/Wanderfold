import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/equivalent_controls.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/mechanism_sensor_controls.dart';
import 'package:journalocracy_mobile/gameplay/mechanism_station_entry.dart';
import 'package:journalocracy_mobile/gameplay/ride_controls.dart';
import 'package:journalocracy_mobile/gameplay/sensor_gameplay_hint.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../support/game_audio.dart';

const _captureKey = ValueKey('folding-bridge-controls-capture');

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  final captureDirectory = Platform.environment['SWAYBOUND_BRIDGE_CAPTURE'];
  const methods = MethodChannel('swaybound/sensors/methods');
  const events = MethodChannel('swaybound/sensors/events');
  late List<String> calls;

  setUpAll(() async {
    if (captureDirectory == null) return;
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
    for (final font in {
      'Roboto': 'Roboto-Regular.ttf',
      'MaterialIcons': 'MaterialIcons-Regular.otf',
    }.entries) {
      await (FontLoader(font.key)..addFont(
            File('$sdk/bin/cache/artifacts/material_fonts/${font.value}')
                .readAsBytes()
                .then(ByteData.sublistView),
          ))
          .load();
    }
  });

  setUp(() {
    calls = [];
    final clock = Stopwatch()..start();
    binding.defaultBinaryMessenger.setMockMethodCallHandler(methods, (
      call,
    ) async {
      calls.add(call.method);
      return switch (call.method) {
        'probe' => {
          for (final family in SensorFamily.values)
            family.name: {
              'support': 'available',
              'permission': 'notRequired',
              'reason': '',
            },
        },
        'readClock' => 1000000 + clock.elapsedMicroseconds,
        'start' || 'stop' => null,
        _ => throw StateError('Unexpected sensor method ${call.method}'),
      };
    });
    binding.defaultBinaryMessenger.setMockMethodCallHandler(events, (
      call,
    ) async {
      calls.add('events.${call.method}');
      return null;
    });
  });

  tearDown(() {
    binding.defaultBinaryMessenger.setMockMethodCallHandler(methods, null);
    binding.defaultBinaryMessenger.setMockMethodCallHandler(events, null);
  });

  Future<void> capture(WidgetTester tester, String name) async {
    if (captureDirectory == null) return;
    await tester.pump(const Duration(milliseconds: 250));
    final boundary = tester.renderObject<RenderRepaintBoundary>(
      find.byKey(_captureKey),
    );
    await tester.runAsync(() async {
      final image = await boundary.toImage();
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      final file = File('$captureDirectory/$name.png');
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes.buffer.asUint8List());
      image.dispose();
    });
  }

  for (final layout in [
    (
      name: 'bridge-native-hint-844x390',
      size: const Size(844, 390),
      scale: 1.0,
      large: false,
    ),
    (
      name: 'bridge-native-hint-568x320',
      size: const Size(568, 320),
      scale: 1.0,
      large: false,
    ),
    (
      name: 'bridge-native-hint-large-text',
      size: const Size(568, 320),
      scale: 1.8,
      large: true,
    ),
  ]) {
    testWidgets(
      '${layout.name} keeps one compact native hint clear of movement controls',
      (tester) async {
        final size = layout.size;
        const safe = EdgeInsets.fromLTRB(40, 0, 40, 20);
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final store = MemoryPreferencesStorage()
          ..value = PlayerPreferences(
            controlSize: layout.large
                ? ControlSize.large
                : ControlSize.standard,
            controlLift: layout.large ? 24 : 0,
            defaultStationInput: DefaultStationInput.native,
            haptics: false,
            music: false,
            soundEffects: false,
          );
        final preferences = PreferencesController(storage: () async => store);
        await preferences.load();
        addTearDown(preferences.dispose);
        final document = LevelDocumentV2.parse(
          jsonDecode(
            File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
          ),
        );
        await tester.pumpWidget(
          PreferencesScope(
            controller: preferences,
            child: MaterialApp(
              theme: ThemeData(
                fontFamily: captureDirectory == null ? null : 'Roboto',
                colorScheme: ColorScheme.fromSeed(
                  seedColor: PaperPalette.moss,
                  primary: PaperPalette.ink,
                  surface: PaperPalette.paper,
                  secondary: PaperPalette.light,
                ),
                scaffoldBackgroundColor: PaperPalette.mist,
              ),
              builder: (context, child) => MediaQuery(
                data: MediaQuery.of(context).copyWith(
                  padding: safe,
                  viewPadding: safe,
                  textScaler: TextScaler.linear(layout.scale),
                ),
                child: RepaintBoundary(key: _captureKey, child: child!),
              ),
              home: LevelScreen.v2(document: document, audio: AudioProbe()),
            ),
          ),
        );
        addTearDown(() async {
          await tester.pumpWidget(const SizedBox.shrink());
          await tester.pump();
        });
        await tester.pump();
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        // Approach the formal 1-4 shore through ordinary player movement.
        await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
        for (var frame = 0; frame < 34; frame++) {
          game.update(1 / 60);
        }
        await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
        for (var frame = 0; frame < 10; frame++) {
          game.update(1 / 60);
        }
        await tester.pump();
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
        await tester.pump();
        expect(game.simulation.nearbyStations, contains('folding-bridge'));
        expect(calls.where((method) => method == 'start'), hasLength(1));
        final hint = find.byKey(const ValueKey('sensor-gameplay-hint'));
        final jump = find.byWidgetPredicate(
          (widget) => widget is Semantics && widget.properties.label == 'JUMP',
        );
        expect(hint, findsOneWidget);
        expect(find.byType(SensorGameplayHint), findsOneWidget);
        final hintRect = tester.getRect(hint);
        final jumpRect = tester.getRect(jump);
        expect(hintRect.left, greaterThanOrEqualTo(safe.left));
        expect(hintRect.right, lessThanOrEqualTo(size.width - safe.right));
        expect(hintRect.top, lessThan(size.height / 3));
        expect(
          hintRect.bottom,
          lessThanOrEqualTo(jumpRect.top),
          reason: 'The single hint must stay clear of JUMP, including raised large controls.',
        );
        if (!layout.large) {
          expect(hintRect.height, lessThanOrEqualTo(64));
        }
        final hintText = tester.widget<Text>(
          find.descendant(of: hint, matching: find.byType(Text)),
        );
        expect(hintText.maxLines, 2);
        expect(hintText.overflow, TextOverflow.ellipsis);
        expect(hintText.semanticsLabel, hintText.data);
        expect(find.byTooltip(hintText.data!), findsOneWidget);
        expect(find.byType(EquivalentControls), findsNothing);
        expect(find.byType(MechanismSensorControls), findsNothing);
        expect(find.byType(MechanismStationEntry), findsNothing);
        expect(find.byType(RideControls), findsNothing);
        expect(find.text('Use phone tilt'), findsNothing);
        expect(find.text('Touch controls'), findsNothing);
        expect(game.simulation.paused, isFalse);
        expect(find.byType(StationPage), findsNothing);
        await capture(tester, layout.name);

        // Walking away releases capture without finding a Stop input button.
        final previousStops = calls.where((method) => method == 'stop').length;
        await tester.sendKeyDownEvent(LogicalKeyboardKey.keyA);
        for (var frame = 0; frame < 50; frame++) {
          game.update(1 / 60);
        }
        await tester.sendKeyUpEvent(LogicalKeyboardKey.keyA);
        await tester.runAsync(() => Future<void>.delayed(Duration.zero));
        await tester.pump();
        await tester.pump();
        expect(game.simulation.nearbyStations, isEmpty);
        expect(find.text('Stand on the gold mark'), findsOneWidget);
        expect(calls.where((method) => method == 'start'), hasLength(1));
        expect(
          calls.where((method) => method == 'stop').length,
          greaterThan(previousStops),
          reason: 'Leaving the gold mark must release the live native owner.',
        );
        expect(find.byType(StationPage), findsNothing);
        expect(game.simulation.paused, isFalse);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
