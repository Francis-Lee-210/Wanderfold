import 'dart:async';
import 'dart:math' as math;

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:record/record.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

class FixtureNative extends Fake implements SensorDevice {
  final controller = StreamController<Object>.broadcast(sync: true);
  SensorPermission permission = SensorPermission.granted;
  int time = 0, requests = 0, starts = 0;
  @override
  Stream<Object> get events => controller.stream;
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final f in SensorFamily.values)
      f: SensorCapability(f, SensorSupport.available, permission, 'fixture'),
  };
  @override
  Future<void> requestAccess(SensorFamily family) async {
    requests++;
    permission = SensorPermission.granted;
  }

  @override
  Future<void> start(Set<SensorFamily> families, int session) async {
    starts++;
  }

  @override
  Future<int> readClock() async => time + 1000000;
  @override
  Future<void> stop() async {}
  @override
  Future<void> dispose() => controller.close();
}

class FixtureRecorder extends Fake implements AudioRecorder {
  final audio = StreamController<Uint8List>.broadcast(sync: true);
  final states = StreamController<RecordState>.broadcast(sync: true);
  Completer<void>? gate;
  RecordConfig? config;
  bool disposed = false;
  @override
  Future<bool> hasPermission({bool request = true}) async {
    expect(
      request,
      false,
      reason: 'Capture must not trigger a hidden permission request',
    );
    return true;
  }

  @override
  Future<Stream<Uint8List>> startStream(RecordConfig value) async {
    config = value;
    await gate?.future;
    return audio.stream;
  }

  @override
  Stream<RecordState> onStateChanged() => states.stream;
  @override
  Future<void> dispose() async {
    disposed = true;
  }

  Future<void> close() async {
    await audio.close();
    await states.close();
  }
}

class FixtureCamera extends CameraController {
  FixtureCamera(CameraDescription description)
    : super(description, ResolutionPreset.low, enableAudio: false);
  Completer<void>? gate;
  bool disposed = false;
  int streamStarts = 0;
  @override
  Future<void> initialize() async {
    await gate?.future;
    if (!disposed) {
      value = value.copyWith(
        isInitialized: true,
        previewSize: const Size(64, 48),
      );
    }
  }

  @override
  Future<void> startImageStream(onAvailable) async {
    streamStarts++;
  }

