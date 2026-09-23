import 'dart:async';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:swaybound_sensors/swaybound_sensors.dart';

import 'media_features.dart';

enum SyntheticScene {
  steady,
  tilt,
  rotate,
  pulse,
  magneticInterference,
  nearThenFar,
  dim,
  highPressure,
  softSound,
  clap,
  hum,
  audioClipped,
  audioMissing,
  redCard,
  blueCard,
  cameraCovered,
  mixedColours,
  alternateRegion,
}

/// Explicit synthetic fixture source. It never opens a device or requests access.
class SyntheticSensorDevice implements SensorDevice {
  final _events = StreamController<Object>.broadcast(sync: true);
  final _clock = Stopwatch()..start();
  Timer? _timer;
  int _generation = 0;
  SyntheticScene scene = SyntheticScene.steady;
  static const supported = {
    SensorFamily.accelerometer,
    SensorFamily.gyroscope,
    SensorFamily.magnetometer,
    SensorFamily.proximity,
    SensorFamily.ambientLight,
    SensorFamily.barometer,
    SensorFamily.microphone,
    SensorFamily.camera,
    SensorFamily.location,
  };
  @override
  Stream<Object> get events => _events.stream;
  @override
  Future<void> requestAccess(SensorFamily family) async {}
  @override
  Future<Map<SensorFamily, SensorCapability>> probe() async => {
    for (final family in SensorFamily.values)
      family: SensorCapability(
        family,
        supported.contains(family)
            ? SensorSupport.available
            : SensorSupport.unimplemented,
        SensorPermission.notRequired,
        supported.contains(family)
            ? 'Synthetic fixture; no hardware access.'
            : 'This fixture is not implemented yet.',
      ),
  };
  @override
  Future<int> readClock() async => _clock.elapsedMicroseconds;
  @override
  Future<void> start(Set<SensorFamily> families, int session) async {
    final stopping = stop();
    final generation = _generation;
    await stopping;
    if (generation != _generation) return;
    final start = _clock.elapsedMicroseconds;
    final pcm = PcmFeatureExtractor();
    final random = math.Random(734);
    var count = 0;
    _timer = Timer.periodic(const Duration(milliseconds: 20), (_) {
      final now = _clock.elapsedMicroseconds;
      final elapsed = (now - start) / 1000000;
      final selected = elapsed < 1.3 ? SyntheticScene.steady : scene;
      void emit(
        SensorReadingKind kind,
        List<double> values, {
        int quality = 1000,
      }) => _events.add(
        SensorReading(
          session: session,
          kind: kind,
          timestampUs: now,
          values: values,
          quality: quality,
          quarterTurns: 1,
        ),
      );
      final angle = selected == SyntheticScene.tilt ? math.pi / 15 : 0.0;
      if (count == 0 && families.contains(SensorFamily.location)) {
        emit(SensorReadingKind.regionSeed, [
          scene == SyntheticScene.alternateRegion ? 267 : 734,
        ]);
      }
      if (families.contains(SensorFamily.accelerometer)) {
        emit(SensorReadingKind.gravity, [0, math.sin(angle), -math.cos(angle)]);
        emit(SensorReadingKind.acceleration, [
          selected == SyntheticScene.pulse && elapsed % 2 < 0.1 ? 4 : 0,
          0,
          0,
        ]);
      }
      if (families.contains(SensorFamily.gyroscope)) {
        emit(SensorReadingKind.rotationRate, [0, 0, 0]);
        final rotation = selected == SyntheticScene.rotate ? math.pi / 9 : 0.0;
        emit(SensorReadingKind.attitude, [
          0,
          0,
          math.sin(rotation / 2),
          math.cos(rotation / 2),
        ]);
      }
      if (families.contains(SensorFamily.magnetometer)) {
        emit(SensorReadingKind.magneticField, [
          -30,
          0,
          -25,
        ], quality: selected == SyntheticScene.magneticInterference ? 0 : 1000);
      }
      if (families.contains(SensorFamily.proximity)) {
        emit(SensorReadingKind.proximity, [
          selected == SyntheticScene.nearThenFar &&
                  elapsed % 3 > 1.5 &&
                  elapsed % 3 < 2.2
              ? 1
              : 0,
        ]);
      }
      if (count % 5 == 0 && families.contains(SensorFamily.ambientLight)) {
        emit(SensorReadingKind.illuminance, [
          selected == SyntheticScene.dim ? 2 : 500,
        ]);
      }
      if (count % 25 == 0 && families.contains(SensorFamily.barometer)) {
        emit(SensorReadingKind.pressure, [
          selected == SyntheticScene.highPressure ? 1040 : 1013.25,
        ]);
      }
      if (families.contains(SensorFamily.microphone)) {
        final audioScene = elapsed < 2.4 ? SyntheticScene.steady : scene;
        final bytes = ByteData(640);
        for (var i = 0; i < 320; i++) {
          final sample = count * 320 + i;
          final noise = (random.nextDouble() * 2 - 1) * 0.003;
          final value = switch (audioScene) {
            SyntheticScene.softSound =>
              noise + 0.04 * math.sin(2 * math.pi * 220 * sample / 16000),
            SyntheticScene.hum =>
              noise +
                  0.04 *
                      math.sin(
                        2 *
                            math.pi *
                            (elapsed < 3.6 ? 220 : 311.127) *
                            sample /
                            16000,
                      ),
            SyntheticScene.clap => elapsed % 2 < 0.1 ? noise * 60 : noise,
            SyntheticScene.audioClipped => sample % 40 < 20 ? 1.0 : -1.0,
            SyntheticScene.audioMissing => 0.0,
            _ => noise,
          };
          bytes.setInt16(
            i * 2,
            (value * 32767).round().clamp(-32768, 32767),
            Endian.little,
          );
        }
        for (final f in pcm.pushPcm16(bytes.buffer.asUint8List())) {
          emit(SensorReadingKind.audioFeatures, [
            f.rms,
            f.clippedFraction,
            f.pitchHz,
            f.pitchConfidence,
          ]);
        }
      }
      if (count % 5 == 0 && families.contains(SensorFamily.camera)) {
        final bytes = Uint8List(32 * 32 * 4);
        for (var i = 0; i < 32 * 32; i++) {
          final (r, g, b) = switch (selected) {
            SyntheticScene.redCard => (220, 24, 30),
            SyntheticScene.blueCard => (30, 24, 220),
            SyntheticScene.cameraCovered => (8, 8, 8),
            SyntheticScene.mixedColours =>
              i % 32 < 16 ? (255, 0, 0) : (0, 255, 255),
            _ => (128, 128, 128),
          };
          bytes.setRange(i * 4, i * 4 + 4, [b, g, r, 255]);
        }
        final f = extractCameraFeatures(
          width: 32,
          height: 32,
          format: CameraRasterFormat.bgra8888,
          planes: [CameraPlane(bytes, rowStride: 128, pixelStride: 4)],
        );
        emit(SensorReadingKind.cameraFeatures, [
          f.luminance,
          f.hue,
          f.saturation,
          f.colourConfidence,
          f.darkFraction,
          f.overexposedFraction,
        ]);
      }
      count++;
    });
  }

  @override
  Future<void> stop() async {
    ++_generation;
    _timer?.cancel();
    _timer = null;
  }

  @override
  Future<void> dispose() async {
    await stop();
    await _events.close();
  }
}
