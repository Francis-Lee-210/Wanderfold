import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/gameplay_sensor_input.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/station_controller.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:journalocracy_mobile/sensors/sensor_signal.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../campaign/approved_campaign_routes.dart';
import '../sensors/media_sensor_device_test.dart' show FixtureRecorder;
import '../sensors/sensor_session_test.dart' show FakeDevice;

/// The iOS boundary advertises motion as notRequired and granted media as
/// granted. Native timestamps retain a separate boot-clock origin. Everything
/// after this boundary is production code, including both feature processors.
class _PhoneDevice extends FakeDevice {
  final calls = <String>[];

  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async {
    calls.add('probe');
    return {
      for (final family in SensorFamily.values)
        family: SensorCapability(
          family,
          SensorSupport.available,
          denied.contains(family)
              ? SensorPermission.denied
              : required.contains(family)
              ? SensorPermission.required
              : family == SensorFamily.microphone ||
                    family == SensorFamily.camera ||
                    family == SensorFamily.location
              ? SensorPermission.granted
              : SensorPermission.notRequired,
          'Native boundary fixture; physical hardware is not exercised.',
        ),
    };
  }

  @override
  Future<void> requestAccess(SensorFamily family) async {
    calls.add('request:${family.name}');
    await super.requestAccess(family);
  }

  @override
  Future<void> start(Set<SensorFamily> families, int id) async {
    calls.add('start:${families.map((f) => f.name).join(',')}');
    await super.start(families, id);
  }
}

class _StationHarness {
  _StationHarness(
    String map,
    this.entityId, {
    required void Function(ApprovedCampaignRoute) approach,
  }) : route = ApprovedCampaignRoute(map) {
    // Walk/jump through the original campaign geometry. No spawn relocation,
    // direct mechanism state edits or normalized WorldSamples are used.
    approach(route);
    route.stop();
    expect(route.sim.nearbyStations, contains(entityId));
    route.sim.setPaused(true);
    frozenTick = route.sim.ticks;
    device = MediaSensorDevice(
      native: native,
      clockUs: () => native.time,
      recorderFactory: () => recorder,
    );
    controller = StationController(
      route.sim,
      entityId,
      nativeDevice: () => device,
      sensorClockUs: () => native.time,
    );
  }

  final String entityId;
  final ApprovedCampaignRoute route;
  final native = _PhoneDevice();
  final recorder = FixtureRecorder();
  late final MediaSensorDevice device;
  late final StationController controller;
  late final int frozenTick;

  Future<void> start() async {
    await controller.choose(StationInputMode.native);
    await controller.start();
    expect(controller.running, isTrue, reason: controller.message);
    expect(controller.sensor!.running, isTrue);
  }

  void motion({
    double tiltDegrees = 0,
    double? rotationDegrees,
    bool? north,
    int quality = 1000,
  }) {
    native.time += 20000;
    _gravity(native, tiltDegrees);
    if (rotationDegrees != null) {
      native.emit(SensorReadingKind.acceleration, [0, 0, 0]);
      native.emit(SensorReadingKind.rotationRate, [0, 0, 0]);
      final halfAngle = rotationDegrees * math.pi / 360;
      native.emit(SensorReadingKind.attitude, [
        0,
        0,
        math.sin(halfAngle),
        math.cos(halfAngle),
      ]);
    }
    if (north != null) {
      // Landscape-left: native -X points toward the top of the screen.
      native.emit(SensorReadingKind.magneticField, [
        north ? -40 : 40,
        0,
        -8,
      ], quality: quality);
    }
    controller.advance(.02);
  }

  void audio(int amplitude) {
    native.time += 50000;
    final pcm = ByteData(1600);
    for (var sample = 0; sample < 800; sample++) {
      pcm.setInt16(
        sample * 2,
        (amplitude * math.sin(2 * math.pi * 220 * sample / 16000)).round(),
        Endian.little,
      );
    }
    recorder.audio.add(pcm.buffer.asUint8List());
    controller.advance(.05);
  }

  Future<void> confirm(ChannelSource source) async {
    expect(controller.canConfirm, isTrue, reason: controller.sensor!.message);
    expect(controller.view.active, isTrue);
    expect(route.sim.mechanisms!.view(entityId).active, isFalse);
    expect(route.sim.ticks, frozenTick);
    expect(route.sim.deaths, 0);
    await controller.confirm();
    expect(route.sim.mechanisms!.view(entityId).active, isTrue);
    expect(controller.running, isFalse);
    expect(native.active, isFalse);
    expect(
      controller.usage.completed(attempts: 1, durationMs: 1).world[source],
      [WorldInputOrigin.native],
    );
  }

  Future<void> close() async {
    controller.dispose();
    await controller.sensor?.close();
    await recorder.close();
  }
}

