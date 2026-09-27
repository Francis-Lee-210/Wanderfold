import 'dart:async';

import 'package:flutter/foundation.dart';

import 'api.dart';
import 'protocol.dart';
import 'result_storage.dart';
import 'completion_record.dart';

/// Stores before sending, correlates exact acknowledgements and removes tokens
/// only after a durable update. HTTP uncertainty reuses the same completion ID.
class ResultQueue extends ChangeNotifier {
  ResultQueue._(this.storage, this.api, this._state, this.clock);
  final ResultStorage storage;
  final PlaytestApi api;
  final DateTime Function() clock;
  ResultQueueState _state;
  Future<void> _writes = Future.value();
  final Map<String, String> _messages = {};
  bool _sending = false;
  bool _disposed = false, _foreground = true;
  String? lastError;
  int get pendingCount => _state.pending.length;
  bool get sending => _sending;
  List<CompletionRecord> get history => _state.history;
  String message(String id) =>
      _messages[id] ??
      _state.history
          .where((entry) => entry.report.id == id)
          .firstOrNull
          ?.message ??
      (_state.pending.any((entry) => entry.report.id == id)
          ? 'Saved on this device. Waiting to send.'
          : '');
  static Future<ResultQueue> open(
    ResultStorage storage,
    PlaytestApi api, {
    DateTime Function()? clock,
  }) async =>
      ResultQueue._(storage, api, await storage.read(), clock ?? DateTime.now);
  void _notify() {
    if (!_disposed) notifyListeners();
  }

  void _message(String id, String value) {
    _messages[id] = value;
    while (_messages.length > 40) {
      _messages.remove(_messages.keys.first);
    }
    _notify();
  }

  Future<void> _edit(Future<void> Function() work) {
    final operation = _writes.then((_) => work());
    _writes = operation.catchError((Object _) {});
    return operation;
  }

  Future<void> enqueue(PendingCompletion entry) => _edit(() async {
    entry = PendingCompletion.parse(entry.toJson());
    final completed = _state.history
        .where((row) => row.report.id == entry.report.id)
        .firstOrNull;
    if (completed != null) {
      if (completed.report.canonical != entry.report.canonical ||
          completed.sessionId != entry.sessionId) {
        throw const PlaytestFormatException(
          'A completion identifier was reused for a different result.',
        );
      }
      return;
    }
    final existing = _state.pending
        .where((row) => row.report.id == entry.report.id)
        .firstOrNull;
    if (existing != null) {
      if (existing.report.canonical != entry.report.canonical ||
          existing.sessionId != entry.sessionId ||
          existing.token != entry.token ||
          existing.expiresAt != entry.expiresAt) {
        throw const PlaytestFormatException(
          'A completion identifier was reused for a different result.',
        );
      }
      return;
    }
    _state = await storage.save(_state.generation, [..._state.pending, entry]);
    _message(entry.report.id, 'Saved on this device. Waiting to send.');
  });
  Future<void> _finish(
    PendingCompletion entry,
    DeliveryOutcome outcome,
    String message, {
    ResultReceipt? receipt,
  }) => _edit(() async {
    final record = CompletionRecord(
      sessionId: entry.sessionId,
      report: entry.report,
      outcome: outcome,
      message: message,
      receipt: receipt,
    );
    _state = await storage.save(
      _state.generation,
      _state.pending.where((row) => row.report.id != entry.report.id).toList(),
      history: [
        record,
        ..._state.history,
      ].take(ResultQueueState.maxEntries).toList(),
    );
  });
  // Pausing blocks new requests; an in-flight request may still save its receipt.
  void setForeground(bool value) {
    _foreground = value;
  }

  Future<void> sendPending() async {
    if (_sending || _disposed || !_foreground) return;
    _sending = true;
    lastError = null;
    _notify();
    try {
      await _writes;
      for (final entry in List<PendingCompletion>.of(_state.pending)) {
        if (_disposed || !_foreground) break;
        final id = entry.report.id;
        try {
          if (!entry.expiresAt.isAfter(clock())) {
            await _finish(
              entry,
              DeliveryOutcome.expired,
              'Playtest expired. This result can no longer be submitted.',
            );
            _message(
              id,
              'Playtest expired. This result can no longer be submitted.',
            );
            continue;
          }
          _message(id, 'Sending completion…');
          final receipt = await api.report(
            entry.sessionId,
            entry.token,
            entry.report,
          );
          await _finish(
            entry,
            DeliveryOutcome.accepted,
            'Received by the local workshop.',
            receipt: receipt,
          );
          _message(id, 'Received by the local workshop.');
        } on PlaytestRequestException catch (error) {
          if ([400, 401, 404, 409, 422].contains(error.status)) {
            try {
              await _finish(entry, DeliveryOutcome.rejected, error.message);
            } on Object {
              lastError =
                  'Could not save the server rejection. Retry pending results.';
              _message(id, 'Saved on this device. $lastError');
              break;
            }
            _message(id, error.message);
            continue;
          }
          lastError = error.message;
          _message(id, 'Saved on this device. $lastError');
          break;
        } on Object {
          // Includes failed disk removal after a valid acknowledgement. Retain
          // the original payload so the next send is an idempotent retry.
          lastError = 'Could not finish sending or saving the acknowledgement. Retry pending results.';
          _message(id, 'Saved on this device. $lastError');
          break;
        }
      }
    } finally {
      _sending = false;
      _notify();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
