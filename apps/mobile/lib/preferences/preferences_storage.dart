import 'dart:convert';
import 'dart:io';

import 'package:path_provider/path_provider.dart';

import 'player_preferences.dart';

abstract interface class PreferencesStorage {
  Future<PlayerPreferences> read();
  Future<void> write(PlayerPreferences value);
  Future<void> preserveUnreadable();
}

/// One app controller owns writes. Flush then rename keeps the previous file
/// intact if a write fails. An unreadable file requires explicit reset first.
class FilePreferencesStorage implements PreferencesStorage {
  FilePreferencesStorage(this.file, {this.legacyFile, this.previousFile});
  final File file;
  final File? legacyFile;
  final File? previousFile;

  static Future<FilePreferencesStorage> inAppSupport() async {
    final directory = await getApplicationSupportDirectory();
    return FilePreferencesStorage(
      File('${directory.path}/swaybound/preferences.v3.json'),
      previousFile: File('${directory.path}/swaybound/preferences.v2.json'),
      legacyFile: File('${directory.path}/swaybound/preferences.v1.json'),
    );
  }

  @override
  Future<PlayerPreferences> read() async {
    final source = await _source();
    if (source == null || !await source.exists()) {
      return const PlayerPreferences();
    }
    if (await source.length() > PlayerPreferences.maxBytes) {
      throw const FormatException('Player preferences are too large.');
    }
    final value = PlayerPreferences.decode(await source.readAsString());
    if (source != file) {
      await write(value); // Preserve the original v1/v2 bytes.
    }
    return value;
  }

  @override
  Future<void> write(PlayerPreferences value) async {
    final bytes = utf8.encode(value.encode());
    await file.parent.create(recursive: true);
    final temporary = File('${file.path}.tmp');
    await temporary.writeAsBytes(bytes, flush: true);
    await temporary.rename(file.path);
  }

  @override
  Future<void> preserveUnreadable() async {
    final source = await _source();
    if (source != null && await source.exists()) {
      await source.rename(
        '${source.path}.preserved-${DateTime.now().microsecondsSinceEpoch}',
      );
    }
  }

  Future<File?> _source() async {
    if (await file.exists()) return file;
    if (previousFile != null && await previousFile!.exists()) {
      return previousFile;
    }
    return legacyFile;
  }
}
