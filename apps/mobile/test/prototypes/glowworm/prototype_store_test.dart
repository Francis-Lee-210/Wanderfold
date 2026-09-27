import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_store.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_world.dart';

import 'prototype_world_test.dart' show advance;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const channel = MethodChannel('plugins.flutter.io/path_provider');
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  late Directory support;
  late PrototypeStore store;
  File snapshot() => File('${support.path}/swaybound/glowworm-p2/resume.json');

  setUp(() async {
    support = await Directory.systemTemp.createTemp('glowworm-p2-store-');
    store = PrototypeStore();
    messenger.setMockMethodCallHandler(channel, (call) async {
      expect(call.method, 'getApplicationSupportDirectory');
      return support.path;
    });
  });
  tearDown(() async {
    messenger.setMockMethodCallHandler(channel, null);
    await support.delete(recursive: true);
  });

  test(
    'new store is empty and does not promote an unfinished temporary file',
    () async {
      expect(await store.read(), isNull);
      final temporary = File(
        '${support.path}/swaybound/glowworm-p2/resume.tmp',
      );
      await temporary.parent.create(recursive: true);
      await temporary.writeAsString(
        PrototypeWorld(room: PrototypeRoom.scenic).save(),
      );
      expect(await PrototypeStore().read(), isNull);
      expect(await snapshot().exists(), false);
    },
  );

  test(
    'all ferry phases survive disk reopen paused with the same passenger',
    () async {
      final world = PrototypeWorld(room: PrototypeRoom.scenic)..paused = false;
      final phases = <FerryPhase>{};
      for (final steps in [0, 289, 361, 1000, 13401, 160]) {
        advance(world, steps, tilt: 1, horizontal: 1);
        phases.add(world.ferry);
        await store.write(world.save());
        final restored = (await PrototypeStore().read())!;
        expect(restored.ferry, world.ferry);
        expect(restored.passenger, world.passenger);
        expect(restored.boatX, world.boatX);
        expect(restored.phaseTime, world.phaseTime);
        expect(restored.player.x, world.player.x);
        expect(restored.paused, true);
        expect(restored.player.velocityX, 0);
        expect(restored.player.velocityY, 0);
        expect(restored.complete, world.complete);
      }
      expect(phases, FerryPhase.values.toSet());
    },
  );

  test(
    'queued saves finish in order and read waits for the last snapshot',
    () async {
      final world = PrototypeWorld(room: PrototypeRoom.scenic)..paused = false;
      final first = store.write(world.save());
      advance(world, 289, tilt: 1);
      final second = store.write(world.save());
      advance(world, 500);
      final third = store.write(world.save());
      final restored = (await store.read())!;
      await Future.wait([first, second, third]);
      expect(restored.ferry, FerryPhase.cruise);
      expect(restored.phaseTime, world.phaseTime);
      expect(await snapshot().readAsString(), world.save());
      expect(
        await File('${snapshot().parent.path}/resume.tmp').exists(),
        false,
      );
    },
  );

  test('invalid save preserves previous disk state and does not poison later saves', () async {
    final world = PrototypeWorld(room: PrototypeRoom.scenic);
    await store.write(world.save());
    final before = await snapshot().readAsBytes();
    await expectLater(store.write('{broken'), throwsFormatException);
    expect(await snapshot().readAsBytes(), before);
    expect((await PrototypeStore().read())!.ferry, FerryPhase.manual);
    world.skipToDock();
    await store.write(world.save());
    final restored = (await PrototypeStore().read())!;
    expect(restored.ferry, FerryPhase.landed);
    expect(restored.paused, true);
    expect(restored.complete, false);
  });

  test(
    'corrupt and oversized disk saves fail without becoming playable',
    () async {
      await store.write(PrototypeWorld(room: PrototypeRoom.scenic).save());
      await snapshot().writeAsString('{broken');
      await expectLater(PrototypeStore().read(), throwsFormatException);
      await snapshot().writeAsString('x' * 8193);
      await expectLater(PrototypeStore().read(), throwsFormatException);
    },
  );
}
