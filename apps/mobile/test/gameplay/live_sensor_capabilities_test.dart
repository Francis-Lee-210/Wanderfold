import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;

class _PermissionDevice extends FakeDevice {
  _PermissionDevice(this.permissions);
  final Map<SensorFamily, SensorPermission> permissions;
  final unavailable = <SensorFamily>{};
  Completer<void>? permissionGate;
  bool grantOnRequest = true;

  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final family in SensorFamily.values)
      family: SensorCapability(
        family,
        unavailable.contains(family)
            ? SensorSupport.unavailable
            : SensorSupport.available,
        permissions[family] ?? SensorPermission.notRequired,
        'Fixture capability',
      ),
  };

  @override
  Future<void> requestAccess(SensorFamily family) async {
    accessRequests++;
    if (family == SensorFamily.barometer) {
      throw StateError('iOS barometer requests permission by starting');
    }
    await permissionGate?.future;
    permissions[family] = grantOnRequest
        ? SensorPermission.granted
        : SensorPermission.denied;
  }
}

void main() {
  for (final (channel, family) in [
    (ChannelSource.audioLevel, SensorFamily.microphone),
    (ChannelSource.cameraHue, SensorFamily.camera),
    (ChannelSource.regionSeed, SensorFamily.location),
    (ChannelSource.pressure, SensorFamily.barometer),
  ]) {
    test(
      '${family.name} passive entry waits for a tap without capture or prompts',
      () async {
        final permissions = {family: SensorPermission.required};
        final devices = <_PermissionDevice>[];
        final input = GameplaySensorInput(
          device: () {
            final device = _PermissionDevice(permissions);
            devices.add(device);
            return device;
          },
          clockUs: () => 0,
        );
        addTearDown(input.stop);
        var capturePreparations = 0;
        Future<void> prepare() async {
          capturePreparations++;
        }

        await input.start(
          'marked',
          channel,
          requestAccess: false,
          beforeCapture: prepare,
        );
        expect(input.targetId, 'marked');
        expect(input.source, channel);
        expect(input.permissionRequired, isTrue);
        expect(input.signalState, SensorSignalState.permissionRequired);
        expect(input.failed, isFalse);
        expect(input.busy, isFalse);
        expect(input.usesMicrophone, isFalse);
        expect(capturePreparations, 0);
        expect(devices.single.accessRequests, 0);
        expect(devices.single.starts, 0);
        for (var tick = 1; tick <= 10; tick++) {
          expect(
            input.takeFrame(tick, 'marked', WorldInputFrame.empty).samples,
            isEmpty,
          );
        }
        expect(
          devices,
          hasLength(1),
          reason: 'An undecided grant is a stable attempted target.',
        );

        await input.start(
          'marked',
          channel,
          requestAccess: true,
          beforeCapture: prepare,
        );
        expect(devices, hasLength(2));
        expect(
          devices.last.accessRequests,
          family == SensorFamily.barometer ? 0 : 1,
        );
        expect(devices.last.starts, 1);
        expect(input.running, isTrue);
        expect(input.permissionRequired, isFalse);
        expect(input.usesMicrophone, family == SensorFamily.microphone);
        expect(capturePreparations, 1);
      },
    );
  }

  test('denied and unavailable sensors retain their attempted target without substitute data', () async {
    for (final unavailable in [false, true]) {
      final device = _PermissionDevice({
        SensorFamily.camera: SensorPermission.denied,
      });
      if (unavailable) device.unavailable.add(SensorFamily.camera);
      final input = GameplaySensorInput(
        device: () => device,
        clockUs: () => device.time,
      );
      await input.start(
        'camera',
        ChannelSource.cameraHue,
        requestAccess: false,
      );
      expect(input.targetId, 'camera');
      expect(input.denied, !unavailable);
      expect(input.unsupported, unavailable);
      expect(device.accessRequests, 0);
      expect(device.starts, 0);
      expect(
        input
            .takeFrame(
              1,
              'camera',
              WorldInputFrame({
                ChannelSource.cameraHue: WorldSample(
                  value: 330,
                  tick: 1,
                  origin: WorldInputOrigin.equivalent,
                ),
              }),
            )
            .samples,
        isEmpty,
      );
      await input.stop();
    }
  });

  test('permission denial does not start capture or mute game audio', () async {
    final device = _PermissionDevice({
      SensorFamily.microphone: SensorPermission.required,
    })..grantOnRequest = false;
    final input = GameplaySensorInput(
      device: () => device,
      clockUs: () => device.time,
    );
    addTearDown(input.stop);
    await input.start(
      'sound',
      ChannelSource.audioLevel,
      beforeCapture: () async {
        fail('Denied microphone must not prepare capture');
      },
    );
    expect(input.denied, isTrue);
    expect(input.selected, isTrue);
    expect(input.usesMicrophone, isFalse);
    expect(device.starts, 0);
    expect(device.accessRequests, 1);
  });

  test('leaving during permission request invalidates a late grant', () async {
    final device = _PermissionDevice({
      SensorFamily.camera: SensorPermission.required,
    })..permissionGate = Completer<void>();
    final input = GameplaySensorInput(
      device: () => device,
      clockUs: () => device.time,
    );
    final starting = input.start('camera', ChannelSource.cameraHue);
    await Future<void>.delayed(Duration.zero);
    expect(device.accessRequests, 1);
    final stopping = input.stop();
    expect(input.selected, isFalse);
    device.permissionGate!.complete();
    await Future.wait([starting, stopping]);
    expect(device.starts, 0);
    expect(device.active, isFalse);
    expect(
      input.takeFrame(10, 'camera', WorldInputFrame.empty).samples,
      isEmpty,
    );
  });

  test('failed audio preparation remains a retry state and releases microphone ownership', () async {
    final device = _PermissionDevice({});
    final input = GameplaySensorInput(
      device: () => device,
      clockUs: () => device.time,
    );
    addTearDown(input.stop);
    await input.start(
      'sound',
      ChannelSource.audioLevel,
      beforeCapture: () async {
        expect(input.usesMicrophone, isTrue);
        throw StateError('Fixture audio shutdown failure');
      },
    );
    expect(input.selected, isTrue);
    expect(input.failed, isTrue);
    expect(input.signalState, SensorSignalState.interrupted);
    expect(input.usesMicrophone, isFalse);
    expect(device.starts, 0);
    expect(input.status, contains('retry'));
  });

  for (final channel in [
    ChannelSource.motionPulse,
    ChannelSource.cameraHue,
    ChannelSource.cameraLuminance,
    ChannelSource.proximityRelease,
    ChannelSource.ambientLux,
    ChannelSource.pressure,
    ChannelSource.regionSeed,
  ]) {
    test(
      '${channel.name} reaches live gameplay through native processing',
      () async {
        final device = FakeDevice();
        final input = GameplaySensorInput(
          device: () => device,
          clockUs: () => device.time,
        );
        addTearDown(input.stop);
        await input.start('selected', channel);
        switch (channel) {
          case ChannelSource.motionPulse:
            device.emit(SensorReadingKind.acceleration, [0, 0, 0]);
            device.time = 20000;
            device.emit(SensorReadingKind.acceleration, [6, 0, 0]);
          case ChannelSource.cameraHue:
            device.emit(SensorReadingKind.cameraFeatures, [
              .5,
              .33,
              .9,
              .9,
              0,
              0,
            ]);
          case ChannelSource.cameraLuminance:
            for (var i = 0; i <= 10; i++) {
              device.time = i * 100000;
              device.emit(SensorReadingKind.cameraFeatures, [
                .5,
                .33,
                .9,
                .9,
                0,
                0,
              ]);
            }
            device.time += 100000;
            device.emit(SensorReadingKind.cameraFeatures, [
              .1,
              .33,
              .9,
              .9,
              0,
              0,
            ]);
          case ChannelSource.proximityRelease:
            device.emit(SensorReadingKind.proximity, [1]);
            device.time = 300000;
            device.emit(SensorReadingKind.proximity, [0]);
          case ChannelSource.ambientLux:
            device.emit(SensorReadingKind.illuminance, [1000]);
          case ChannelSource.pressure:
            for (var i = 0; i < 3; i++) {
              device.time = i * 500000;
              device.emit(SensorReadingKind.pressure, [1013.25]);
            }
          case ChannelSource.regionSeed:
            device.emit(SensorReadingKind.regionSeed, [734]);
          default:
            fail('Missing acquisition fixture for $channel');
        }
        final frame = input.takeFrame(150, 'selected', WorldInputFrame.empty);
        expect(frame.samples.keys, [channel]);
        expect(frame.targets, {channel: 'selected'});
        expect(frame.samples[channel]!.origin, WorldInputOrigin.native);
        expect(frame.samples[channel]!.value, switch (channel) {
          ChannelSource.motionPulse || ChannelSource.proximityRelease => 1,
          ChannelSource.cameraHue => 330,
          ChannelSource.cameraLuminance => 200,
          ChannelSource.ambientLux => 1000,
          ChannelSource.pressure => 0,
          ChannelSource.regionSeed => 734,
          _ => throw StateError('Missing expected value'),
        });
        input.takeFrame(151, null, WorldInputFrame.empty);
        expect(input.selected, isFalse);
        await input.stop();
        expect(device.active, isFalse);
      },
    );
  }
}
