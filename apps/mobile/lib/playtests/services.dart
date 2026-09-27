import 'dart:async';

import 'api.dart';
import 'result_queue.dart';
import 'result_storage.dart';

/// One queue owner per app isolate. Navigation never starts a second writer.
/// Retry waits grow to one minute. Backgrounding cancels scheduled work and
/// stops the remaining batch after any in-flight request settles.
class PlaytestServices {
  PlaytestServices({
    PlaytestApi? api,
    Future<ResultStorage> Function()? storage,
  }) : api = api ?? PlaytestApi(LocalPlaytestTransport()),
       _storage = storage ?? FileResultStorage.inAppSupport;
  final PlaytestApi api;
  final Future<ResultStorage> Function() _storage;
  Future<ResultQueue>? _opening;
  ResultQueue? _queue;
  Timer? _retry;
  int _failures = 0;
  bool _foreground = true, _disposed = false;

  void restore() {
    // A corrupt queue must not prevent bundled play. Opening the workshop shows
    // the storage error and offers a retry without deleting either copy.
    unawaited(queue().then<void>((_) {}, onError: (Object _, StackTrace _) {}));
  }

  Future<ResultQueue> queue() {
    if (_disposed) return Future.error(StateError('Playtests are closed.'));
    return _opening ??= _open();
  }

  Future<ResultQueue> _open() async {
    try {
      final queue = await ResultQueue.open(
        await _storage(),
        api,
        clock: api.clock,
      );
      if (_disposed) {
        queue.dispose();
        throw StateError('Playtests are closed.');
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
    if (!_foreground || _disposed || _retry != null) return;
    const seconds = [5, 15, 30, 60];
    _retry = Timer(Duration(seconds: seconds[_failures.clamp(0, 3)]), () {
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
    if (value && !_disposed && _queue != null) unawaited(_queue!.sendPending());
  }

  void dispose() {
    _disposed = true;
    _retry?.cancel();
    _queue?.removeListener(_changed);
    _queue?.dispose();
  }
}
