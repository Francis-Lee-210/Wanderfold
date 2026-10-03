import '../support/touch_controls.dart';


import 'dart:convert';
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
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/gameplay/sensor_gameplay_hint.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../campaign/campaign_widget_test.dart' show routeFrames;
import '../support/v2_room.dart';
import '../support/game_audio.dart';
import '../support/level_recovery.dart';
import '../sensors/sensor_session_test.dart' show FakeDevice;

Future<LevelGame> _open(
  WidgetTester tester,
  LevelDocumentV2 document, {
  _NativeGameSensors? sensors,
  PreferencesController? preferences,
}) async {
  final native = sensors ?? _NativeGameSensors();
  final app = MaterialApp(
    theme: Platform.environment['SWAYBOUND_GATELESS_CAPTURE'] == null
        ? null
        : ThemeData(fontFamily: 'Roboto'),
    home: RepaintBoundary(
      key: const ValueKey('level-feedback-capture'),
      child: LevelScreen.v2(
        document: document,
        audio: AudioProbe(),
        sensorDevice: native.create,
        sensorClockUs: () => native.now,
      ),
    ),
  );
  await tester.pumpWidget(
    preferences == null
        ? app
        : PreferencesScope(controller: preferences, child: app),
  );
  await tester.pump();
  return tester.widget<GameWidget>(find.byType(GameWidget<LevelGame>)).game
      as LevelGame;
}

