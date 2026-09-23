import 'package:flutter/foundation.dart';

import '../playtests/api.dart';
import '../playtests/completion_record.dart';
import '../levels/level_json.dart';
import 'api.dart';
import 'protocol.dart';
import 'result_storage.dart';

class PublicResultQueue extends ChangeNotifier {
  PublicResultQueue._(this.storage, this.api, this._state);
  final PublicResultStorage storage;
  final PublicPlayApi api;
  PublicQueueState _state;
  Future<void> _writes = Future.value();
  bool _disposed = false, _foreground = true, sending = false;
  String? lastError;
  final Map<String, String> _messages = {};
  List<PublicDelivery> get history => _state.history;
  List<PendingPublicResult> get pending => _state.pending;
  int get pendingCount => pending.length;
  bool get canRecord => pendingCount < PublicQueueState.maxEntries;
  static Future<PublicResultQueue> open(
    PublicResultStorage storage,
    PublicPlayApi api,
  ) async => PublicResultQueue._(storage, api, await storage.read());
  void _notify() {
    if (!_disposed) notifyListeners();
  }

  String message(String id) =>
      _messages[id] ??
      history.where((entry) => entry.report.id == id).firstOrNull?.message ??
      (pending.any((entry) => entry.report.id == id)
          ? 'Saved on this device. Waiting to send.'
          : '');
  void _message(String id, String text) {
    _messages[id] = text;
    while (_messages.length > 40) {
      _messages.remove(_messages.keys.first);
    }
    _notify();
  }

  Future<void> _edit(Future<void> Function() work) {
    final next = _writes.then((_) => work());
    _writes = next.catchError((Object _) {});
    return next;
  }

  Future<void> enqueue(PendingPublicResult input) => _edit(() async {
    final entry = PendingPublicResult.parse(input.toJson());
    final existing = pending
        .where((row) => row.report.id == entry.report.id)
        .firstOrNull;
    final completed = history
        .where((row) => row.report.id == entry.report.id)
        .firstOrNull;
    if (existing != null) {
      if (canonicalLevelJson(existing.toJson()) !=
          canonicalLevelJson(entry.toJson())) {
        publicInvalid(
          'A public completion identifier was reused for different data.',
        );
      }
      return;
    }
    if (completed != null) {
      if (completed.report.canonical != entry.report.canonical) {
        publicInvalid(
          'A public completion identifier was reused for different data.',
        );
      }
      return;
    }
    _state = await storage.save(_state.generation, [
      ...pending,
      entry,
    ], history);
    _message(entry.report.id, 'Saved on this device. Waiting to send.');
  });
  Future<void> _finish(
    PendingPublicResult entry,
    DeliveryOutcome outcome,
    String message, {
    ResultReceipt? receipt,
  }) => _edit(() async {
    final record = PublicDelivery(
      report: entry.report,
      outcome: outcome,
      message: message,
      receipt: receipt,
    );
    _state = await storage.save(
      _state.generation,
      pending.where((row) => row.report.id != entry.report.id).toList(),
      [record, ...history].take(PublicQueueState.maxEntries).toList(),
    );
    _message(entry.report.id, message);
  });
  void setForeground(bool value) {
    _foreground = value;
  }

  Future<void> sendPending() async {
    if (sending || _disposed || !_foreground) return;
    sending = true;
    lastError = null;
    _notify();
    try {
      await _writes;
      for (final entry in List<PendingPublicResult>.of(pending)) {
        if (_disposed || !_foreground) break;
        try {
          if (!entry.grant.expiresAt.isAfter(api.clock())) {
            await _finish(
              entry,
              DeliveryOutcome.expired,
              'Public result entry expired. The completed run is retained on this device.',
            );
            continue;
          }
          _message(entry.report.id, 'Sending public completion…');
          final receipt = await api.report(entry.grant, entry.report);
          await _finish(
            entry,
            DeliveryOutcome.accepted,
            'Received by the workshop for this public version.',
            receipt: receipt,
          );
        } on PlaytestRequestException catch (error) {
          if ([400, 401, 404, 409, 410, 422].contains(error.status)) {
            try {
              await _finish(
                entry,
                error.status == 410
                    ? DeliveryOutcome.expired
                    : DeliveryOutcome.rejected,
                error.message,
              );
            } on Object {
              lastError =
                  'Could not save the response. Retry the same pending result.';
              _message(entry.report.id, lastError!);
              break;
            }
          } else {
            lastError = error.message;
            _message(entry.report.id, 'Saved on this device. ${error.message}');
            break;
          }
        } on Object {
          lastError = 'Could not confirm delivery or save the receipt. Retry the same pending result.';
          _message(entry.report.id, 'Saved on this device. $lastError');
          break;
        }
      }
    } finally {
      sending = false;
      _notify();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
