import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/preferences/preferences_storage.dart';

class MemoryPreferencesStorage implements PreferencesStorage {
  PlayerPreferences value = const PlayerPreferences();
  bool failRead = false, failWrite = false;
  int preserved = 0, concurrent = 0, peak = 0;
  Completer<void>? gate;
  final writes = <PlayerPreferences>[];
  @override
  Future<PlayerPreferences> read() async {
    if (failRead) throw const FormatException('future version');
    return value;
  }

  @override
  Future<void> write(PlayerPreferences next) async {
    concurrent++;
    if (concurrent > peak) peak = concurrent;
    writes.add(next);
    try {
      await gate?.future;
      if (failWrite) throw const FileSystemException('fixture disk full');
      value = next;
    } finally {
      concurrent--;
    }
  }

  @override
  Future<void> preserveUnreadable() async {
    preserved++;
    failRead = false;
  }
}

void main() {
  test(
    'v2 migrates independent control fields and preserves its original file',
    () async {
      final directory = await Directory.systemTemp.createTemp('wanderfold-v2-');
      addTearDown(() => directory.delete(recursive: true));
      final old = File('${directory.path}/preferences.v2.json');
      final current = File('${directory.path}/preferences.v3.json');
      final row =
          const PlayerPreferences(
              controlSize: ControlSize.large,
              mirrorControls: true,
              tapToHold: true,
              volume: 23,
              controlLift: 24,
            ).toJson()
            ..removeWhere(
              (key, _) => [
                'joystickDiameter',
                'actionDiameter',
                'joystickOpacity',
                'actionOpacity',
                'actionX',
                'actionY',
              ].contains(key),
            )
            ..['schemaVersion'] = 2;
      final original = jsonEncode(row);
      await old.writeAsString(original);
      final loaded = await FilePreferencesStorage(
        current,
        previousFile: old,
      ).read();
      expect(loaded.joystickDiameter, 88);
      expect(loaded.actionDiameter, 88);
      expect(loaded.tapToHold && loaded.mirrorControls, isTrue);
      expect(loaded.volume, 23);
      expect(loaded.actionY, lessThan(.86));
      expect(await old.readAsString(), original);
      expect(
        (await FilePreferencesStorage(current).read()).toJson(),
        loaded.toJson(),
      );
    },
  );
  test('control draft writes once, waits for persistence and preserves concurrent audio edits', () async {
    final store = MemoryPreferencesStorage()..gate = Completer<void>();
    final controller = PreferencesController(storage: () async => store);
    addTearDown(controller.dispose);
    await controller.load();
    final draft = controller.value.copyWith(
      actionDiameter: 110,
      joystickOpacity: .3,
      mirrorControls: true,
    );
    final saving = controller.saveControls(draft);
    await Future<void>.delayed(Duration.zero);
    expect(
      controller.value.actionDiameter,
      76,
      reason: 'Unconfirmed persistence does not apply the draft.',
    );
    controller.update(controller.value.copyWith(volume: 19));
    store.gate!.complete();
    expect(await saving, isTrue);
    expect(store.peak, 1);
    expect(store.value.actionDiameter, 110);
    expect(store.value.volume, 19);
    expect(controller.value.volume, 19);
    expect(controller.dirty, isFalse);
  });
  test('failed control Save keeps the draft out of active preferences and can retry', () async {
    final store = MemoryPreferencesStorage()..failWrite = true;
    final controller = PreferencesController(storage: () async => store);
    addTearDown(controller.dispose);
    await controller.load();
    final draft = controller.value.copyWith(actionX: .2, mirrorControls: true);
    expect(await controller.saveControls(draft), isFalse);
    expect(controller.value.mirrorControls, isFalse);
    expect(controller.controlsError, contains('preview is kept'));
    store.failWrite = false;
    expect(await controller.saveControls(draft), isTrue);
    expect(store.value.mirrorControls, isTrue);
    store.failRead = true;
    await controller.load();
    final writes = store.writes.length;
    expect(await controller.saveControls(draft.copyWith(actionX: .4)), isFalse);
    expect(store.writes.length, writes);
  });
  test(
    'v1 settings migrate to a new file without replacing original bytes',
    () async {
      final directory = await Directory.systemTemp.createTemp(
        'swaybound-audio-preferences-',
      );
      addTearDown(() => directory.delete(recursive: true));
      final old = File('${directory.path}/preferences.v1.json');
      final file = File('${directory.path}/preferences.v2.json');
      final row =
          const PlayerPreferences(
              tapToHold: true,
              haptics: false,
              mirrorControls: true,
              motionSensitivity: 175,
            ).toJson()
            ..remove('music')
            ..remove('soundEffects')
            ..remove('volume')
            ..remove('joystickDiameter')
            ..remove('actionDiameter')
            ..remove('joystickOpacity')
            ..remove('actionOpacity')
            ..remove('actionX')
            ..remove('actionY')
            ..['schemaVersion'] = 1;
      final bytes = jsonEncode(row);
      await old.writeAsString(bytes);
      final store = FilePreferencesStorage(file, legacyFile: old);
      final loaded = await store.read();
      expect(loaded.tapToHold && loaded.mirrorControls, isTrue);
      expect(loaded.motionSensitivity, 175);
      expect(loaded.haptics, isFalse);
      expect(loaded.volume, 70);
      expect(loaded.music && loaded.soundEffects, isTrue);
      expect(await old.readAsString(), bytes);
      expect(jsonDecode(await file.readAsString())['schemaVersion'], 3);
      await store.write(loaded.copyWith(volume: 0, music: false));
      final reopened = await FilePreferencesStorage(
        file,
        legacyFile: old,
      ).read();
      expect(reopened.volume, 0);
      expect(reopened.music, isFalse);
      expect(await old.readAsString(), bytes);
    },
  );

  test(
    'v1 migration rejects unknown fields and v2 rejects missing audio settings',
    () {
      final legacy = const PlayerPreferences().toJson()
        ..remove('music')
        ..remove('soundEffects')
        ..remove('volume')
        ..remove('joystickDiameter')
        ..remove('actionDiameter')
        ..remove('joystickOpacity')
        ..remove('actionOpacity')
        ..remove('actionX')
        ..remove('actionY')
        ..['schemaVersion'] = 1;
      expect(PlayerPreferences.decode(jsonEncode(legacy)).volume, 70);
      expect(
        () => PlayerPreferences.decode(jsonEncode({...legacy, 'music': true})),
        throwsFormatException,
      );
      expect(
        () => PlayerPreferences.decode(
          jsonEncode({...legacy, 'schemaVersion': 2}),
        ),
        throwsFormatException,
      );
    },
  );

  test(
    'preferences round trip with strict version, fields and bounded values',
    () {
      const p = PlayerPreferences(
        tapToHold: true,
        controlSize: ControlSize.large,
        controlInset: 32,
        controlLift: 24,
        mirrorControls: true,
        reducedMotion: true,
        motionSensitivity: 175,
        defaultStationInput: DefaultStationInput.native,
        haptics: false,
      );
      expect(PlayerPreferences.decode(p.encode()).toJson(), p.toJson());
      for (final entry in {
        'schemaVersion': 4,
        'volume': 101,
        'music': 1,
        'controlSize': 'giant',
        'motionSensitivity': 201,
        'tapToHold': 'true',
        'controlLift': -8,
        'controlInset': 9,
        'defaultStationInput': 'replay',
      }.entries) {
        final row = {...p.toJson(), entry.key: entry.value};
        expect(
          () => PlayerPreferences.decode(jsonEncode(row)),
          throwsFormatException,
        );
      }
      expect(
        () => PlayerPreferences.decode(jsonEncode({...p.toJson(), 'extra': 1})),
        throwsFormatException,
      );
      expect(() => PlayerPreferences.decode(' ' * 2049), throwsFormatException);
      expect(
        () => const PlayerPreferences(controlLift: 1000).encode(),
        throwsFormatException,
      );
    },
  );

  test('actual file writes are reopenable; explicit reset preserves unreadable bytes', () async {
    final directory = await Directory.systemTemp.createTemp(
      'swaybound-preferences-test.',
    );
    addTearDown(() => directory.delete(recursive: true));
    final file = File('${directory.path}/nested/preferences.v1.json');
    final store = FilePreferencesStorage(file);
    expect((await store.read()).tapToHold, isFalse);
    const p = PlayerPreferences(tapToHold: true, controlInset: 24);
    await store.write(p);
    expect((await FilePreferencesStorage(file).read()).toJson(), p.toJson());
    expect(await File('${file.path}.tmp').exists(), isFalse);
    await file.writeAsString('{"schemaVersion":999,"keep":"original bytes"}');
    final original = await file.readAsBytes();
    final controller = PreferencesController(storage: () async => store);
    addTearDown(controller.dispose);
    await controller.load();
    controller.update(controller.value.copyWith(mirrorControls: true));
    await controller.retrySave();
    expect(await file.readAsBytes(), original);
    await controller.restoreDefaults();
    final archived = (await file.parent.list().toList())
        .whereType<File>()
        .singleWhere((p) => p.path.contains('.preserved-'));
    expect(await archived.readAsBytes(), original);
    expect((await store.read()).toJson(), const PlayerPreferences().toJson());
  });

  test('queued edits apply immediately, serialize writes and preserve the final revision', () async {
    final store = MemoryPreferencesStorage()..gate = Completer<void>();
    final controller = PreferencesController(storage: () async => store);
    addTearDown(controller.dispose);
    await controller.load();
    controller.update(controller.value.copyWith(tapToHold: true));
    await Future<void>.delayed(Duration.zero);
    controller.update(controller.value.copyWith(controlLift: 8));
    controller.update(controller.value.copyWith(controlLift: 24));
    expect(controller.value.controlLift, 24);
    expect(controller.saving, isTrue);
    expect(store.writes, hasLength(1));
    store.gate!.complete();
    await controller.retrySave();
    expect(store.peak, 1);
    expect(store.writes, hasLength(2));
    expect(store.value.tapToHold, isTrue);
    expect(store.value.controlLift, 24);
    expect(controller.dirty, isFalse);
    final reopened = PreferencesController(storage: () async => store);
    addTearDown(reopened.dispose);
    await reopened.load();
    expect(reopened.value.toJson(), controller.value.toJson());
  });

  test('save failure retains active preferences and a retry writes the latest value', () async {
    final store = MemoryPreferencesStorage()..failWrite = true;
    final controller = PreferencesController(storage: () async => store);
    addTearDown(controller.dispose);
    await controller.load();
    controller.update(controller.value.copyWith(mirrorControls: true));
    await controller.retrySave();
    expect(controller.value.mirrorControls, isTrue);
    expect(controller.dirty, isTrue);
    expect(controller.error, contains('could not be saved'));
    store.failWrite = false;
    controller.update(controller.value.copyWith(motionSensitivity: 150));
    await controller.retrySave();
    expect(controller.error, isNull);
    expect(controller.dirty, isFalse);
    expect(store.value.motionSensitivity, 150);
    expect(store.value.mirrorControls, isTrue);
  });

  test(
    'failed reads prohibit implicit writes until explicit defaults restoration',
    () async {
      final store = MemoryPreferencesStorage()..failRead = true;
      final controller = PreferencesController(storage: () async => store);
      addTearDown(controller.dispose);
      await controller.load();
      controller.update(controller.value.copyWith(tapToHold: true));
      await controller.retrySave();
      expect(controller.readFailed, isTrue);
      expect(controller.value.tapToHold, isTrue);
      expect(store.writes, isEmpty);
      await controller.restoreDefaults();
      expect(store.preserved, 1);
      expect(controller.readFailed, isFalse);
      expect(controller.dirty, isFalse);
      expect(store.value.toJson(), const PlayerPreferences().toJson());
    },
  );

  test(
    'disposal during a write completes without notifying a disposed owner',
    () async {
      final store = MemoryPreferencesStorage()..gate = Completer<void>();
      final controller = PreferencesController(storage: () async => store);
      await controller.load();
      controller.update(controller.value.copyWith(reducedMotion: true));
      final saving = controller.retrySave();
      await Future<void>.delayed(Duration.zero);
      controller.dispose();
      store.gate!.complete();
      await saving;
      expect(store.value.reducedMotion, isTrue);
    },
  );
}
