import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:path_provider/path_provider.dart';

import '../levels/level_json.dart';
import '../playtests/api.dart';
import '../playtests/completion_record.dart';
import '../playtests/protocol.dart';
import 'protocol.dart';

class PendingPublicResult {
  const PendingPublicResult(this.grant, this.report);
  final PublicGrant grant;
  final PublicReport report;
  Map<String, Object?> toJson() => {
    'grant': grant.toJson(),
    'report': report.toJson(),
  };
  factory PendingPublicResult.parse(Object? value) {
    final row = playtestObject(value, ['grant', 'report']);
    return PendingPublicResult(
      PublicGrant.parse(row['grant']),
      PublicReport.parse(row['report']),
    );
  }
}

class PublicDelivery {
  const PublicDelivery({
    required this.report,
    required this.outcome,
    required this.message,
    this.receipt,
  });
  final PublicReport report;
  final DeliveryOutcome outcome;
  final String message;
  final ResultReceipt? receipt;
  Map<String, Object?> toJson() => {
    'report': report.toJson(),
    'outcome': outcome.name,
    'message': message,
    'receipt': receipt == null
        ? null
        : {
            'id': receipt!.id,
            'receivedAt': receipt!.receivedAt.toUtc().toIso8601String(),
          },
  };
  factory PublicDelivery.parse(Object? value) {
    final row = playtestObject(value, [
      'report',
      'outcome',
      'message',
      'receipt',
    ]);
    final outcome = DeliveryOutcome.values
        .where((item) => item.name == row['outcome'])
        .firstOrNull;
    if (outcome == null ||
        (outcome == DeliveryOutcome.accepted) != (row['receipt'] != null)) {
      publicInvalid('Invalid public delivery record.');
    }
    ResultReceipt? receipt;
    if (row['receipt'] != null) {
      final raw = playtestObject(row['receipt'], ['id', 'receivedAt']);
      receipt = ResultReceipt(
        playtestId(raw['id']),
        playtestDate(raw['receivedAt']),
      );
    }
    return PublicDelivery(
      report: PublicReport.parse(row['report']),
      outcome: outcome,
      message: publicText(row['message'], 256, 1),
      receipt: receipt,
    );
  }
}

class PublicQueueState {
  PublicQueueState(
    this.generation,
    Iterable<PendingPublicResult> pending, {
    Iterable<PublicDelivery> history = const [],
  }) : pending = List.unmodifiable(pending),
       history = List.unmodifiable(history);
  final int generation;
  final List<PendingPublicResult> pending;
  final List<PublicDelivery> history;
  static const maxEntries = 32, maxBytes = 1048576;
  String encode() {
    playtestInteger(generation, 0, 9007199254740990);
    for (final entry in pending) {
      PendingPublicResult.parse(entry.toJson());
    }
    for (final entry in history) {
      PublicDelivery.parse(entry.toJson());
    }
    if (pending.length > maxEntries ||
        history.length > maxEntries ||
        {
              ...pending.map((entry) => entry.report.id),
              ...history.map((entry) => entry.report.id),
            }.length !=
            pending.length + history.length) {
      publicInvalid(
        'The public result queue is full or repeats a completion. Send pending results first.',
      );
    }
    final body = {
      'schemaVersion': 1,
      'generation': generation,
      'pending': pending.map((entry) => entry.toJson()).toList(),
      'history': history.map((entry) => entry.toJson()).toList(),
    };
    final text = jsonEncode({
      ...body,
      'checksum': sha256
          .convert(utf8.encode(canonicalLevelJson(body)))
          .toString(),
    });
    if (utf8.encode(text).length > maxBytes) {
      publicInvalid('The public result queue is too large.');
    }
    return text;
  }

