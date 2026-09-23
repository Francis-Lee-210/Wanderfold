import 'dart:async';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/playtests/qr_capture.dart';
import 'package:journalocracy_mobile/playtests/qr_decoder.dart';
import 'package:journalocracy_mobile/playtests/qr_scanner_controller.dart';
import 'package:journalocracy_mobile/playtests/qr_scanner_page.dart';

Future<QrFrame> fixture(String name) async {
  final bytes = await File('test/fixtures/qr/$name.png').readAsBytes();
  final codec = await ui.instantiateImageCodec(bytes);
  final image = (await codec.getNextFrame()).image;
  final rgba = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!;
  final pixels = Uint8List(image.width * image.height);
  for (var i = 0; i < pixels.length; i++) {
    pixels[i] = rgba.getUint8(i * 4);
  }
  final frame = QrFrame(image.width, image.height, pixels);
  image.dispose();
  codec.dispose();
  return frame;
}

class FixtureCapture extends QrCapture {
  int starts = 0, stops = 0;
  bool closed = false;
  Completer<void>? startGate, stopGate;
  Object? error;
  late void Function(QrFrame) emit;
  @override
  CameraController? get preview => null;
  @override
  Future<void> start(
    void Function(QrFrame) onFrame,
    void Function(Object) onError,
  ) async {
    starts++;
    emit = onFrame;
    await startGate?.future;
    if (error != null) throw error!;
  }

  @override
  Future<void> stop() async {
    stops++;
    await stopGate?.future;
  }

  @override
  void dispose() {
    closed = true;
    super.dispose();
  }
}

class FixtureCamera extends CameraController {
  FixtureCamera(CameraDescription description)
    : super(description, ResolutionPreset.medium, enableAudio: false);
  final gate = Completer<void>();
  int streamStarts = 0, releases = 0;
  @override
  Future<void> initialize() => gate.future;
  @override
  Future<void> startImageStream(onAvailable) async {
    streamStarts++;
  }