  @override
  Future<void> dispose() async {
    disposed = true;
    await super.dispose();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const description = CameraDescription(
    name: 'fixture',
    lensDirection: CameraLensDirection.back,
    sensorOrientation: 90,
  );
  late FixtureNative native;
  late FixtureRecorder recorder;
  late FixtureCamera camera;
  late MediaSensorDevice device;
  late List<Object> events;
  late StreamSubscription<Object> subscription;
  var recorderCreations = 0, cameraQueries = 0;
  setUp(() {
    native = FixtureNative();
    recorder = FixtureRecorder();
    camera = FixtureCamera(description);
    recorderCreations = 0;
    cameraQueries = 0;
    device = MediaSensorDevice(
      native: native,
      clockUs: () => native.time,
      recorderFactory: () {
        recorderCreations++;
        return recorder;
      },
      cameras: () async {
        cameraQueries++;
        return [description];
      },
      cameraFactory: (_) => camera,
    );
    events = [];
    subscription = device.events.listen(events.add);
  });
  tearDown(() async {
    await device.dispose();
    await subscription.cancel();
    await recorder.close();
  });

  test(
    'probe and explicit permission request never create media resources',
    () async {
      native.permission = SensorPermission.required;
      await device.probe();
      await device.requestAccess(SensorFamily.microphone);
      expect(native.requests, 1);
      expect(native.starts, 0);
      expect(recorderCreations, 0);
      expect(cameraQueries, 0);
    },
  );
  test(
    'required or denied media access is not silently requested by start',
    () async {
      for (final permission in [
        SensorPermission.required,
        SensorPermission.denied,
      ]) {
        native.permission = permission;
        await device.start({SensorFamily.microphone, SensorFamily.camera}, 1);
        expect(recorderCreations, 0);
        expect(cameraQueries, 0);
        expect(native.requests, 0);
        expect(
          events.whereType<SensorFault>().last.denied,
          permission == SensorPermission.denied,
        );
      }
    },
  );
  test(
    'PCM feature packets carry derived values and mapped receipt time',
    () async {
      await device.start({SensorFamily.microphone}, 1);
      expect(recorder.config!.encoder, AudioEncoder.pcm16bits);
      expect(recorder.config!.sampleRate, 16000);
      expect(recorder.config!.numChannels, 1);
      expect(recorder.config!.autoGain, false);
      expect(recorder.config!.echoCancel, false);
      expect(recorder.config!.noiseSuppress, false);
      native.time = 100000;
      final bytes = ByteData(1600);
      for (var i = 0; i < 800; i++) {
        bytes.setInt16(
          i * 2,
          (10000 * math.sin(2 * math.pi * 220 * i / 16000)).round(),
          Endian.little,
        );
      }
      recorder.audio.add(bytes.buffer.asUint8List());
      final reading = events.whereType<SensorReading>().single;
      expect(reading.kind, SensorReadingKind.audioFeatures);
      expect(reading.timestampUs, 1100000);
      expect(reading.values.length, 4);
      expect(reading.values[2], closeTo(220, 1));
      expect(reading.values[3], greaterThan(0.95));
    },
  );
  test('P2 processing is opt-in and keeps PCM derived-only capture', () async {
    final experimental = MediaSensorDevice(
      native: FixtureNative(),
      experimentalEchoCancellation: true,
      recorderFactory: () => recorder,
    );
    await experimental.start({SensorFamily.microphone}, 1);
    expect(recorder.config!.echoCancel, true);
    expect(recorder.config!.noiseSuppress, true);
    expect(recorder.config!.autoGain, false);
    expect(recorder.config!.encoder, AudioEncoder.pcm16bits);
    await experimental.dispose();
  });
  test(
    'stop immediately disposes a recorder whose startup is still pending',
    () async {
      recorder.gate = Completer<void>();
      final starting = device.start({SensorFamily.microphone}, 1);
      await Future<void>.delayed(Duration.zero);
      expect(recorder.config, isNotNull);
      final stopping = device.stop();
      expect(recorder.disposed, true);
      recorder.gate!.complete();
      await starting;
      await stopping;
      recorder.audio.add(Uint8List(1600));
      expect(events.whereType<SensorReading>(), isEmpty);
    },
  );
  test(
    'stop during camera initialization never starts a late stream or preview',
    () async {
      camera.gate = Completer<void>();
      final starting = device.start({SensorFamily.camera}, 1);
      await Future<void>.delayed(Duration.zero);
      expect(cameraQueries, 1);
      final stopping = device.stop();
      expect(camera.disposed, true);
      camera.gate!.complete();
      await starting;
      await stopping;
      expect(camera.streamStarts, 0);
      expect(device.preview.value, isNull);
    },
  );
  test(
    'background releases both resources; foreground never restarts capture',
    () async {
      await device.start({SensorFamily.camera, SensorFamily.microphone}, 1);
      expect(camera.streamStarts, 1);
      expect(device.preview.value, camera);
      device.didChangeAppLifecycleState(AppLifecycleState.inactive);
      expect(recorder.disposed, true);
      expect(camera.disposed, true);
      expect(device.preview.value, isNull);
      await Future<void>.delayed(Duration.zero);
      device.didChangeAppLifecycleState(AppLifecycleState.resumed);
      expect(camera.streamStarts, 1);
      expect(recorderCreations, 1);
    },
  );
  test('audio interruption and oversized buffers stop capture without forwarding raw data', () async {
    await device.start({SensorFamily.microphone}, 1);
    recorder.audio.add(Uint8List(8193));
    await Future<void>.delayed(Duration.zero);
    expect(events.whereType<SensorReading>(), isEmpty);
    expect(events.whereType<SensorFault>().single.reason, contains('buffer'));
    expect(recorder.disposed, true);
  });
}
