import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_scope.dart';
import 'package:journalocracy_mobile/sensors/sensor_features.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../preferences/preferences_test.dart' show MemoryPreferencesStorage;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart';
import '../support/v2_room.dart';

Future<void> _flush(WidgetTester tester) async {
  await tester.pump();
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 30));
}

void _expectCleanGame(LevelGame game) {
  expect(game.simulation.paused, isFalse);
  expect(find.byKey(const ValueKey('sensor-gameplay-hint')), findsOneWidget);
  expect(find.byType(StationPage), findsNothing);
  expect(find.textContaining('Equivalent controls'), findsNothing);
  expect(find.text('Touch controls'), findsNothing);
  expect(
    find.byKey(const ValueKey('open-native-mechanism-control')),
    findsNothing,
  );
  expect(find.byKey(const ValueKey('open-mechanism-control')), findsNothing);
  expect(find.byType(Slider), findsNothing);
}

void main() {
  for (final kind in [
    ComponentKind.railPlatform,
    ComponentKind.windField,
    ComponentKind.foldingBridge,
    ComponentKind.stabilityBridge,
    ComponentKind.compassBridge,
    ComponentKind.prismBridge,
    ComponentKind.resonanceSwitch,
    ComponentKind.echoBellows,
    ComponentKind.rhythmLock,
    ComponentKind.pitchBloom,
    ComponentKind.quietCrystal,
    ComponentKind.colourLens,
    ComponentKind.shadowGate,
    ComponentKind.proximityWard,
    ComponentKind.ambientBloom,
    ComponentKind.pressureLift,
    ComponentKind.regionStar,
  ]) {
    testWidgets(
      '${kind.name} starts its authorized native family in play despite the legacy touch default',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final storage = MemoryPreferencesStorage()
          ..value = const PlayerPreferences(
            defaultStationInput: DefaultStationInput.equivalent,
          );
        final preferences = PreferencesController(storage: () async => storage);
        await preferences.load();
        addTearDown(preferences.dispose);
        final room = V2Room()..add(kind, 'mechanism', 12, 8);
        final devices = <FakeDevice>[];
        await tester.pumpWidget(
          PreferencesScope(
            controller: preferences,
            child: MaterialApp(
              home: LevelScreen.v2(
                document: room.level,
                audio: AudioProbe(),
                sensorDevice: () {
                  final device = FakeDevice();
                  devices.add(device);
                  return device;
                },
                sensorClockUs: () => 0,
              ),
            ),
          ),
        );
        await tester.pump();
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        for (var i = 0; i < 10; i++) {
          game.update(1 / 60);
        }
        await _flush(tester);
        expect(game.simulation.nearbyStations, contains('mechanism'));
        _expectCleanGame(game);
        if (kind == ComponentKind.colourLens) {
          expect(devices, isEmpty);
          await tester.tap(find.text('Start aiming'));
          await _flush(tester);
        }
        final captures = devices.where((device) => device.starts > 0);
        expect(captures, hasLength(1));
        final source =
            ComponentCatalogue.standard.components[kind]!.sources.first;
        expect(captures.single.requested, familiesFor([source]));
        expect(
          devices.fold(0, (sum, device) => sum + device.accessRequests),
          0,
        );
        expect(
          game.simulation.mechanisms!.view('mechanism').inputValue,
          isNull,
          reason: 'Starting an available sensor cannot invent a reading.',
        );
        await tester.pumpWidget(const SizedBox.shrink());
        await _flush(tester);
        expect(devices.any((device) => device.active), isFalse);
        expect(tester.takeException(), isNull);
      },
    );
  }

  for (final (kind, family, label) in [
    (ComponentKind.colourLens, SensorFamily.camera, 'camera'),
    (ComponentKind.echoBellows, SensorFamily.microphone, 'microphone'),
    (ComponentKind.regionStar, SensorFamily.location, 'device region'),
  ]) {
    testWidgets(
      '$label first access uses the same hint without opening controls',
      (tester) async {
        tester.view.physicalSize = const Size(844, 390);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final grants = <SensorFamily>{};
        final devices = <FakeDevice>[];
        final room = V2Room()..add(kind, 'mechanism', 12, 8);
        await tester.pumpWidget(
          MaterialApp(
            home: LevelScreen.v2(
              document: room.level,
              audio: AudioProbe(),
              sensorDevice: () {
                final device = _PermissionDevice(family, grants);
                devices.add(device);
                return device;
              },
              sensorClockUs: () => 0,
            ),
          ),
        );
        await tester.pump();
        final game = tester
            .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
            .game!;
        for (var i = 0; i < 10; i++) {
          game.update(1 / 60);
        }
        await _flush(tester);
        _expectCleanGame(game);
        expect(
          find.text(
            kind == ComponentKind.colourLens
                ? 'Start aiming'
                : 'Tap to allow $label',
          ),
          findsOneWidget,
        );
        expect(devices.every((device) => device.starts == 0), isTrue);
        expect(devices.every((device) => device.accessRequests == 0), isTrue);

        await tester.tap(
          kind == ComponentKind.colourLens
              ? find.text('Start aiming')
              : find.byKey(const ValueKey('sensor-gameplay-hint')),
        );
        await _flush(tester);
        _expectCleanGame(game);
        expect(
          devices.fold(0, (sum, device) => sum + device.accessRequests),
          1,
        );
        expect(devices.where((device) => device.active), hasLength(1));
        expect(grants, contains(family));
        expect(game.simulation.mechanisms!.view('mechanism').active, isFalse);
        await tester.pumpWidget(const SizedBox.shrink());
        await _flush(tester);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets(
    'unsupported phone light sensing stays explicit without substitute controls',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final room = V2Room()..add(ComponentKind.ambientBloom, 'flower', 12, 8);
      final devices = <FakeDevice>[];
      await tester.pumpWidget(
        MaterialApp(
          home: LevelScreen.v2(
            document: room.level,
            audio: AudioProbe(),
            sensorDevice: () {
              final device = _UnavailableLight();
              devices.add(device);
              return device;
            },
            sensorClockUs: () => 0,
          ),
        ),
      );
      await tester.pump();
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      for (var i = 0; i < 10; i++) {
        game.update(1 / 60);
      }
      await _flush(tester);
      _expectCleanGame(game);
      expect(find.textContaining('unavailable'), findsOneWidget);
      expect(devices.every((device) => device.starts == 0), isTrue);
      expect(devices.every((device) => device.accessRequests == 0), isTrue);
      expect(game.simulation.mechanisms!.view('flower').active, isFalse);
      await tester.pumpWidget(const SizedBox.shrink());
      await _flush(tester);
      expect(tester.takeException(), isNull);
    },
  );
}

class _PermissionDevice extends FakeDevice {
  _PermissionDevice(SensorFamily family, this.grants) {
    if (!grants.contains(family)) this.required.add(family);
  }
  final Set<SensorFamily> grants;

  @override
  Future<void> requestAccess(SensorFamily family) async {
    await super.requestAccess(family);
    grants.add(family);
  }
}

class _UnavailableLight extends FakeDevice {
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    ...await super.probe(),
    SensorFamily.ambientLight: const SensorCapability(
      SensorFamily.ambientLight,
      SensorSupport.unavailable,
      SensorPermission.notRequired,
      'This phone does not expose native ambient light.',
    ),
  };
}
