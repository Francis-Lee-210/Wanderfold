import 'dart:convert';
import 'dart:io';

import 'package:path_provider/path_provider.dart';

import 'campaign_progress.dart';

typedef ProgressLoad = ({CampaignProgress progress, bool recovered});

abstract interface class CampaignStorage {
  Future<ProgressLoad> read();
  Future<void> write(CampaignProgress progress);
  Future<void> preserveBeforeReset();
}

/// One app-owned controller serializes writes. Alternating checksummed slots
/// preserve the preceding generation if a process stops during a write.
class FileCampaignStorage implements CampaignStorage {
  FileCampaignStorage(this.directory);
  final Directory directory;
  static Future<FileCampaignStorage> inAppSupport() async {
    final support = await getApplicationSupportDirectory();
    return FileCampaignStorage(
      Directory('${support.path}/swaybound/campaign-v1'),
    );
  }

  File _slot(int index) => File('${directory.path}/progress-$index.json');
  @override
  Future<ProgressLoad> read() async {
    final valid = <CampaignProgress>[];
    var exists = 0;
    for (var index = 0; index < 2; index++) {
      final file = _slot(index);
      if (!await file.exists()) continue;
      exists++;
      if (await file.length() > CampaignProgress.maxBytes) continue;
      late String text;
      Object? raw;
      try {
        text = utf8.decode(await file.readAsBytes());
        raw = jsonDecode(text);
      } on FormatException {
        continue;
      }
      // A future file may hold newer data: never overwrite it using an older slot.
      if (raw is Map &&
          raw['schemaVersion'] is int &&
          (raw['schemaVersion'] as int) > 1) {
        throw const FormatException('A newer campaign save must be preserved.');
      }
      try {
        valid.add(CampaignProgress.decode(text));
      } on FormatException {
        continue;
      }
    }
    if (exists == 0) return (progress: CampaignProgress(), recovered: false);
    if (valid.isEmpty) {
      throw const FormatException('Campaign progress could not be recovered.');
    }
    valid.sort((a, b) => b.generation.compareTo(a.generation));
    return (progress: valid.first, recovered: valid.length != exists);
  }

  @override
  Future<void> write(CampaignProgress progress) async {
    final encoded = progress.encode();
    await directory.create(recursive: true);
    final file = _slot(progress.generation % 2);
    final temporary = File('${file.path}.tmp');
    await temporary.writeAsString(encoded, flush: true);
    await temporary.rename(file.path);
  }

  @override
  Future<void> preserveBeforeReset() async {
    if (await directory.exists()) {
      await directory.rename(
        '${directory.path}.preserved-${DateTime.now().microsecondsSinceEpoch}',
      );
    }
  }
}
