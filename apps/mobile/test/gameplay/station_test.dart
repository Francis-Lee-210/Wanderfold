import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_replay.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/mechanism_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../support/v2_room.dart';
import '../sensors/sensor_session_test.dart' show FakeDevice;

LevelSimulation ready(V2Room room) {
  final level = LevelSimulation.fromV2(room.level);
  for (var i = 0; i < 10; i++) {
    level.step(PlayerInputFrame.idle);
  }
  level.setPaused(true);
  return level;
}

WorldInputFrame value(
  int tick,
  ChannelSource source,
  int value, {
  int sequence = 0,
  WorldInputOrigin origin = WorldInputOrigin.synthetic,
}) => WorldInputFrame({
  source: WorldSample(
    value: value,
    tick: tick,
    sequence: sequence,
    origin: origin,
  ),
});
List<Object> state(MechanismView v) => [
  v.x,
  v.y,
  v.active,
  v.progress,
  v.seed,
  v.blocked,
  v.bridgeAngle,
  v.locked,
  v.materialized,
];

void main() {
  test('actual workshop map and simulator-exported replay open the gate and reach the exit', () {
    const directory = '../../docs/evidence/2026-09-08-stations';
    final document = LevelDocumentV2.parse(
      jsonDecode(File('$directory/authored-map.v2.json').readAsStringSync()),
    );
    expect(
      document.contentHash,
      '29a17fabc4754a7667c5b720dd52d26ae638ce77dee17a5d01aa1f26691fc9d3',
    );
    final level = LevelSimulation.fromV2(document);
    for (var i = 0; i < 10; i++) {
      level.step(PlayerInputFrame.idle);
    }
    level.setPaused(true);
    final entity = level.nearbyStations.single;
    final clip = WorldInputReplay.decode(
      File('$directory/native-simulated-region.input-replay.json')
          .readAsStringSync(),
      mapHash: document.contentHash,
      entityId: entity,
      rulesVersion: MechanismStation.rulesVersion,
    );
    expect(clip.durationTicks, 2874);
    final station = level.beginStation(entity);
    final replay = clip.play(startTick: station.tick + 1);
    while (!replay.finished) {
      station.step(replay.takeFrame(station.tick + 1));
    }
    expect(station.view.seed, 904);
    final gate = document.entities
        .singleWhere((e) => e.kind == ComponentKind.gate)
        .id;
    expect(level.mechanisms!.view(gate).active, false);
    station.confirm();
    expect(level.mechanisms!.view(gate).active, true);
    level.setPaused(false);
    for (var i = 0; i < 900; i++) {
      level.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(level.phase, LevelPhase.completed);
    expect(level.attempts, 1);
  });

  test(
    'station requires static support and pauses player, hazards and room time',
    () {
      final room = V2Room()
        ..add(ComponentKind.railPlatform, 'rail', 5, 10)
        ..add(ComponentKind.railPlatform, 'other', 15, 10);
      final level = LevelSimulation.fromV2(room.level);
      expect(level.nearbyStations, isEmpty);
      expect(() => level.beginStation('rail'), throwsStateError);
      for (var i = 0; i < 10; i++) {
        level.step(PlayerInputFrame.idle);
      }
      level.setPaused(true);
      final player = level.player;
      final time = level.elapsedSeconds;
      final fork = level.beginStation('rail');
      for (var i = 0; i < 120; i++) {
        fork.step(value(fork.tick + 1, ChannelSource.tiltX, 1000));
        level.step(
          const PlayerInputFrame(
            horizontal: 1,
            jumpHeld: true,
            jumpPressed: true,
          ),
        );
      }
      expect(fork.view.x, greaterThan(160));
      expect(level.mechanisms!.view('rail').x, 160);
      expect(level.mechanisms!.view('other').x, 480);
      expect(level.player, same(player));
      expect(level.elapsedSeconds, time);
      fork.confirm();
      expect(level.mechanisms!.view('rail').x, fork.view.x);
      expect(level.mechanisms!.view('other').x, 480);
      expect(() => fork.confirm(), throwsStateError);
    },
  );

  test(
    'cancel and restart invalidate a preview without leaking platform state',
    () {
      final level = ready(
        V2Room()..add(ComponentKind.railPlatform, 'rail', 5, 10),
      );
      final cancelled = level.beginStation('rail');
      cancelled.step(value(cancelled.tick + 1, ChannelSource.tiltX, 1000));
      cancelled.cancel();
      expect(() => cancelled.confirm(), throwsStateError);
      expect(level.mechanisms!.view('rail').x, 160);
      final invalidated = level.beginStation('rail');
      invalidated.step(value(invalidated.tick + 1, ChannelSource.tiltX, 1000));
      level.restart();
      expect(() => invalidated.confirm(), throwsStateError);
      expect(level.mechanisms!.view('rail').x, 160);
    },
  );

  test('non-latching result holds three seconds, then expires; fresh input overrides it', () {
    final room = V2Room()
      ..add(
        ComponentKind.prismWheel,
        'dial',
        4,
        10,
        parameters: {'dwellMs': 100, 'latch': false},
      )
      ..add(ComponentKind.gate, 'gate', 10, 14)
      ..link('dial', 'active', 'gate', 'open');
    final level = ready(room);
    final fork = level.beginStation('dial');
    for (var i = 0; i < 20; i++) {
      fork.step(value(fork.tick + 1, ChannelSource.relativeRotation, 0));
    }
    expect(fork.view.active, true);
    fork.confirm();
    level.setPaused(false);
    for (var i = 0; i < 350; i++) {
      level.step(PlayerInputFrame.idle);
    }
    expect(level.mechanisms!.view('gate').active, true);
    for (var i = 0; i < 15; i++) {
      level.step(PlayerInputFrame.idle);
    }
    expect(level.mechanisms!.view('gate').active, false);
    level.setPaused(true);
    final second = level.beginStation('dial');
    for (var i = 0; i < 20; i++) {
      second.step(value(second.tick + 1, ChannelSource.relativeRotation, 0));
    }
    second.confirm();
    level.setPaused(false);
    level.step(
      PlayerInputFrame.idle,
      worldInput: value(level.ticks + 1, ChannelSource.relativeRotation, 1000),
    );
    expect(level.mechanisms!.view('gate').active, false);
  });

  test('a confirmed station pulse toggles a gate once and never leaks a held pulse', () {
    final room = V2Room()
      ..add(ComponentKind.resonanceSwitch, 'switch', 4, 10)
      ..add(ComponentKind.gate, 'gate', 10, 14)
      ..link('switch', 'pulse', 'gate', 'toggle');
    final level = ready(room);
    final fork = level.beginStation('switch');
    fork.step(value(fork.tick + 1, ChannelSource.motionPulse, 1, sequence: 1));
    fork.confirm();
    expect(level.mechanisms!.view('gate').active, true);
    level.setPaused(false);
    for (var i = 0; i < 60; i++) {
      level.step(PlayerInputFrame.idle);
    }
    expect(level.mechanisms!.view('gate').active, true);
  });

  test('confirmed ward and wind retain their gameplay effects during the grip interval', () {
    final ward = ready(
      V2Room()..add(ComponentKind.proximityWard, 'ward', 8, 10),
    );
    final wardStation = ward.beginStation('ward');
    wardStation.step(
      value(
        wardStation.tick + 1,
        ChannelSource.proximityRelease,
        1,
        sequence: 1,
      ),
    );
    wardStation.confirm();
    final effect = ward.mechanisms!.step(
      player: ward.player,
      input: WorldInputFrame.empty,
      tick: ward.ticks + 1,
      tuning: ward.tuning,
    );
    expect(effect.shielded, true);

    final wind = ready(V2Room()..add(ComponentKind.windField, 'wind', 1, 14));
    final windStation = wind.beginStation('wind');
    windStation.step(value(windStation.tick + 1, ChannelSource.tiltY, 500));
    windStation.confirm();
    final gust = wind.mechanisms!.step(
      player: wind.player,
      input: WorldInputFrame.empty,
      tick: wind.ticks + 1,
      tuning: wind.tuning,
    );
    expect(gust.accelerationX, 250);
  });

  test('an upstream disable immediately cancels a confirmed hold', () {
    final room = V2Room()
      ..add(
        ComponentKind.prismWheel,
        'upstream',
        4,
        10,
        parameters: {'dwellMs': 100, 'latch': false},
      )
      ..add(ComponentKind.proximityWard, 'ward', 8, 10)
      ..link('upstream', 'active', 'ward', 'enabled');
    final level = ready(room);
    final upstream = level.beginStation('upstream');
    for (var i = 0; i < 20; i++) {
      upstream.step(
        value(upstream.tick + 1, ChannelSource.relativeRotation, 0),
      );
    }
    upstream.confirm();
    final station = level.beginStation('ward');
    station.step(
      value(station.tick + 1, ChannelSource.proximityRelease, 1, sequence: 1),
    );
    station.confirm();
    final effects = level.mechanisms!.step(
      player: level.player,
      input: value(level.ticks + 1, ChannelSource.relativeRotation, 1000),
      tick: level.ticks + 1,
      tuning: level.tuning,
    );
    expect(effects.shielded, false);
    expect(level.mechanisms!.view('ward').enabled, false);
  });

  test('replay preserves gaps, sample age and quality without freshening stale input', () {
    final recorder = WorldReplayRecorder(
      mapHash: 'a' * 64,
      entityId: 'input',
      rulesVersion: MechanismStation.rulesVersion,
      sources: [ChannelSource.pitch],
      startTick: 100,
    );
    recorder.add(
      100,
      WorldInputFrame({
        ChannelSource.pitch: WorldSample(
          value: 700,
          tick: 95,
          quality: 700,
          confidence: 400,
          saturation: 300,
          readiness: InputReadiness.unreliable,
          origin: WorldInputOrigin.native,
        ),
      }),
    );
    recorder.add(101, WorldInputFrame.empty);
    recorder.add(102, value(1, ChannelSource.pitch, 700));
    final clip = recorder.finish();
    final player = WorldInputReplay.decode(
      clip.encode(),
      mapHash: 'a' * 64,
      entityId: 'input',
      rulesVersion: MechanismStation.rulesVersion,
    ).play(startTick: 500);
    final frame = player.takeFrame(500);
    final sample = frame.samples[ChannelSource.pitch]!;
    expect(
      [
        sample.tick,
        sample.quality,
        sample.confidence,
        sample.saturation,
        sample.readiness,
        sample.origin,
      ],
      [495, 700, 400, 300, InputReadiness.unreliable, WorldInputOrigin.replay],
    );
    expect(frame.usable(ChannelSource.pitch, 500), isNull);
    expect(player.takeFrame(501).samples, isEmpty);
    expect(player.takeFrame(502).samples, isEmpty);
    expect(() => player.takeFrame(502), throwsArgumentError);
    expect(() => recorder.add(103, WorldInputFrame.empty), returnsNormally);
    expect(clip.durationTicks, 3);
  });

  test('recording ends at the duration or sample budget and cannot grow after finish', () {
    final recorder = WorldReplayRecorder(
      mapHash: 'a' * 64,
      entityId: 'input',
      rulesVersion: MechanismStation.rulesVersion,
      sources: [ChannelSource.tiltX],
      startTick: 0,
    );
    for (var i = 0; i < WorldInputReplay.maxTicks; i++) {
      recorder.add(i, value(i, ChannelSource.tiltX, 1000));
    }
    expect(recorder.recording, false);
    expect(
      recorder.add(WorldInputReplay.maxTicks, WorldInputFrame.empty),
      false,
    );
    final clip = recorder.finish();
    expect(clip.endReason, 'durationLimit');
    expect(clip.durationTicks, WorldInputReplay.maxTicks);
    expect(
      WorldInputReplay.decode(
        clip.encode(),
        mapHash: 'a' * 64,
        entityId: 'input',
        rulesVersion: MechanismStation.rulesVersion,
      ).durationTicks,
      WorldInputReplay.maxTicks,
    );
    final dense = WorldReplayRecorder(
      mapHash: 'a' * 64,
      entityId: 'input',
      rulesVersion: MechanismStation.rulesVersion,
      sources: ChannelSource.values,
      startTick: 0,
    );
    for (var i = 0; dense.recording; i++) {
      dense.add(
        i,
        WorldInputFrame({
          for (final source in ChannelSource.values)
            source: WorldSample(
              value:
                  ComponentCatalogue.standard.channels[source]!['min']! as int,
              tick: i,
              origin: WorldInputOrigin.synthetic,
            ),
        }),
      );
    }
    expect(dense.finish().endReason, 'sampleLimit');
    expect(
      dense.durationTicks,
      WorldInputReplay.maxSamples ~/ ChannelSource.values.length,
    );
  });

  for (final kind in ComponentKind.values.where(
    (kind) =>
        !cavernKinds.contains(kind) &&
        kind != ComponentKind.colourLens &&
        kind != ComponentKind.shadowGate &&
        !alpineKinds.contains(kind) &&
        ComponentCatalogue.standard.components[kind]!.sources.isNotEmpty &&
        kind != ComponentKind.ferryPlatform &&
        kind != ComponentKind.tiltElevator,
  )) {
    test(
      '${kind.name} normalized input reproduces identical station state through replay',
      () {
        final level = ready(
          V2Room()..add(
            kind,
            'mechanism',
            8,
            kind == ComponentKind.compassBridge ? 8 : 10,
          ),
        );
        final original = level.beginStation('mechanism');
        final source = original.source;
        final recorder = WorldReplayRecorder(
          mapHash: level.mechanisms!.level.contentHash,
          entityId: 'mechanism',
          rulesVersion: MechanismStation.rulesVersion,
          sources: [source],
          startTick: original.tick + 1,
        );
        final views = <List<Object>>[];
        for (var i = 0; i < 240; i++) {
          final pulse =
              ComponentCatalogue.standard.channels[source]!['signal'] ==
              'pulse';
          final control = pulse
              ? (i % 60 == 0 ? 1 : 0)
              : (original.view.entity.parameters['target'] as int?) ??
                    (kind == ComponentKind.compassBridge
                        ? 0
                        : source == ChannelSource.regionSeed
                        ? 734
                        : 800);
          final input = value(
            original.tick + 1,
            source,
            control,
            sequence: i ~/ 60 + 1,
            origin: i % 2 == 0
                ? WorldInputOrigin.native
                : WorldInputOrigin.synthetic,
          );
          recorder.add(original.tick + 1, input);
          original.step(input);
          views.add(state(original.view));
        }
        if (kind == ComponentKind.compassBridge) {
          expect(original.view.locked, true);
        }
        final encoded = recorder.finish().encode();
        final clip = WorldInputReplay.decode(
          encoded,
          mapHash: level.mechanisms!.level.contentHash,
          entityId: 'mechanism',
          rulesVersion: MechanismStation.rulesVersion,
        );
        expect(clip.recordedOrigins, {
          WorldInputOrigin.native,
          WorldInputOrigin.synthetic,
        });
        original.cancel();
        final replayed = level.beginStation('mechanism');
        final player = clip.play(startTick: replayed.tick + 1);
        for (var i = 0; i < views.length; i++) {
          final input = player.takeFrame(replayed.tick + 1);
          expect(input.samples[source]!.origin, WorldInputOrigin.replay);
          replayed.step(input);
          expect(state(replayed.view), views[i]);
        }
        expect(player.finished, true);
        expect(player.takeFrame(replayed.tick + 1).samples, isEmpty);
        replayed.cancel();
      },
    );
  }

  test('controller stops pending native startup, ignores old input and never commits on interruption', () async {
    final level = ready(V2Room()..add(ComponentKind.regionStar, 'star', 8, 10));
    final device = FakeDevice()..gate = Completer<void>();
    final controller = StationController(
      level,
      'star',
      nativeDevice: () => device,
    );
    await controller.choose(StationInputMode.native);
    final start = controller.start();
    await Future<void>.delayed(Duration.zero);
    controller.interrupt();
    expect(device.active, false);
    expect(controller.running, false);
    device.gate!.complete();
    await start;
    device.emit(SensorReadingKind.regionSeed, [123]);
    controller.advance(.1);
    expect(controller.canConfirm, false);
    expect(level.mechanisms!.view('star').seed, 734);
    controller.dispose();
    await Future<void>.delayed(Duration.zero);
  });

  test('controller captures, replays and reports replay provenance only after confirmation', () async {
    final level = ready(V2Room()..add(ComponentKind.regionStar, 'star', 8, 10));
    final controller = StationController(level, 'star');
    await controller.start();
    controller.equivalent.setValue(ChannelSource.regionSeed, 321);
    controller.advance(1 / 60);
    await controller.stop();
    expect(controller.clip!.durationTicks, 2);
    expect(level.mechanisms!.view('star').seed, 734);
    await controller.choose(StationInputMode.replay);
    await controller.start();
    controller.advance(1 / 60);
    await controller.confirm();
    expect(level.mechanisms!.view('star').seed, 321);
    expect(
      controller.usage
          .completed(attempts: 1, durationMs: 1)
          .world[ChannelSource.regionSeed],
      [WorldInputOrigin.replay],
    );
    controller.dispose();
  });

  test('replay rejects unrelated context, private extensions, malformed values and excessive nesting', () {
    final level = ready(V2Room()..add(ComponentKind.regionStar, 'star', 8, 10));
    final r = WorldReplayRecorder(
      mapHash: level.mechanisms!.level.contentHash,
      entityId: 'star',
      rulesVersion: MechanismStation.rulesVersion,
      sources: [ChannelSource.regionSeed],
      startTick: 1,
    );
    r.add(1, value(1, ChannelSource.regionSeed, 123));
    final text = r.finish().encode();
    WorldInputReplay decode(String text) => WorldInputReplay.decode(
      text,
      mapHash: level.mechanisms!.level.contentHash,
      entityId: 'star',
      rulesVersion: MechanismStation.rulesVersion,
    );
    for (final change in <void Function(Map<String, dynamic>)>[
      (d) => d['coordinates'] = [45, 45],
      (d) => d['mapHash'] = 'a' * 64,
      (d) => d['entityId'] = 'other',
      (d) => d['rulesVersion'] = 'old',
      (d) => d['version'] = 1.0,
      (d) => d['frames'][0][0][1] = 1001,
      (d) => d['frames'][0][0][2] = -1,
      (d) => d['frames'][0][0][4] = 1001,
      (d) => d['frames'][0][0][7] = 'gps',
      (d) => d['frames'][0].add(d['frames'][0][0]),
    ]) {
      final data = jsonDecode(text) as Map<String, dynamic>;
      change(data);
      expect(() => decode(jsonEncode(data)), throwsFormatException);
    }
    expect(
      () => decode('${'[' * 10000}0${']' * 10000}'),
      throwsFormatException,
    );
    expect(
      () => decode(' ' * (WorldInputReplay.maxBytes + 1)),
      throwsFormatException,
    );
  });
}
