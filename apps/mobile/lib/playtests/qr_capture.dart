import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';

import 'qr_decoder.dart';

abstract class QrCapture extends ChangeNotifier {
  CameraController? get preview;
  Future<void> start(
    void Function(QrFrame) onFrame,
    void Function(Object) onError,
  );
  Future<void> stop();
}

/// Owns one camera from initialization through disposal, including cancellation
/// while initialize() is pending. Never requests microphone access or records.
class CameraQrCapture extends QrCapture {
  CameraQrCapture({
    Future<List<CameraDescription>> Function()? cameras,
    CameraController Function(CameraDescription)? factory,
  }) : _cameras = cameras ?? availableCameras,
       _factory = factory ?? _makeCamera;

  final Future<List<CameraDescription>> Function() _cameras;
  final CameraController Function(CameraDescription) _factory;
  Future<void> _tail = Future.value();
  CameraController? _controller;
  int _generation = 0;
  bool _ready = false, _disposed = false;
  @override
  CameraController? get preview => _ready ? _controller : null;

  @override
  Future<void> start(
    void Function(QrFrame) onFrame,
    void Function(Object) onError,
  ) {
    final generation = ++_generation;
    bool current() => !_disposed && generation == _generation;
    final operation = _tail.then((_) async {
      await _release();
      if (!current()) return;
      CameraController? camera;
      try {
        final cameras = await _cameras();
        if (!current()) return;
        final rear = cameras.where(
          (c) => c.lensDirection == CameraLensDirection.back,
        );
        if (rear.isEmpty) {
          throw CameraException('Unavailable', 'No rear camera');
        }
        camera = _factory(rear.first);
        _controller = camera;
        await camera.initialize();
        if (!current()) return;
        final clock = Stopwatch()..start();
        var previousMs = -300;
        var failed = false;
        void fail(Object error) {
          if (current() && !failed) {
            failed = true;
            onError(error);
          }
        }

        final activeCamera = camera;
        camera.addListener(() {
          if (activeCamera.value.hasError) {
            fail(CameraException('CaptureFailed', 'Camera stream stopped'));
          }
        });
        await camera.startImageStream((image) {
          if (!current() ||
              failed ||
              clock.elapsedMilliseconds - previousMs < 300) {
            return;
          }
          previousMs = clock.elapsedMilliseconds;
          try {
            final format = image.format.group;
            if (![
                  ImageFormatGroup.bgra8888,
                  ImageFormatGroup.yuv420,
                  ImageFormatGroup.nv21,
                ].contains(format) ||
                image.planes.isEmpty) {
              throw const FormatException('Unsupported camera format.');
            }
            final plane = image.planes.first;
            final bgra = format == ImageFormatGroup.bgra8888;
            onFrame(
              qrLuminance(
                width: image.width,
                height: image.height,
                bytes: plane.bytes,
                rowStride: plane.bytesPerRow,
                pixelStride: plane.bytesPerPixel ?? (bgra ? 4 : 1),
                bgra: bgra,
              ),
            );
          } on Object catch (error) {
            fail(error);
          }
        });
        if (current() && !failed) {
          _ready = true;
          notifyListeners();
        }
      } on Object {
        await _release();
        rethrow;
      } finally {
        if (!current()) await _release();
      }
    });
    // Keep serialization usable after permission denial or initialization error.
    _tail = operation.then<void>((_) {}, onError: (Object _, StackTrace _) {});
    return operation;
  }

  Future<void> _release() async {
    _ready = false;
    final camera = _controller;
    _controller = null;
    if (camera != null) await camera.dispose();
  }

  @override
  Future<void> stop() {
    _generation++;
    _ready = false;
    final operation = _tail.then((_) => _release());
    _tail = operation.then<void>((_) {}, onError: (Object _, StackTrace _) {});
    return operation;
  }

  @override
  void dispose() {
    _disposed = true;
    unawaited(stop().catchError((Object _) {}));
    super.dispose();
  }
}

CameraController _makeCamera(CameraDescription description) => CameraController(
  description,
  ResolutionPreset.medium,
  enableAudio: false,
  imageFormatGroup: defaultTargetPlatform == TargetPlatform.iOS
      ? ImageFormatGroup.bgra8888
      : ImageFormatGroup.yuv420,
);