  @override
  Future<void> dispose() async {
    releases++;
    await super.dispose();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final tiny = QrFrame(1, 1, Uint8List(1));
  const link =
      'swaybound://play/session?token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

  test('independent Web PNG decodes to the exact restricted link', () async {
    final read = decodePlaytestQr(await fixture('valid'));
    expect(read.kind, QrReadKind.playtest);
    expect(read.credential, link);
  });
  test(
    'camera frame reaches the real isolate decoder and closes capture',
    () async {
      final capture = FixtureCapture();
      final scanner = QrScannerController(capture);
      final done = Completer<void>();
      scanner.addListener(() {
        if (scanner.phase == QrScannerPhase.found && !done.isCompleted) {
          done.complete();
        }
      });
      await scanner.start();
      capture.emit(await fixture('valid'));
      await done.future.timeout(const Duration(seconds: 10));
      expect(scanner.credential, link);
      expect(capture.stops, 1);
      scanner.dispose();
    },
  );
  test('unrelated URL, PIN-only QR and duplicate token are rejected', () async {
    for (final name in ['external', 'pin', 'duplicate']) {
      final result = decodePlaytestQr(await fixture(name));
      expect(result.kind, QrReadKind.unrelated, reason: name);
      expect(result.credential, isNull);
    }
  });
  test(
    'rotation, lower contrast, row padding and BGRA conversion decode',
    () async {
      final frame = await fixture('valid');
      for (var turns = 0; turns < 4; turns++) {
        final side = frame.width;
        final rowStride = side * 4 + 20;
        final bgra = Uint8List(rowStride * side);
        for (var y = 0; y < side; y++) {
          for (var x = 0; x < side; x++) {
            var a = x, b = y;
            for (var i = 0; i < turns; i++) {
              final previous = a;
              a = side - 1 - b;
              b = previous;
            }
            final value = frame.luminance[b * side + a] == 0 ? 60 : 210;
            final offset = y * rowStride + x * 4;
            bgra.setRange(offset, offset + 4, [value, value, value, 255]);
          }
        }
        final sampled = qrLuminance(
          width: side,
          height: side,
          bytes: bgra,
          rowStride: rowStride,
          pixelStride: 4,
          bgra: true,
        );
        expect(
          decodePlaytestQr(sampled).credential,
          link,
          reason: '$turns quarter turns',
        );
      }
    },
  );
  test('blank image does not resolve a credential', () {
    final result = decodePlaytestQr(QrFrame(100, 100, Uint8List(10000)));
    expect(result.kind, QrReadKind.notFound);
  });
  test(
    'bounds reject malformed planes before indexing and bound downsampling',
    () {
      expect(() => QrFrame(641, 1, Uint8List(641)), throwsFormatException);
      for (final (width, stride, length, pixel) in [
        (4097, 4097, 4097, 1),
        (4, 3, 8, 1),
        (4, 4, 7, 1),
        (4, 4, 8, 2),
      ]) {
        expect(
          () => qrLuminance(
            width: width,
            height: 2,
            bytes: Uint8List(length),
            rowStride: stride,
            pixelStride: pixel,
            bgra: false,
          ),
          throwsFormatException,
        );
      }
      final frame = qrLuminance(
        width: 1920,
        height: 1080,
        bytes: Uint8List(1920 * 1080),
        rowStride: 1920,
        pixelStride: 1,
        bgra: false,
      );
      expect((frame.width, frame.height), (640, 360));
    },
  );
  test(
    'pending decode is dropped after stop; no overlap or automatic restart',
    () async {
      final capture = FixtureCapture();
      final decoded = Completer<QrRead>();
      var decodes = 0;
      final scanner = QrScannerController(
        capture,
        decode: (_) {
          decodes++;
          return decoded.future;
        },
      );
      await scanner.start();
      capture.emit(tiny);
      capture.emit(tiny);
      expect(decodes, 1);
      await scanner.stop();
      decoded.complete(const QrRead(QrReadKind.playtest, link));
      await Future<void>.delayed(Duration.zero);
      expect(scanner.credential, isNull);
      expect(scanner.phase, QrScannerPhase.idle);
      expect(capture.starts, 1);
      scanner.dispose();
    },
  );
  test(
    'found credential is exposed only after the camera is released',
    () async {
      final capture = FixtureCapture()..stopGate = Completer<void>();
      final scanner = QrScannerController(
        capture,
        decode: (_) async => const QrRead(QrReadKind.playtest, link),
      );
      await scanner.start();
      capture.emit(tiny);
      await Future<void>.delayed(Duration.zero);
      expect(scanner.phase, QrScannerPhase.stopping);
      expect(scanner.credential, isNull);
      capture.stopGate!.complete();
      await Future<void>.delayed(Duration.zero);
      expect(scanner.phase, QrScannerPhase.found);
      expect(scanner.credential, link);
      scanner.dispose();
    },
  );
  test(
    'camera denial has persistent PIN fallback and no hidden retry',
    () async {
      final capture = FixtureCapture()
        ..error = CameraException('CameraAccessDenied', 'fixture');
      final scanner = QrScannerController(capture);
      await scanner.start();
      expect(scanner.phase, QrScannerPhase.unavailable);
      expect(scanner.message, contains('PIN'));
      expect(capture.starts, 1);
      scanner.dispose();
    },
  );
  test(
    'native camera pending initialization releases before stop completes',
    () async {
      const description = CameraDescription(
        name: 'fixture',
        lensDirection: CameraLensDirection.back,
        sensorOrientation: 90,
      );
      final camera = FixtureCamera(description);
      final capture = CameraQrCapture(
        cameras: () async => [description],
        factory: (_) => camera,
      );
      final started = capture.start((_) {}, (_) {});
      await Future<void>.delayed(Duration.zero);
      var stopped = false;
      final stop = capture.stop().then((_) => stopped = true);
      expect(stopped, false);
      camera.gate.complete();
      await started;
      await stop;
      expect(camera.streamStarts, 0);
      expect(camera.releases, 1);
      expect(capture.preview, isNull);
      capture.dispose();
    },
  );
  test(
    'padded Y plane ignores chroma and is copied before buffer reuse',
    () async {
      final frame = await fixture('valid');
      final stride = frame.width + 13;
      final yuv = Uint8List(stride * frame.height + 100);
      yuv.fillRange(0, yuv.length, 127);
      for (var y = 0; y < frame.height; y++) {
        yuv.setRange(
          y * stride,
          y * stride + frame.width,
          frame.luminance,
          y * frame.width,
        );
      }
      final copied = qrLuminance(
        width: frame.width,
        height: frame.height,
        bytes: yuv,
        rowStride: stride,
        pixelStride: 1,
        bgra: false,
      );
      yuv.fillRange(0, yuv.length, 0);
      expect(decodePlaytestQr(copied).credential, link);
    },
  );
  test(
    'native camera initialization failure releases its owned controller',
    () async {
      const description = CameraDescription(
        name: 'fixture',
        lensDirection: CameraLensDirection.back,
        sensorOrientation: 90,
      );
      final camera = FixtureCamera(description);
      final capture = CameraQrCapture(
        cameras: () async => [description],
        factory: (_) => camera,
      );
      final start = capture.start((_) {}, (_) {});
      final failure = expectLater(start, throwsA(isA<CameraException>()));
      await Future<void>.delayed(Duration.zero);
      camera.gate.completeError(
        CameraException('CameraAccessDenied', 'fixture'),
      );
      await failure;
      expect(camera.releases, 1);
      expect(camera.streamStarts, 0);
      await capture.stop();
      expect(camera.releases, 1);
      capture.dispose();
    },
  );
  testWidgets(
    'entering never captures; background stops; returning needs Start',
    (tester) async {
      final capture = FixtureCapture();
      final scanner = QrScannerController(capture);
      await tester.pumpWidget(
        MaterialApp(home: QrScannerPage(controller: scanner)),
      );
      expect(capture.starts, 0);
      await tester.tap(find.text('Start camera'));
      await tester.pumpAndSettle();
      expect(capture.starts, 1);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pumpAndSettle();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(scanner.phase, QrScannerPhase.idle);
      expect(capture.starts, 1);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );
  testWidgets('use PIN leaves only after capture cleanup and disposes owner', (
    tester,
  ) async {
    final capture = FixtureCapture()..stopGate = Completer<void>();
    final scanner = QrScannerController(capture);
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<String>(
                builder: (_) => QrScannerPage(controller: scanner),
              ),
            ),
            child: const Text('Open'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Use PIN instead'));
    await tester.pumpAndSettle();
    expect(find.text('Scan playtest QR'), findsOneWidget);
    capture.stopGate!.complete();
    await tester.pumpAndSettle();
    expect(find.text('Open'), findsOneWidget);
    expect(capture.closed, isTrue);
    expect(tester.takeException(), isNull);
  });
}