  factory PublicQueueState.decode(String text) {
    if (utf8.encode(text).length > maxBytes) {
      publicInvalid('The public result queue is too large.');
    }
    final row = playtestObject(jsonDecode(text), [
      'schemaVersion',
      'generation',
      'pending',
      'history',
      'checksum',
    ]);
    final checksum = playtestHash(row.remove('checksum'));
    if (row['schemaVersion'] != 1 ||
        row['pending'] is! List ||
        row['history'] is! List ||
        sha256.convert(utf8.encode(canonicalLevelJson(row))).toString() !=
            checksum) {
      publicInvalid('Public result checksum or format is invalid.');
    }
    final state = PublicQueueState(
      playtestInteger(row['generation'], 0, 9007199254740990),
      (row['pending']! as List).map(PendingPublicResult.parse),
      history: (row['history']! as List).map(PublicDelivery.parse),
    );
    state.encode();
    return state;
  }
}

abstract interface class PublicResultStorage {
  Future<PublicQueueState> read();
  Future<PublicQueueState> save(
    int generation,
    List<PendingPublicResult> pending,
    List<PublicDelivery> history,
  );
}

/// Same two-copy, checksummed, flushed-rename convention as workshop results,
/// in a separate directory and format with no temporary-playtest identity.
class FilePublicResultStorage implements PublicResultStorage {
  FilePublicResultStorage(this.directory);
  final Directory directory;
  static final Map<String, Future<void>> _locks = {};
  static Future<FilePublicResultStorage> inAppSupport() async {
    final support = await getApplicationSupportDirectory();
    return FilePublicResultStorage(
      Directory('${support.path}/swaybound/public-results-v1'),
    );
  }

  File _slot(int index) => File('${directory.path}/queue.$index.json');
  Future<T> _locked<T>(Future<T> Function() work) async {
    await directory.create(recursive: true);
    final path = await directory.resolveSymbolicLinks();
    final before = _locks[path] ?? Future<void>.value(),
        done = Completer<void>();
    _locks[path] = done.future;
    await before;
    try {
      final lock = await File('$path/queue.lock').open(mode: FileMode.append);
      try {
        await lock.lock(FileLock.blockingExclusive);
        return await work();
      } finally {
        await lock.close();
      }
    } finally {
      done.complete();
      if (identical(_locks[path], done.future)) _locks.remove(path);
    }
  }

  Future<PublicQueueState> _read() async {
    final valid = <PublicQueueState>[];
    var found = false;
    for (var index = 0; index < 2; index++) {
      final file = _slot(index);
      if (!await file.exists()) continue;
      found = true;
      String? text;
      RandomAccessFile? handle;
      try {
        handle = await file.open();
        text = utf8.decode(await handle.read(PublicQueueState.maxBytes + 1));
      } on FormatException {
        continue;
      } on FileSystemException {
        continue;
      } finally {
        await handle?.close();
      }
      try {
        final raw = jsonDecode(text);
        if (raw is Map &&
            raw['schemaVersion'] is num &&
            (raw['schemaVersion'] as num) > 1) {
          throw StateError('A newer public result file must be preserved.');
        }
        valid.add(PublicQueueState.decode(text));
      } on FormatException {
        /* Recover from the other independent copy. */
      } on PlaytestFormatException {
        /* Recover from the other independent copy. */
      }
    }
    if (valid.isEmpty && found) {
      publicInvalid(
        'Both public result copies are unreadable. They have been preserved for recovery.',
      );
    }
    valid.sort((a, b) => b.generation.compareTo(a.generation));
    return valid.isEmpty ? PublicQueueState(0, []) : valid.first;
  }

  @override
  Future<PublicQueueState> read() => _locked(_read);
  @override
  Future<PublicQueueState> save(
    int generation,
    List<PendingPublicResult> pending,
    List<PublicDelivery> history,
  ) => _locked(() async {
    final before = await _read();
    if (before.generation != generation) {
      publicInvalid(
        'Another public result writer changed the queue. Reopen the app before retrying.',
      );
    }
    final next = PublicQueueState(generation + 1, pending, history: history);
    final slot = _slot(next.generation % 2),
        temporary = File('${_slot(next.generation % 2).path}.tmp');
    await temporary.writeAsString(next.encode(), flush: true);
    await temporary.rename(slot.path);
    return next;
  });
}
