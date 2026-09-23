import 'api.dart';
import 'protocol.dart';

enum DeliveryOutcome { accepted, expired, rejected }

/// A bounded local history record keeps the completion after its grant is no
/// longer useful. It never contains a grant token or raw input/media samples.
class CompletionRecord {
  const CompletionRecord({
    required this.sessionId,
    required this.report,
    required this.outcome,
    required this.message,
    this.receipt,
  });
  final String sessionId;
  final PlaytestReport report;
  final DeliveryOutcome outcome;
  final String message;
  final ResultReceipt? receipt;
  Map<String, Object?> toJson() => {
    'sessionId': sessionId,
    'report': report.json,
    'outcome': outcome.name,
    'message': message,
    'receipt': receipt == null
        ? null
        : {
            'id': receipt!.id,
            'receivedAt': receipt!.receivedAt.toUtc().toIso8601String(),
          },
  };
  factory CompletionRecord.parse(Object? value) {
    final row = playtestObject(value, [
      'sessionId',
      'report',
      'outcome',
      'message',
      'receipt',
    ]);
    final outcome = DeliveryOutcome.values
        .where((item) => item.name == row['outcome'])
        .firstOrNull;
    final message = row['message'];
    if (outcome == null ||
        message is! String ||
        message.isEmpty ||
        message.length > 256 ||
        (outcome == DeliveryOutcome.accepted) != (row['receipt'] != null)) {
      throw const PlaytestFormatException('Invalid local completion record.');
    }
    ResultReceipt? receipt;
    if (row['receipt'] != null) {
      final raw = playtestObject(row['receipt'], ['id', 'receivedAt']);
      receipt = ResultReceipt(
        playtestId(raw['id']),
        playtestDate(raw['receivedAt']),
      );
    }
    return CompletionRecord(
      sessionId: playtestId(row['sessionId']),
      report: PlaytestReport.parse(row['report']),
      outcome: outcome,
      message: message,
      receipt: receipt,
    );
  }
}
