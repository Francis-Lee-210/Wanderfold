import 'dart:io';

import 'package:path_provider/path_provider.dart';

import 'prototype_world.dart';

/// A separate experimental file, never official campaign progress.
class PrototypeStore {
  Future<Directory> _directory() async => Directory(
    '${(await getApplicationSupportDirectory()).path}/swaybound/glowworm-p2',
  );
  Future<void> _tail = Future.value();
  Future<void> write(String text) {
    final next = _tail.then((_) => _write(text));
    _tail = next.catchError((Object _) {});
    return next;
  }

  Future<void> _write(String text) async {
    PrototypeWorld.restore(text); // Refuse unsafe or mismatched snapshots.
    final dir = await _directory();
    await dir.create(recursive: true);
    final temporary = File('${dir.path}/resume.tmp');
    await temporary.writeAsString(text, flush: true);
    await temporary.rename('${dir.path}/resume.json');
  }

  Future<PrototypeWorld?> read() async {
    await _tail;
    final file = File('${(await _directory()).path}/resume.json');
    if (!await file.exists()) return null;
    if (await file.length() > 8192) {
      throw const FormatException('Oversized prototype save');
    }
    return PrototypeWorld.restore(await file.readAsString());
  }
}
