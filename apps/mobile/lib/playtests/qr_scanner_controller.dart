import 'dart:async';
import 'dart:isolate';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';

import 'qr_capture.dart';
import 'qr_decoder.dart';

enum QrScannerPhase { idle, starting, scanning, stopping, found, unavailable }

class QrScannerController extends ChangeNotifier {
  QrScannerController(this.capture, {Future<QrRead> Function(QrFrame)? decode})
    : _decode = decode ?? _decodeOffThread;
  final QrCapture capture;
  final Future<QrRead> Function(QrFrame) _decode;
  QrScannerPhase phase = QrScannerPhase.idle;
  String message =
      'Point the rear camera at the QR code in your local workshop.';
  String? credential;
  int _generation = 0;
  bool _closed = false, _decoding = false;
  void _notify() {
    if (!_closed) notifyListeners();
  }

  bool _current(int generation) => !_closed && generation == _generation;

  Future<void> start() async {
    if (_closed ||
        [
          QrScannerPhase.starting,
          QrScannerPhase.scanning,
          QrScannerPhase.stopping,
        ].contains(phase)) {
      return;
    }
    final generation = ++_generation;
    credential = null;
    phase = QrScannerPhase.starting;
    message = 'Opening the camera…';
    _notify();
    try {
      await capture.start(
        (frame) => unawaited(_frame(frame, generation)),
        (error) => unawaited(_fail(error, generation)),
      );
      if (!_current(generation) || phase != QrScannerPhase.starting) return;
      phase = QrScannerPhase.scanning;
      message = 'Keep the whole QR code visible, including its white border.';
      _notify();
    } on Object catch (error) {
      await _fail(error, generation);
    }
  }

  Future<void> _frame(QrFrame frame, int generation) async {
    if (!_current(generation) ||
        _decoding ||
        ![QrScannerPhase.starting, QrScannerPhase.scanning].contains(phase)) {
      return;
    }
    _decoding = true;
    try {
      final read = await _decode(frame);
      if (!_current(generation)) return;
      if (read.kind == QrReadKind.playtest) {
        phase = QrScannerPhase.stopping;
        message = 'QR recognized. Closing camera…';
        _notify();
        await capture.stop();
        if (!_current(generation)) return;
        credential = read.credential;
        phase = QrScannerPhase.found;
        message = 'Playtest QR recognized. Review its verified snapshot next.';
        _notify();
      } else if (read.kind == QrReadKind.unrelated) {
        message = 'This is not a Swaybound playtest QR. Scan the workshop code or use its PIN.';
        _notify();
      }
    } on Object catch (error) {
      await _fail(error, generation);
    } finally {
      _decoding = false;
    }
  }

  Future<void> _fail(Object error, int generation) async {
    if (!_current(generation)) return;
    final failureGeneration = ++_generation;
    phase = QrScannerPhase.stopping;
    credential = null;
    _notify();
    try {
      await capture.stop();
    } on Object {
      /* Explicitly remain unavailable. */
    }
    if (!_current(failureGeneration)) return;
    phase = QrScannerPhase.unavailable;
    message = error is CameraException && error.code.startsWith('CameraAccess')
        ? 'Camera access is unavailable. You can enter the workshop PIN instead, or change camera access in system settings.'
        : 'The camera could not scan here. Retry, or enter the workshop PIN instead.';
    _notify();
  }

  Future<void> stop() async {
    final generation = ++_generation;
    credential = null;
    phase = QrScannerPhase.stopping;
    _notify();
    try {
      await capture.stop();
      if (!_current(generation)) return;
      phase = QrScannerPhase.idle;
      message = 'Camera stopped. Start again when you are ready.';
    } on Object {
      if (!_current(generation)) return;
      phase = QrScannerPhase.unavailable;
      message = 'The camera is unavailable. Return to PIN entry.';
    }
    _notify();
  }

  @override
  void dispose() {
    _closed = true;
    _generation++;
    credential = null;
    capture.dispose();
    super.dispose();
  }
}

Future<QrRead> _decodeOffThread(QrFrame frame) =>
    Isolate.run(() => decodePlaytestQr(frame));
