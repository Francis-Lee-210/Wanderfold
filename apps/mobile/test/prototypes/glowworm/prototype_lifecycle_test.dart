import 'dart:async';
import 'dart:ui' show ViewFocusDirection, ViewFocusEvent, ViewFocusState;

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_capture.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_page.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_world.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../sensors/sensor_session_test.dart' show FakeDevice;

class _LifecycleWaterPlayer extends Fake implements AudioPlayer {
  _LifecycleWaterPlayer(this.device);
  final FakeDevice device;
  Completer<void>? gate;
  bool playing = false;
  int starts = 0, stops = 0;

  @override
  Future<void> setReleaseMode(ReleaseMode mode) async {}

  @override
  Future<void> play(
    Source source, {
    double? volume,
    double? balance,
    AudioContext? ctx,
    Duration? position,
    PlayerMode? mode,
  }) async {
    expect(device.active, false, reason: 'Water precedes fresh calibration');
    starts++;
    await gate?.future;
    playing = true;
  }

  @override
  Future<void> setVolume(double value) async {}

  @override
  Future<void> stop() async {
    stops++;
    playing = false;
  }

  @override
  Future<void> dispose() async => playing = false;
}

void _sample(FakeDevice device, double rms, {int? epoch}) {
  device.time += 50000;
  device.emit(SensorReadingKind.gravity, [0, 0, -1], epoch: epoch);
  device.emit(SensorReadingKind.audioFeatures, [rms, 0, 220, 1], epoch: epoch);
}

Future<void> _calibrate(WidgetTester tester, FakeDevice device) async {
  // Run sensor and playback clocks together through quiet capture, restoration
  // and a fresh quiet rearm after restored-music measurement.
  for (var i = 0; i < 70; i++) {
    _sample(device, .01);
    await tester.pump(const Duration(milliseconds: 50));
  }
}

Future<void> _mount(
  WidgetTester tester,
  PrototypeCapture capture,
  PrototypeWorld world,
) async {
  tester.view.physicalSize = const Size(844, 390);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(
    MaterialApp(
      home: GlowwormPrototypePage(capture: capture, initialWorld: world),
    ),
  );
  await tester.tap(find.text('Start'));
  await tester.pump();
}