void _gravity(FakeDevice device, double tiltDegrees) {
  final angle = tiltDegrees * math.pi / 180;
  device.emit(SensorReadingKind.gravity, [
    0,
    math.sin(angle),
    -math.cos(angle),
  ]);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('1-4 wrapped native station matches direct ride tilt and locks the real folding bridge', () async {
    final h = _StationHarness(
      'prism-crossing',
      'folding-bridge',
      approach: (route) => route.walkTo(176),
    );
    addTearDown(h.close);
    final direct = _PhoneDevice();
    final ride = GameplaySensorInput(
      device: () => direct,
      clockUs: () => direct.time,
    );
    addTearDown(ride.stop);
    await h.start();
    await ride.start('comparison-ferry', ChannelSource.tiltX);
    expect(h.native.requested, {SensorFamily.accelerometer});
    expect(h.native.accessRequests, 0);
    expect(h.controller.canConfirm, isFalse);

    var calibratedSamples = 0;
    for (var frame = 0; frame < 132; frame++) {
      final tilt = frame < 42 ? 0.0 : 11.0;
      direct.time += 20000;
      _gravity(direct, tilt);
      final sample = ride
          .takeFrame(frame + 1, 'comparison-ferry', WorldInputFrame.empty)
          .samples[ChannelSource.tiltX];
      h.motion(tiltDegrees: tilt);
      expect(
        h.controller.view.inputValue,
        sample?.value,
        reason:
            'Direct ride and wrapped station differ at raw motion frame $frame',
      );
      if (sample != null) calibratedSamples++;
      if (frame == 41) {
        expect(sample?.value, 0);
        expect(h.controller.canConfirm, isFalse);
      }
    }
    expect(calibratedSamples, greaterThan(80));
    expect(h.controller.view.inputValue, inInclusiveRange(650, 680));
    expect(h.controller.view.locked, isTrue);
    await h.confirm(ChannelSource.tiltX);
  });

  for (final (map, entityId, shoreX) in [
    ('north-garden', 'north-bridge', 196.0),
    ('three-bearings', 'garden-bridge', 176.0),
  ]) {
    test(
      '$map native magnetic vectors align and lock the actual compass bridge',
      () async {
        final h = _StationHarness(
          map,
          entityId,
          approach: (route) => route.walkTo(shoreX),
        );
        addTearDown(h.close);
        await h.start();
        expect(h.native.requested, {
          SensorFamily.accelerometer,
          SensorFamily.magnetometer,
        });
        expect(h.native.accessRequests, 0);
        for (var frame = 0; frame < 20; frame++) {
          h.motion(north: false);
        }
        expect(h.controller.view.inputValue, 500);
        expect(h.controller.canConfirm, isFalse);
        for (var frame = 0; frame < 120; frame++) {
          h.motion(north: true);
        }
        expect(h.controller.view.inputValue, 0);
        expect(h.controller.view.locked, isTrue);
        await h.confirm(ChannelSource.heading);
      },
    );
  }

  test('2-2 native gravity, gyro and quaternion open the actual full-circle prism bridge', () async {
    final h = _StationHarness(
      'prism-observatory',
      'observatory-prism',
      approach: (route) => route.walkTo(240),
    );
    addTearDown(h.close);
    await h.start();
    expect(h.native.requested, {
      SensorFamily.accelerometer,
      SensorFamily.gyroscope,
    });
    for (var frame = 0; frame < 42; frame++) {
      h.motion(rotationDegrees: 0);
    }
    expect(h.controller.view.inputValue, 0);
    expect(h.controller.canConfirm, isFalse);
    for (var frame = 0; frame < 65; frame++) {
      h.motion(rotationDegrees: -45);
    }
    expect(h.controller.view.inputValue, -250);
    expect(h.controller.view.locked, isTrue);
    await h.confirm(ChannelSource.relativeRotation);
  });

  test('2-4 explicit microphone access then real PCM processing activates the bellows', () async {
    final h = _StationHarness(
      'chime-relay',
      'chime-bellows',
      approach: (route) => route.reachChime(),
    );
    addTearDown(h.close);
    h.native.required.add(SensorFamily.microphone);
    await h.controller.choose(StationInputMode.native);
    await h.controller.start();
    expect(h.controller.running, isFalse);
    expect(
      h.controller.sensor!.signal(ChannelSource.audioLevel).state,
      SensorSignalState.permissionRequired,
    );
    expect(h.native.starts, 0);
    expect(h.native.accessRequests, 0);
    expect(h.recorder.config, isNull);

    await h.controller.requestAccess(SensorFamily.microphone);
    expect(h.native.accessRequests, 1);
    expect(
      h.native.starts,
      0,
      reason: 'Permission alone must not begin capture',
    );
    expect(h.recorder.config, isNull);
    await h.controller.start();
    expect(h.controller.running, isTrue, reason: h.controller.message);
    expect(h.native.requested, {SensorFamily.microphone});
    expect(h.recorder.config?.sampleRate, 16000);
    // A low, non-zero background is required. Digital silence is deliberately
    // invalid so denied/missing input cannot masquerade as a quiet environment.
    for (var frame = 0; frame < 50; frame++) {
      h.audio(64);
    }
    expect(
      h.controller.sensor!.signal(ChannelSource.audioLevel).state,
      SensorSignalState.ready,
    );
    expect(h.controller.canConfirm, isFalse);
    for (var frame = 0; frame < 12; frame++) {
      h.audio(1800);
    }
    expect(h.controller.view.inputValue, greaterThanOrEqualTo(120));
    await h.confirm(ChannelSource.audioLevel);
  });
}
