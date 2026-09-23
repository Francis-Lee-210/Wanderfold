import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:path_provider/path_provider.dart';

import '../levels/level_json.dart';
import 'protocol.dart';
import 'completion_record.dart';

class PendingCompletion {
  const PendingCompletion({
    required this.sessionId,
    required this.token,
    required this.expiresAt,
    required this.report,
  });
  final String sessionId, token;
  final DateTime expiresAt;
  final PlaytestReport report;
  Map<String, Object?> toJson() => {
    'sessionId': sessionId,
    'token': token,
    'expiresAt': expiresAt.toUtc().toIso8601String(),
    'report': report.json,
  };
  factory PendingCompletion.parse(Object? value) {
    final row = playtestObject(value, [
      'sessionId',
      'token',
      'expiresAt',
      'report',
    ]);
    return PendingCompletion(
      sessionId: playtestId(row['sessionId']),
      token: playtestToken(row['token']),
      expiresAt: playtestDate(row['expiresAt']),
      report: PlaytestReport.parse(row['report']),
    );
  }
}

class ResultQueueState {
  ResultQueueState(
    this.generation,
    Iterable<PendingCompletion> pending, {
    Iterable<CompletionRecord> history = const [],
  }) : pending = List.unmodifiable(pending),
       history = List.unmodifiable(history);
  final int generation;
  final List<PendingCompletion> pending;
  final List<CompletionRecord> history;
  static const maxEntries = 32;
  static const maxBytes = 524288;
  String encode() {
    playtestInteger(generation, 0, 9007199254740990);
    for (final entry in pending) {
      PendingCompletion.parse(entry.toJson());
    }
    for (final entry in history) {
      CompletionRecord.parse(entry.toJson());
    }
    if ({
          ...pending.map((entry) => entry.report.id),
          ...history.map((entry) => entry.report.id),
        }.length !=
        pending.length + history.length) {
      throw const PlaytestFormatException(
        'Repeated completion identifiers in result queue.',
      );
    }
    final body = {
      'schemaVersion': 1,
      'generation': generation,
      'pending': pending.map((entry) => entry.toJson()).toList(),
      'history': history.map((entry) => entry.toJson()).toList(),
    };
    final payload = canonicalLevelJson(body);
    final value = jsonEncode({
      ...body,
      'checksum': sha256.convert(utf8.encode(payload)).toString(),
    });
    if (pending.length > maxEntries ||
        history.length > maxEntries ||
        utf8.encode(value).length > maxBytes) {
      throw const PlaytestFormatException(
        'The local result queue is full. Send existing results first.',
      );
    }
    return value;
  }

  factory ResultQueueState.decode(String value) {
    if (utf8.encode(value).length > maxBytes) {
      throw const PlaytestFormatException('Result queue is too large.');
    }
    final row = playtestObject(jsonDecode(value), [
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
        (row['history']! as List).length > maxEntries ||
        (row['pending']! as List).length > maxEntries ||
        sha256.convert(utf8.encode(canonicalLevelJson(row))).toString() !=
            checksum) {
      throw const PlaytestFormatException(
        'Result queue checksum or format is invalid.',
      );
    }
    final entries = (row['pending']! as List)
        .map(PendingCompletion.parse)
        .toList();
    final history = (row['history']! as List)
        .map(CompletionRecord.parse)
        .toList();
    if ({
          ...entries.map((entry) => entry.report.id),
          ...history.map((entry) => entry.report.id),
        }.length !=
        entries.length + history.length) {
      throw const PlaytestFormatException(
        'Repeated completion identifiers in result queue.',
      );
    }
    return ResultQueueState(
      playtestInteger(row['generation'], 0, 9007199254740990),
      entries,
      history: history,
    );
  }
}

abstract interface class ResultStorage {
  Future<ResultQueueState> read();
  Future<ResultQueueState> save(
    int expectedGeneration,
    List<PendingCompletion> entries, {
    List<CompletionRecord>? history,
  });
}

/// Two independent checksummed copies. A flushed temporary file is renamed over
/// the older slot under a file lock; a torn write cannot erase the other copy.
class FileResultStorage implements ResultStorage {
  FileResultStorage(this.directory);
  final Directory directory;
  // POSIX advisory locks alone do not serialize writers in the same process.
  // The app owns one queue on the main isolate; aliases share this path lock.
  static final Map<String, Future<void>> _processLocks = {};
  static Future<FileResultStorage> inAppSupport() async {
    final support = await getApplicationSupportDirectory();
    return FileResultStorage(Directory('${support.path}/swaybound-results-v1'));
  }

  File _slot(int index) => File('${directory.path}/queue.$index.json');
  Future<T> _locked<T>(Future<T> Function() work) async {
    await directory.create(recursive: true);
    final path = await directory.resolveSymbolicLinks();
    final previous = _processLocks[path] ?? Future<void>.value();
    final done = Completer<void>();
    _processLocks[path] = done.future;
    await previous;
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
      if (identical(_processLocks[path], done.future)) {
        _processLocks.remove(path);
      }
    }
  }

  Future<ResultQueueState> _read() async {
    final valid = <ResultQueueState>[];
    var found = false;
    for (var index = 0; index < 2; index++) {
      final file = _slot(index);
      if (!await file.exists()) continue;
      found = true;
      RandomAccessFile? handle;
      try {
        handle = await file.open();
        valid.add(
          ResultQueueState.decode(
            utf8.decode(await handle.read(ResultQueueState.maxBytes + 1)),
          ),
        );
      } on FormatException {
        /* Try the other independent copy. */
      } on PlaytestFormatException {
        /* Try the other independent copy. */
      } on FileSystemException {
        /* Try the other independent copy without replacing this file. */
      } finally {
        await handle?.close();
      }
    }
    if (valid.isEmpty && found) {
      throw const PlaytestFormatException(
        'Both local result copies are unreadable. They have been preserved for recovery.',
      );
    }
    valid.sort((left, right) => right.generation.compareTo(left.generation));
    return valid.isEmpty ? ResultQueueState(0, []) : valid.first;
  }

  @override
  Future<ResultQueueState> read() => _locked(_read);
  @override
  Future<ResultQueueState> save(
    int expectedGeneration,
    List<PendingCompletion> entries, {
    List<CompletionRecord>? history,
  }) => _locked(() async {
    final before = await _read();
    if (before.generation != expectedGeneration) {
      throw const PlaytestFormatException(
        'Another result writer changed the queue. Reopen the app before retrying.',
      );
    }
    final next = ResultQueueState(
      expectedGeneration + 1,
      entries,
      history: history ?? before.history,
    );
    final slot = _slot(next.generation % 2);
    final temporary = File('${slot.path}.tmp');
    await temporary.writeAsString(next.encode(), flush: true);
    await temporary.rename(slot.path);
    return next;
  });
}