void main() {
  testWidgets('ferry phase changes keep one continuous water playback', (
    tester,
  ) async {
    final device = FakeDevice();
    final water = _LifecycleWaterPlayer(device);
    final capture = PrototypeCapture(
      device: device,
      clockUs: () => device.time,
      ambienceFactory: () => water,
    );
    final world = PrototypeWorld(room: PrototypeRoom.scenic)..boatX = 429;
    await _mount(tester, capture, world);
    expect(device.requested, {SensorFamily.accelerometer});
    await _calibrate(tester, device);
    device.time += 50000;
    device.emit(SensorReadingKind.gravity, [0, .3, -.954]);
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump();
    expect(world.ferry, FerryPhase.boarding);
    expect(world.paused, false);
    expect(device.active, false);
    expect(capture.session.running, false);
    expect(water.starts, 1, reason: 'Boarding must not rewind the water loop');
    expect(water.stops, 0);
    expect(water.playing, true);

    for (var i = 0; i < 31; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    expect(world.ferry, FerryPhase.cruise);
    expect(world.passenger, true);
    expect(water.starts, 1, reason: 'Autopilot continues the same audio');
    expect(water.stops, 0);
    expect(device.starts, 1);

    // Full cruise duration is covered by world tests; exercise the landing edge.
    world.phaseTime = 119.99;
    world.boatX = 430 + 930 * world.phaseTime / 120;
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump();
    expect(world.ferry, FerryPhase.landed);
    expect(world.complete, false);
    expect(world.paused, false);
    expect(water.starts, 1, reason: 'Landing must not rewind the water loop');
    expect(water.stops, 0);
    expect(water.playing, true);

    final walking = await tester.startGesture(tester.getCenter(find.text('→')));
    for (var i = 0; i < 90; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    await walking.up();
    await tester.pump();
    expect(world.complete, true);
    expect(world.paused, true);
    expect(water.starts, 1);
    expect(water.playing, false);
    expect(water.stops, greaterThan(0));
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
    expect(tester.takeException(), isNull);
  });

  for (final interruption in ['Pause button', 'background', 'focus loss']) {
    testWidgets('$interruption releases capture and needs a fresh Start', (
      tester,
    ) async {
      final device = FakeDevice();
      final water = _LifecycleWaterPlayer(device);
      final capture = PrototypeCapture(
        device: device,
        clockUs: () => device.time,
        ambienceFactory: () => water,
      );
      final world = PrototypeWorld(room: PrototypeRoom.cave);
      await _mount(tester, capture, world);
      await _calibrate(tester, device);
      _sample(device, .08);
      _sample(device, .08);
      await tester.pump(const Duration(milliseconds: 16));
      expect(world.pulseCount, 1);

      // Keep the pointer down across interruption to detect stuck movement.
      final held = await tester.startGesture(tester.getCenter(find.text('→')));
      await tester.pump(const Duration(milliseconds: 16));
      final oldEpoch = device.session;
      if (interruption == 'Pause button') {
        await tester.tap(find.text('Pause'));
      } else if (interruption == 'background') {
        for (final state in [
          AppLifecycleState.inactive,
          AppLifecycleState.hidden,
          AppLifecycleState.paused,
        ]) {
          tester.binding.handleAppLifecycleStateChanged(state);
        }
      } else {
        tester.binding.handleViewFocusChanged(
          ViewFocusEvent(
            viewId: tester.view.viewId,
            state: ViewFocusState.unfocused,
            direction: ViewFocusDirection.undefined,
          ),
        );
      }
      await tester.pump();
      expect(world.paused, true);
      expect(device.active, false);
      expect(capture.session.running, false);
      expect(water.playing, false);
      final frozen = (world.ticks, world.player.x, world.lamp, world.swarm);
      _sample(device, .08, epoch: oldEpoch);
      _sample(device, .08, epoch: oldEpoch);
      await tester.pump(const Duration(seconds: 10));
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      tester.binding.handleViewFocusChanged(
        ViewFocusEvent(
          viewId: tester.view.viewId,
          state: ViewFocusState.focused,
          direction: ViewFocusDirection.undefined,
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect((world.ticks, world.player.x, world.lamp, world.swarm), frozen);
      expect(world.pulseCount, 1);
      expect(find.text('Start'), findsOneWidget);
      expect(device.starts, 1);
      expect(water.playing, false);

      await tester.tap(find.text('Start'));
      await tester.pump();
      expect(device.starts, 2);
      expect(water.starts, 2);
      expect(water.playing, true);
      expect(
        capture.session.signal(ChannelSource.audioPulse).state,
        SensorSignalState.calibrating,
      );
      _sample(device, .08, epoch: oldEpoch);
      _sample(device, .08, epoch: oldEpoch);
      await _calibrate(tester, device);
      for (var i = 0; i < 20; i++) {
        _sample(device, .01);
        await tester.pump(const Duration(milliseconds: 16));
      }
      final stoppedX = world.player.x;
      for (var i = 0; i < 10; i++) {
        _sample(device, .01);
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(world.player.x, closeTo(stoppedX, .01));
      expect(world.pulseCount, 1, reason: 'Old session sound cannot replay');
      _sample(device, .08);
      _sample(device, .08);
      await tester.pump(const Duration(milliseconds: 16));
      expect(world.pulseCount, 2);
      expect(world.lamp, greaterThan(17.9));
      expect(world.swarm, greaterThan(34.9));
      await held.up();
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
      expect(device.active, false);
      expect(water.playing, false);
      expect(tester.takeException(), isNull);
    });
  }

  for (final pending in ['water', 'sensor']) {
    testWidgets(
      'background during pending $pending startup cancels late start',
      (tester) async {
        final device = FakeDevice();
        final water = _LifecycleWaterPlayer(device);
        final gate = Completer<void>();
        if (pending == 'water') {
          water.gate = gate;
        } else {
          device.gate = gate;
        }
        final capture = PrototypeCapture(
          device: device,
          clockUs: () => device.time,
          ambienceFactory: () => water,
        );
        final world = PrototypeWorld(room: PrototypeRoom.cave);
        await _mount(tester, capture, world);
        expect(water.starts, 1);
        expect(device.starts, pending == 'sensor' ? 1 : 0);
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.inactive,
        );
        await tester.pump();
        gate.complete();
        await tester.pump();
        tester.binding.handleAppLifecycleStateChanged(
          AppLifecycleState.resumed,
        );
        await tester.pump();
        expect(world.paused, true);
        expect(device.active, false);
        expect(capture.session.running, false);
        expect(water.playing, false);
        expect(
          tester
              .widget<TextButton>(find.widgetWithText(TextButton, 'Start'))
              .onPressed,
          isNotNull,
        );
        await tester.tap(find.text('Start'));
        await tester.pump();
        expect(world.paused, false);
        expect(device.active, true);
        expect(water.playing, true);
        await tester.pumpWidget(const SizedBox());
        await tester.pump();
        expect(tester.takeException(), isNull);
      },
    );
  }
}
