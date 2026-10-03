import 'dart:convert';
import 'dart:io';

import 'package:path_provider/path_provider.dart';

import 'story_progress.dart';

typedef StoryLoad = ({StoryProgress progress, bool recovered, bool exists});

abstract interface class StoryStorage {
  Future<StoryLoad> read();
  Future<void> write(StoryProgress progress);
  Future<void> preserveBeforeReset();
}

class FileStoryStorage implements StoryStorage {
  FileStoryStorage(this.directory);
  final Directory directory;
  int? _slot;
  bool _loaded = false;
  static Future<FileStoryStorage> inAppSupport() async {
    final support = await getApplicationSupportDirectory();
    return FileStoryStorage(Directory('${support.path}/swaybound/story-v1'));
  }

  File file(int slot) => File('${directory.path}/story-$slot.json');
  @override
  Future<StoryLoad> read() async {
    _loaded = false;
    final valid = <({int slot, StoryProgress progress})>[];
    var exists = 0;
    for (var slot = 0; slot < 2; slot++) {
      final f = file(slot);
      if (!await f.exists()) continue;
      exists++;
      if (await f.length() > StoryProgress.maxBytes) continue;
      Object? raw;
      String text;
      try {
        text = utf8.decode(await f.readAsBytes());
        raw = jsonDecode(text);
      } on FormatException {
        continue;
      }
      if (raw is Map &&
          raw['schemaVersion'] is int &&
          (raw['schemaVersion'] as int) > StoryProgress.schemaVersion) {
        throw const FormatException('Preserve newer story save.');
      }
      try {
        valid.add((slot: slot, progress: StoryProgress.decode(text)));
      } on FormatException {
        continue;
      }
    }
    if (exists == 0) {
      _loaded = true;
      _slot = null;
      return (progress: StoryProgress(), recovered: false, exists: false);
    }
    if (valid.isEmpty) {
      throw const FormatException('Story progress could not be recovered.');
    }
    valid.sort(
      (a, b) => b.progress.generation.compareTo(a.progress.generation),
    );
    _slot = valid.first.slot;
    _loaded = true;
    return (
      progress: valid.first.progress,
      recovered: valid.length != exists,
      exists: true,
    );
  }

  @override
  Future<void> write(StoryProgress progress) async {
    if (!_loaded) await read();
    await directory.create(recursive: true);
    final next = _slot == null ? 0 : 1 - _slot!;
    final temporary = File('${file(next).path}.tmp');
    await temporary.writeAsString(progress.encode(), flush: true);
    await temporary.rename(file(next).path);
    _slot = next;
  }

  @override
  Future<void> preserveBeforeReset() async {
    if (await directory.exists()) {
      await directory.rename(
        '${directory.path}.preserved-${DateTime.now().microsecondsSinceEpoch}',
      );
    }
    _loaded = true;
    _slot = null;
  }
}
