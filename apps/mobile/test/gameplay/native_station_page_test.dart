import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/gameplay/station_scene_preview.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/presentation/paper_palette.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../support/v2_room.dart';

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  const methods = MethodChannel('swaybound/sensors/methods');
  const events = MethodChannel('swaybound/sensors/events');
  late List<String> calls;
  late bool microphoneAllowed;
  late bool failStart;
  final evidence = Platform.environment['SWAYBOUND_STATION_CAPTURE'];

  setUpAll(() async {
    if (evidence == null) return;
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

  Future<void> capture(WidgetTester tester, String name) async {
    if (evidence == null) return;
    await tester.pump(const Duration(milliseconds: 250));
    final boundary = tester.renderObject<RenderRepaintBoundary>(
      find.byKey(const ValueKey('native-station-capture')),
    );
    await tester.runAsync(() async {
      final image = await boundary.toImage();
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      Directory(evidence).createSync(recursive: true);
      File('$evidence/$name.png').writeAsBytesSync(bytes.buffer.asUint8List());
      image.dispose();
    });
  }

  setUp(() {
    calls = [];
    microphoneAllowed = false;
    failStart = false;
    final clock = Stopwatch()..start();
    binding.defaultBinaryMessenger.setMockMethodCallHandler(methods, (
      call,
    ) async {
      calls.add(call.method);
      switch (call.method) {
        case 'probe':
          return {
            for (final family in SensorFamily.values)
              family.name: {
                'support': 'available',
                'permission': family == SensorFamily.microphone
                    ? microphoneAllowed
                          ? 'granted'
                          : 'required'
                    : 'notRequired',
                'reason': '',
              },
          };
        case 'requestAccess':
          expect(call.arguments, {'family': 'microphone'});
          microphoneAllowed = true;
          return null;
        case 'readClock':
          return 1000000 + clock.elapsedMicroseconds;
        case 'start':
          if (failStart) throw PlatformException(code: 'INVALID_SENSOR_START');
          return null;
        case 'stop':
          return null;
        default:
          throw StateError('Unexpected sensor method ${call.method}');
      }
    });
    binding.defaultBinaryMessenger.setMockMethodCallHandler(
      events,
      (_) async => null,
    );
  });

  tearDown(() {
    binding.defaultBinaryMessenger.setMockMethodCallHandler(methods, null);
    binding.defaultBinaryMessenger.setMockMethodCallHandler(events, null);
  });

  Future<void> open(WidgetTester tester, ComponentKind kind) async {
    tester.view.physicalSize = const Size(568, 320);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final room = V2Room()..add(kind, 'mechanism', 4, 10);
    final level = LevelSimulation.fromV2(room.level);
    for (var i = 0; i < 20; i++) {
      level.step(PlayerInputFrame.idle);
    }
    level.setPaused(true);
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(
          fontFamily: evidence != null ? 'Roboto' : null,
          colorScheme: ColorScheme.fromSeed(
            seedColor: PaperPalette.moss,
            primary: PaperPalette.ink,
            surface: PaperPalette.paper,
            secondary: PaperPalette.light,
          ),
          scaffoldBackgroundColor: PaperPalette.mist,
        ),
        home: RepaintBoundary(
          key: const ValueKey('native-station-capture'),
          child: StationPage(
            level: level,
            ids: const ['mechanism'],
            replays: {},
            onConfirmed: (_) {},
            preferences: const PlayerPreferences(
              defaultStationInput: DefaultStationInput.native,
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();
  }

  testWidgets(
    'native Start reaches the platform and keeps waiting status visible on a short phone',
    (tester) async {
      await open(tester, ComponentKind.foldingBridge);
      await tester.tap(find.text('Start input'));
      await tester.pump();
      await tester.pump();
      final c = tester
          .widget<StationScenePreview>(find.byType(StationScenePreview))
          .controller;
      expect(c.sensor!.running, isTrue);
      expect(c.running, isTrue);
      expect(calls, contains('start'));
      expect(calls, isNot(contains('requestAccess')));
      expect(
        find.text('Waiting for phone input').hitTestable(),
        findsOneWidget,
        reason: 'A running source without samples must show its waiting/calibration state beside Start, without scrolling.',
      );
      await capture(tester, 'native-station-waiting-568x320');
      await tester.tap(find.byKey(const ValueKey('station-native-status')));
      await tester.pump();
      expect(
        find.text(c.sensor!.signal(ChannelSource.tiltX).reason),
        findsWidgets,
      );
      await tester.tap(find.text('Close'));
      await tester.pump();
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );

  testWidgets(
    'microphone authorization is the visible primary action before capture',
    (tester) async {
      await open(tester, ComponentKind.echoBellows);
      final permission = find.textContaining(
        RegExp(r'^(Allow|Request) microphone( access)?$'),
      );
      expect(
        permission.hitTestable(),
        findsOneWidget,
        reason: 'The action required to use the station must not be below the scroll fold.',
      );
      expect(calls, isNot(contains('requestAccess')));
      expect(calls, isNot(contains('start')));
      await capture(tester, 'native-station-permission-568x320');
      await tester.tap(permission);
      await tester.pump();
      await tester.pump();
      expect(calls.where((call) => call == 'requestAccess'), hasLength(1));
      expect(
        calls,
        isNot(contains('start')),
        reason: 'Granting access must not start recording.',
      );
      expect(find.text('Start input').hitTestable(), findsOneWidget);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );

  testWidgets(
    'a platform start failure remains visible without opening input details',
    (tester) async {
      failStart = true;
      await open(tester, ComponentKind.foldingBridge);
      await tester.tap(find.text('Start input'));
      await tester.pump();
      await tester.pump();
      expect(
        find.text('Input interrupted — restart').hitTestable(),
        findsOneWidget,
      );
      final c = tester
          .widget<StationScenePreview>(find.byType(StationScenePreview))
          .controller;
      expect(c.running, isFalse);
      expect(c.sensor!.running, isFalse);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
}