void main() {
  testWidgets(
    'native compass opens its gate in play and Retry clears the saved result',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final room = V2Room()
        ..add(
          ComponentKind.compassBeacon,
          'beacon',
          4,
          16,
          parameters: {'target': 250, 'latch': true},
        )
        ..add(ComponentKind.gate, 'door', 9, 14)
        ..link('beacon', 'active', 'door', 'open');
      final sensors = _NativeGameSensors();
      final game = await _open(tester, room.level, sensors: sensors);
      for (var i = 0; i < 10; i++) {
        game.update(1 / 60);
      }
      await sensors.flush(tester);
      expect(
        find.byKey(const ValueKey('sensor-gameplay-hint')),
        findsOneWidget,
      );
      expect(find.textContaining('Equivalent controls'), findsNothing);
      await sensors.frames(tester, {
        SensorReadingKind.gravity: [0, 0, -1],
        SensorReadingKind.magneticField: [0, 40, -8],
      }, 100);
      expect(game.simulation.mechanisms!.view('door').active, isTrue);
      expect(game.simulation.paused, isFalse);
      expect(find.byType(StationPage), findsNothing);
      expect(sensors.devices.any((device) => device.active), isFalse);
      await tester.tap(find.byTooltip('Restart options'));
      await confirmFullRestart(tester);
      await sensors.flush(tester);
      expect(game.simulation.mechanisms!.view('door').active, isFalse);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await sensors.flush(tester);
    },
  );
  if (Platform.environment['SWAYBOUND_GATELESS_CAPTURE'] != null) {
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
  testWidgets(
    'a locked folding bridge replaces the tilt action with a crossing cue until Retry',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      Future<void> capture(String name) async {
        final path = Platform.environment['SWAYBOUND_GATELESS_CAPTURE'];
        if (path == null) return;
        final boundary = tester.renderObject<RenderRepaintBoundary>(
          find.byKey(const ValueKey('level-feedback-capture')),
        );
        await tester.runAsync(() async {
          final image = await boundary.toImage();
          final data = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!;
          Directory(path).createSync(recursive: true);
          File('$path/$name.png').writeAsBytesSync(data.buffer.asUint8List());
          image.dispose();
        });
      }

      final document = LevelDocumentV2.parse(
        jsonDecode(
          File('assets/levels/prism-crossing.v2.json').readAsStringSync(),
        ),
      );
      final sensors = _NativeGameSensors();
      final game = await _open(tester, document, sensors: sensors);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var frame = 0; frame < 34; frame++) {
        game.update(1 / 60);
      }
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      for (var frame = 0; frame < 10; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      expect(game.simulation.nearbyStations, contains('folding-bridge'));
      await sensors.flush(tester);
      await sensors.frames(tester, {
        SensorReadingKind.gravity: [0, 0, -1],
      }, 75);
      expect(
        find.text('Tilt right to lower the bridge'),
        findsOneWidget,
        reason:
            'Hint=${tester.widget<SensorGameplayHint>(find.byType(SensorGameplayHint)).text}; devices=${sensors.devices.map((d) => (d.active, d.starts, d.time))}; input=${game.simulation.mechanisms!.view('folding-bridge').inputValue}',
      );
      await capture('upright');
      final angle = 25 * math.pi / 180;
      await sensors.frames(tester, {
        SensorReadingKind.gravity: [0, math.sin(angle), -math.cos(angle)],
      }, 100);
      expect(game.simulation.mechanisms!.view('folding-bridge').active, isTrue);
      expect(
        find.byKey(const ValueKey('sensor-gameplay-hint')),
        findsOneWidget,
      );
      expect(find.textContaining('locked'), findsOneWidget);
      expect(find.byType(StationPage), findsNothing);
      expect(find.text('Tilt right to lower the bridge'), findsNothing);
      expect(sensors.devices.any((device) => device.active), isFalse);
      await capture('locked');
      for (var frame = 0; frame < 90; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      expect(find.textContaining('locked'), findsOneWidget);
      await tester.tap(find.byTooltip('Restart options'));
      await confirmFullRestart(tester);
      await tester.pump();
      expect(game.simulation.mechanisms!.view('folding-bridge').locked, false);
      expect(find.textContaining('gold mark'), findsOneWidget);
      expect(find.textContaining('locked'), findsNothing);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );
  testWidgets(
    'Back cancels a diagnostic station preview without changing its parent world',
    (tester) async {
      final level = await openDiagnosticStation(
        tester,
        (V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10)).level,
      );
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      await tester.ensureVisible(find.text('Start input'));
      await tester.tap(find.text('Start input'));
      await tester.pump();
      await tester.ensureVisible(find.byType(Slider));
      final slider = tester.getRect(find.byType(Slider));
      await tester.tapAt(Offset(slider.right - 18, slider.center.dy));
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 17));
      }
      expect(level.paused, true);
      await tester.pageBack();
      await tester.pump();
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(find.textContaining('Control · '), findsNothing);
      expect(level.paused, false);
      expect(level.mechanisms!.view('rail').x, 160);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );

  testWidgets(
    'diagnostic station records equivalent input, replays it and applies only the confirmed result',
    (tester) async {
      String? copied;
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        (call) async {
          if (call.method == 'Clipboard.setData') {
            copied = (call.arguments as Map)['text'] as String;
          }
          return null;
        },
      );
      addTearDown(
        () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          SystemChannels.platform,
          null,
        ),
      );
      final room = V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10);
      final level = await openDiagnosticStation(tester, room.level);
      await tester.pump();
      expect(level.nearbyStations, contains('rail'));
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.textContaining('Control · '), findsOneWidget);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Start input'),
            )
            .onPressed,
        isNull,
      );
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Start input'),
            )
            .onPressed,
        isNotNull,
      );
      final time = level.elapsedSeconds;
      await tester.ensureVisible(find.text('Start input'));
      await tester.tap(find.text('Start input'));
      await tester.pump();
      await tester.ensureVisible(find.byType(Slider));
      final slider = tester.getRect(find.byType(Slider));
      await tester.tapAt(Offset(slider.right - 18, slider.center.dy));
      for (var i = 0; i < 45; i++) {
        await tester.pump(const Duration(milliseconds: 17));
      }
      expect(level.elapsedSeconds, time);
      expect(level.mechanisms!.view('rail').x, 160);
      await tester.ensureVisible(find.byTooltip('Stop input'));
      await tester.tap(find.byTooltip('Stop input'));
      await tester.pump();
      await tester.ensureVisible(find.text('Input details & replay'));
      await tester.tap(find.text('Input details & replay'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));
      await tester.ensureVisible(find.text('Copy input replay'));
      await tester.tap(find.text('Copy input replay'));
      await tester.pump();
      expect(copied, contains(room.level.contentHash));
      await tester.ensureVisible(find.text('Import replay'));
      await tester.tap(find.text('Import replay'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      await tester.enterText(find.byType(TextField), copied!);
      await tester.tap(find.text('Validate replay'));
      await tester.pump();
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(tester.takeException(), isNull);
      expect(
        find.text('Input replay loaded. Select Replay and Start.'),
        findsOneWidget,
      );
      await tester.ensureVisible(
        find.byType(DropdownButtonFormField<StationInputMode>),
      );
      await tester.tap(find.byType(DropdownButtonFormField<StationInputMode>));
      await tester.pump();
      await tester.tap(find.text('Input replay').last);
      await tester.pump();
      await tester.ensureVisible(find.text('Start input'));
      await tester.tap(find.text('Start input'));
      await tester.pump();
      for (var i = 0; i < 60; i++) {
        await tester.pump(const Duration(milliseconds: 17));
      }
      expect(find.textContaining('Replay finished'), findsOneWidget);
      await tester.ensureVisible(find.text('Keep result & play'));
      expect(
        tester
            .widget<FilledButton>(
              find.widgetWithText(FilledButton, 'Keep result & play'),
            )
            .onPressed,
        isNotNull,
      );
      await tester.tap(find.text('Keep result & play'));
      await tester.pump();
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(
        find.text('The station changed. Start again before keeping a result.'),
        findsNothing,
      );
      expect(find.textContaining('Control · '), findsNothing);
      expect(level.mechanisms!.view('rail').x, greaterThan(160));
      expect(level.paused, false);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );

  testWidgets(
    'bundled workshop bytes retain browser export identity and finish through the game surface',
    (tester) async {
      final bytes = File('assets/levels/workshop-trial.v2.json')
          .readAsBytesSync();
      expect(
        bytes,
        File('../../docs/evidence/2026-09-08-editor/authored-map.v2.json')
            .readAsBytesSync(),
      );
      final document = LevelDocumentV2.parse(jsonDecode(utf8.decode(bytes)));
      final game = await _open(tester, document);
      expect(
        game.contentHash,
        '552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645',
      );
      expect(game.worldInputProvider!(1).samples, isEmpty);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD);
      for (var frame = 0; frame < 350; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      expect(find.text('Light restored'), findsOneWidget);
      expect(game.simulation.phase, LevelPhase.completed);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
    },
  );

  testWidgets(
    'native rail input leaves movement idle and pause clears capture before Continue',
    (tester) async {
      final room = V2Room()..add(ComponentKind.railPlatform, 'rail', 10, 10);
      final sensors = _NativeGameSensors();
      final game = await _open(tester, room.level, sensors: sensors);
      for (var i = 0; i < 10; i++) {
        game.update(1 / 60);
      }
      await sensors.flush(tester);
      await sensors.frames(tester, {
        SensorReadingKind.gravity: [0, 0, -1],
      }, 45);
      final x = game.simulation.player.x;
      final angle = 20 * math.pi / 180;
      await sensors.frames(tester, {
        SensorReadingKind.gravity: [0, math.sin(angle), -math.cos(angle)],
      }, 30);
      expect(game.simulation.mechanisms!.view('rail').x, greaterThan(320));
      expect(game.simulation.player.x, x);
      expect(game.inputProvider().jumpPressed, isFalse);
      expect(find.textContaining('Equivalent controls'), findsNothing);
      expect(find.byType(Slider), findsNothing);
      await tester.tap(find.byTooltip('Pause level'));
      await sensors.flush(tester);
      expect(sensors.devices.any((device) => device.active), isFalse);
      expect(
        game.worldInputProvider!(game.simulation.ticks + 1).samples,
        isEmpty,
      );
      final stopped = game.simulation.mechanisms!.view('rail').x;
      game.update(1);
      expect(game.simulation.mechanisms!.view('rail').x, stopped);
      await tester.tap(find.text('Continue'));
      await sensors.flush(tester);
      expect(sensors.devices.where((device) => device.active), hasLength(1));
      game.update(1 / 60);
      expect(
        game.simulation.mechanisms!.view('rail').x,
        stopped,
        reason: 'The new capture has no fresh reading; old held input cannot resume.',
      );
      expect(
        find.byKey(const ValueKey('sensor-gameplay-hint')),
        findsOneWidget,
      );
      await tester.pumpWidget(const SizedBox.shrink());
      await sensors.flush(tester);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'tap-to-hold is explicit, changes direction, releases on pause and can finish with touch semantics',
    (tester) async {
      final semantics = tester.ensureSemantics();
      try {
        final preferences = PreferencesController(
          storage: () async => MemoryPreferencesStorage(),
        );
        addTearDown(preferences.dispose);
        await preferences.load();
        final game = await _open(
          tester,
          V2Room().level,
          preferences: preferences,
        );
        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        expect(find.text('Tap to hold controls'), findsNothing);
        await tester.ensureVisible(find.text('Settings'));
        await tester.tap(find.text('Settings'));
        await routeFrames(tester);
        await tester.tap(find.text('Controls'));
        await routeFrames(tester);
        await tester.tap(find.text('Tap to hold'));
        await tester.pump();
        await tester.tap(find.text('Save'));
        await routeFrames(tester);
        await tester.tap(find.text('Back'));
        await routeFrames(tester);
        expect(preferences.value.tapToHold, isTrue);
        await tester.pageBack();
        await routeFrames(tester);
        expect(game.simulation.paused, isTrue);
        await tester.ensureVisible(find.text('Continue'));
        await tester.tap(find.text('Continue'));
        await tester.pump();
        final rightAction = tester
            .widget<Semantics>(controlSemantics('Movement joystick'))
            .properties
            .customSemanticsActions!
            .keys
            .singleWhere((a) => a.label == 'Move right');
        final rightNode = tester.getSemantics(
          controlSemantics('Movement joystick'),
        );
        rightNode.owner!.performAction(
          rightNode.id,
          SemanticsAction.customAction,
          CustomSemanticsAction.getIdentifier(rightAction),
        );
        game.update(1 / 60);
        await tester.pump();
        expect(game.inputProvider().horizontal, 1);
        final leftAction = tester
            .widget<Semantics>(controlSemantics('Movement joystick'))
            .properties
            .customSemanticsActions!
            .keys
            .singleWhere((a) => a.label == 'Move left');
        final leftNode = tester.getSemantics(
          controlSemantics('Movement joystick'),
        );
        leftNode.owner!.performAction(
          leftNode.id,
          SemanticsAction.customAction,
          CustomSemanticsAction.getIdentifier(leftAction),
        );
        game.update(1 / 60);
        await tester.pump();
        expect(game.inputProvider().horizontal, -1);
        await tester.tap(find.byTooltip('Pause level'));
        await tester.pump();
        expect(game.inputProvider().horizontal, 0);
        await tester.tap(find.text('Continue'));
        await tester.pump();
        final resumedNode = tester.getSemantics(
          controlSemantics('Movement joystick'),
        );
        resumedNode.owner!.performAction(
          resumedNode.id,
          SemanticsAction.customAction,
          CustomSemanticsAction.getIdentifier(rightAction),
        );
        for (var frame = 0; frame < 350; frame++) {
          game.update(1 / 60);
        }
        await tester.pump();
        expect(find.text('Light restored'), findsOneWidget);
        expect(game.inputProvider().horizontal, 0);
      } finally {
        semantics.dispose();
      }
    },
  );

  testWidgets(
    'landscape floor and traveller remain above the physical control overlay',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final game = await _open(tester, V2Room().level);
      for (var frame = 0; frame < 180; frame++) {
        game.update(1 / 60);
      }
      await tester.pump();
      final scale = game.camera.viewfinder.zoom;
      final feet =
          (game.simulation.player.y +
              game.simulation.tuning.playerHalfHeight -
              game.camera.viewfinder.position.y) *
          scale;
      expect(
        feet,
        lessThanOrEqualTo(390 - 94),
        reason:
            'canvas=${game.canvasSize} camera=${game.camera.viewfinder.position} player=${game.simulation.player.y} inset=${game.bottomOverlayPixels} layout=${game.hasLayout}',
      );
      expect(tester.takeException(), isNull);
    },
  );
}

