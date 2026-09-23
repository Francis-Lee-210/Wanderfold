import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';

import 'qr_capture.dart';
import 'qr_scanner_controller.dart';

class QrScannerPage extends StatefulWidget {
  const QrScannerPage({super.key, this.controller});

  /// The page takes ownership, including disposal. Injection is for local QA.
  final QrScannerController? controller;
  @override
  State<QrScannerPage> createState() => _QrScannerPageState();
}

class _QrScannerPageState extends State<QrScannerPage>
    with WidgetsBindingObserver {
  late final _scanner =
      widget.controller ?? QrScannerController(CameraQrCapture());
  bool _foreground = true, _leaving = false;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _foreground =
        WidgetsBinding.instance.lifecycleState == null ||
        WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    setState(() => _foreground = state == AppLifecycleState.resumed);
    // A permission dialog may interrupt initialization. Its return never
    // restarts acquisition; the player explicitly presses Start again.
    if (!_foreground) unawaited(_scanner.stop());
  }

  Future<void> _leave([String? credential]) async {
    if (_leaving) return;
    setState(() => _leaving = true);
    await _scanner.stop();
    if (mounted) Navigator.of(context).pop(credential);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _scanner.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PopScope<String>(
    canPop: false,
    onPopInvokedWithResult: (didPop, result) {
      if (!didPop) unawaited(_leave());
    },
    child: Scaffold(
      appBar: AppBar(
        title: const Text('Scan playtest QR'),
        leading: BackButton(
          onPressed: _leaving ? null : () => unawaited(_leave()),
        ),
      ),
      body: SafeArea(
        child: ListenableBuilder(
          listenable: Listenable.merge([_scanner, _scanner.capture]),
          builder: (context, _) {
            final camera = _scanner.capture.preview;
            final phase = _scanner.phase;
            final active = [
              QrScannerPhase.starting,
              QrScannerPhase.scanning,
              QrScannerPhase.stopping,
            ].contains(phase);
            return SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 700),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Use the QR code shown by your local map editor. Camera images stay in memory and are not uploaded or saved.',
                      ),
                      const SizedBox(height: 12),
                      if (camera != null && phase == QrScannerPhase.scanning)
                        SizedBox(
                          height: 190,
                          child: Center(child: CameraPreview(camera)),
                        ),
                      Text(
                        _scanner.message,
                        key: const ValueKey('qr-status'),
                        semanticsLabel: _scanner.message,
                      ),
                      const SizedBox(height: 12),
                      if (phase == QrScannerPhase.found)
                        FilledButton.icon(
                          onPressed: !_foreground || _leaving
                              ? null
                              : () => unawaited(_leave(_scanner.credential)),
                          icon: const Icon(Icons.check),
                          label: const Text('Use this playtest'),
                        )
                      else
                        FilledButton.icon(
                          onPressed: !_foreground || _leaving || active
                              ? null
                              : _scanner.start,
                          icon: const Icon(Icons.qr_code_scanner),
                          label: Text(
                            phase == QrScannerPhase.starting
                                ? 'Opening camera…'
                                : 'Start camera',
                          ),
                        ),
                      if (phase == QrScannerPhase.scanning)
                        OutlinedButton(
                          onPressed: _leaving ? null : _scanner.stop,
                          child: const Text('Stop camera'),
                        ),
                      TextButton(
                        onPressed: _leaving ? null : () => unawaited(_leave()),
                        child: const Text('Use PIN instead'),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    ),
  );
}
