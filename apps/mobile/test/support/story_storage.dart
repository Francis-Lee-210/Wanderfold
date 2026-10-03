import 'dart:async';
import 'dart:io';

import 'package:journalocracy_mobile/story/story_catalogue.dart';
import 'package:journalocracy_mobile/story/story_progress.dart';
import 'package:journalocracy_mobile/story/story_storage.dart';

class MemoryStoryStorage implements StoryStorage {
  MemoryStoryStorage();
  MemoryStoryStorage.handled()
    : value = StoryProgress(
        records: {
          for (final id in storyIds)
            id: const StoryRecord(outcome: StoryOutcome.legacyHandled),
        },
      );
  StoryProgress? value;
  bool failRead = false, failWrite = false;
  int active = 0, peak = 0;
  Completer<void>? gate;
  @override
  Future<StoryLoad> read() async {
    if (failRead) throw const FormatException('unreadable');
    return (
      progress: value ?? StoryProgress(),
      recovered: false,
      exists: value != null,
    );
  }

  @override
  Future<void> write(StoryProgress progress) async {
    active++;
    if (active > peak) peak = active;
    try {
      await gate?.future;
      if (failWrite) throw const FileSystemException('full');
      value = progress;
    } finally {
      active--;
    }
  }

  @override
  Future<void> preserveBeforeReset() async {
    value = null;
    failRead = false;
  }
}
