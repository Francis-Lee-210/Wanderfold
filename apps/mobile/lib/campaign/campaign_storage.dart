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
/// preserve the preceding successful write even when generations are skipped.
class FileCampaignStorage implements CampaignStorage {
  FileCampaignStorage(this.directory);
  final Directory directory;
  int? _lastSuccessfulSlot;
  bool _slotsLoaded = false;
  static Future<FileCampaignStorage> inAppSupport() async {
    final support = await getApplicationSupportDirectory();
    return FileCampaignStorage(
      Directory('${support.path}/swaybound/campaign-v1'),
    );
  }

  File _slot(int index) => File('${directory.path}/progress-$index.json');
  @override
  Future<ProgressLoad> read() async {
    // A failed reload must not leave an old slot choice usable for writes.
    _slotsLoaded = false;
    final valid = <({int index, CampaignProgress progress})>[];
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
          (raw['schemaVersion'] as int) > CampaignProgress.schemaVersion) {
        throw const FormatException('A newer campaign save must be preserved.');
      }
      try {
        valid.add((index: index, progress: CampaignProgress.decode(text)));
      } on FormatException {
        continue;
      }
    }
    if (exists == 0) {
      _lastSuccessfulSlot = null;
      _slotsLoaded = true;
      return (progress: CampaignProgress(), recovered: false);
    }
    if (valid.isEmpty) {
      throw const FormatException('Campaign progress could not be recovered.');
    }
    valid.sort((a, b) {
      final generation = b.progress.generation.compareTo(a.progress.generation);
      return generation != 0 ? generation : a.index.compareTo(b.index);
    });
    _lastSuccessfulSlot = valid.first.index;
    _slotsLoaded = true;
    return (progress: valid.first.progress, recovered: valid.length != exists);
  }

  @override
  Future<void> write(CampaignProgress progress) async {
    final encoded = progress.encode();
    // Also protect callers that reopen storage and write before an explicit read.
    if (!_slotsLoaded) await read();
    await directory.create(recursive: true);
    final target = _lastSuccessfulSlot == null ? 0 : 1 - _lastSuccessfulSlot!;
    final file = _slot(target);
    final temporary = File('${file.path}.tmp');
    await temporary.writeAsString(encoded, flush: true);
    await temporary.rename(file.path);
    // Failed writes retry the same target, preserving the last valid snapshot.
    _lastSuccessfulSlot = target;
  }

  @override
  Future<void> preserveBeforeReset() async {
    if (await directory.exists()) {
      await directory.rename(
        '${directory.path}.preserved-${DateTime.now().microsecondsSinceEpoch}',
      );
    }
    _lastSuccessfulSlot = null;
    _slotsLoaded = true;
  }
}
