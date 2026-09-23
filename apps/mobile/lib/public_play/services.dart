import 'dart:async';

import 'api.dart';
import 'result_queue.dart';
import 'result_storage.dart';

/// One public-result owner per app, independent of campaign and temporary tests.
class PublicPlayServices {
  PublicPlayServices({
    PublicPlayApi? api,
    Future<PublicResultStorage> Function()? storage,
  }) : api = api ?? PublicPlayApi(LocalPublicTransport()),
       _storage = storage ?? FilePublicResultStorage.inAppSupport;
  final PublicPlayApi api;
  final Future<PublicResultStorage> Function() _storage;
  Future<PublicResultQueue>? _opening;
  PublicResultQueue? _queue;
  Timer? _retry;
  int _failures = 0;
  bool _foreground = true, _disposed = false;
  bool get foreground => _foreground && !_disposed;
  void restore() {
    unawaited(queue().then<void>((_) {}, onError: (Object _, StackTrace _) {}));
  }

  Future<PublicResultQueue> queue() {
    if (_disposed) return Future.error(StateError('Public play is closed.'));
    return _opening ??= _open();
  }

  Future<PublicResultQueue> _open() async {
    try {
      final queue = await PublicResultQueue.open(await _storage(), api);
      if (_disposed) {
        queue.dispose();
        throw StateError('Public play is closed.');
      }
      _queue = queue;
      queue.setForeground(_foreground);
      queue.addListener(_changed);
      if (_foreground) unawaited(queue.sendPending());
      return queue;
    } on Object {
      _opening = null;
      rethrow;
    }
  }

  void _changed() {
    final queue = _queue;
    if (queue == null) return;
    if (queue.sending || queue.pendingCount == 0) {
      _retry?.cancel();
      _retry = null;
      if (queue.pendingCount == 0) _failures = 0;
      return;
    }
    if (!foreground || _retry != null) return;
    const delays = [5, 15, 30, 60];
    _retry = Timer(Duration(seconds: delays[_failures.clamp(0, 3)]), () {
      _retry = null;
      _failures = (_failures + 1).clamp(0, 3);
      unawaited(queue.sendPending());
    });
  }

  void setForeground(bool value) {
    _foreground = value;
    _retry?.cancel();
    _retry = null;
    _queue?.setForeground(value);
    if (foreground && _queue != null) unawaited(_queue!.sendPending());
  }

  void dispose() {
    _disposed = true;
    _retry?.cancel();
    _queue?.removeListener(_changed);
    _queue?.dispose();
  }
}