/// Diagnostic station coverage is deliberately separate from LevelScreen's
/// normal native-only phone interface. No physical hardware is involved here.
Future<LevelSimulation> openDiagnosticStation(
  WidgetTester tester,
  LevelDocumentV2 document,
) async {
  final level = LevelSimulation.fromV2(document);
  for (var i = 0; i < 20; i++) {
    level.step(PlayerInputFrame.idle);
  }
  level.setPaused(true);
  await tester.pumpWidget(
    MaterialApp(
      home: Builder(
        builder: (context) => Scaffold(
          body: TextButton(
            onPressed: () async {
              await Navigator.of(context).push(
                MaterialPageRoute<bool>(
                  builder: (_) => StationPage(
                    level: level,
                    ids: const ['rail'],
                    replays: {},
                    initialInput: StationInputMode.equivalent,
                    onConfirmed: (_) {},
                  ),
                ),
              );
              level.setPaused(false);
            },
            child: const Text('Open diagnostic station'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('Open diagnostic station'));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
  return level;
}

class _NativeGameSensors {
  final devices = <FakeDevice>[];
  int now = 0;

  FakeDevice create() {
    final device = FakeDevice()..time = now;
    devices.add(device);
    return device;
  }

  Future<void> flush(WidgetTester tester) async {
    await tester.pump();
    await tester.runAsync(() => Future<void>.delayed(Duration.zero));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 20));
  }

  Future<void> frames(
    WidgetTester tester,
    Map<SensorReadingKind, List<double>> readings,
    int count,
  ) async {
    for (var i = 0; i < count; i++) {
      now += 20000;
      for (final device in devices.where((device) => device.active)) {
        device.time = now;
        for (final reading in readings.entries) {
          device.emit(reading.key, reading.value);
        }
      }
      await tester.pump(const Duration(milliseconds: 20));
    }
  }
}
