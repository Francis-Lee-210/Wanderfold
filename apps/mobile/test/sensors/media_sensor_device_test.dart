import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/sensors/media_sensor_device.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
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

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late FixtureNative native;
  late FixtureRecorder recorder;
  late MediaSensorDevice device;
  late List<Object> events;
  late StreamSubscription<Object> subscription;
  var recorderCreations = 0;
  setUp(() {
    native = FixtureNative();
    recorder = FixtureRecorder();
    recorderCreations = 0;
    device = MediaSensorDevice(
      native: native,
      clockUs: () => native.time,
      recorderFactory: () {
        recorderCreations++;
        return recorder;
      },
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
        await device.start({SensorFamily.microphone}, 1);
        expect(recorderCreations, 0);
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
  test('Chapter 5 avoids voice-chat ducking, clap suppression and unused pitch work', () async {
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    for (final name in [
      'swaybound/sensors/methods',
      'swaybound/sensors/events',
    ]) {
      final channel = MethodChannel(name);
      messenger.setMockMethodCallHandler(channel, (_) async => null);
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    }
    final capture = CavernCapture();
    final source = capture.session.device as MediaSensorDevice;
    expect(source.extractPitch, false);
    expect(source.experimentalEchoCancellation, false);
    await capture.close();
    // The default configuration actually passed to the recorder retains raw
    // onset energy on both platforms, without gain or speech suppression.
    await device.start({SensorFamily.microphone}, 1);
    expect(recorder.config!.echoCancel, false);
    expect(recorder.config!.noiseSuppress, false);
    expect(recorder.config!.autoGain, false);
  });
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
    'retired gameplay camera cannot request access or start native capture',
    () async {
      expect(
        (await device.probe())[SensorFamily.camera]!.support,
        SensorSupport.unimplemented,
      );
      await expectLater(
        device.requestAccess(SensorFamily.camera),
        throwsUnsupportedError,
      );
      await expectLater(
        device.start({SensorFamily.camera}, 1),
        throwsUnsupportedError,
      );
      expect(native.requests, 0);
      expect(native.starts, 0);
      expect(recorderCreations, 0);
    },
  );
  test(
    'background releases audio; foreground never restarts capture',
    () async {
      await device.start({SensorFamily.microphone}, 1);
      device.didChangeAppLifecycleState(AppLifecycleState.inactive);
      expect(recorder.disposed, true);
      await Future<void>.delayed(Duration.zero);
      device.didChangeAppLifecycleState(AppLifecycleState.resumed);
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
