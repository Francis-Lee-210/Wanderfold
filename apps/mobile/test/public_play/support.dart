import 'dart:convert';
import 'dart:io';

import 'package:journalocracy_mobile/playtests/api.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/protocol.dart';
import 'package:journalocracy_mobile/public_play/result_storage.dart';

Map<String, dynamic> fixture([int version = 2]) => jsonDecode(
  File('../../packages/contracts/fixtures/public-play/v$version.json')
      .readAsStringSync(),
) as Map<String, dynamic>;
final now = DateTime.parse(fixture()['clock'] as String);
PublicPlayEntry entry([int version = 2]) {
  final f = fixture(version);
  return PublicPlayEntry.parse(
    f['grant'],
    PublicStage.parse(f['stage']),
    now: now,
  );
}

PendingPublicResult pending() =>
    PendingPublicResult(entry().grant, PublicReport.parse(fixture()['report']));

class MemoryStorage implements PublicResultStorage {
  PublicQueueState state = PublicQueueState(0, []);
  bool fail = false;
  @override
  Future<PublicQueueState> read() async =>
      PublicQueueState.decode(state.encode());
  @override
  Future<PublicQueueState> save(
    int generation,
    List<PendingPublicResult> pending,
    List<PublicDelivery> history,
  ) async {
    if (fail) throw const FileSystemException('Injected storage failure');
    if (generation != state.generation) throw StateError('stale writer');
    return state = PublicQueueState.decode(
      PublicQueueState(generation + 1, pending, history: history).encode(),
    );
  }
}

class FakeTransport implements PublicTransport {
  JsonReply reply = const JsonReply(500, {});
  String? path, bearer;
  Object? body;
  @override
  Future<JsonReply> get(String path) async {
    this.path = path;
    return reply;
  }

  @override
  Future<JsonReply> post(String path, Object body, {String? bearer}) async {
    this.path = path;
    this.body = body;
    this.bearer = bearer;
    return reply;
  }
}

class RecordingApi extends PublicPlayApi {
  RecordingApi() : super(FakeTransport(), clock: () => now);
  final reports = <PublicReport>[];
  int? errorStatus;
  bool invalidReceipt = false;
  void Function()? afterReport;
  @override
  Future<ResultReceipt> report(PublicGrant grant, PublicReport report) async {
    reports.add(report);
    afterReport?.call();
    if (errorStatus != null) {
      throw PlaytestRequestException(
        errorStatus!,
        'TEST_ERROR',
        'Request failed.',
      );
    }
    if (invalidReceipt) publicInvalid('Mismatched receipt.');
    return ResultReceipt('bba466f3-26c8-44fb-a0ac-7b6c3c5929de', now);
  }
}
