import 'dart:async';

import 'package:flutter/foundation.dart';

import 'player_preferences.dart';
import 'preferences_storage.dart';

/// Preferences apply immediately. A serialized writer coalesces pending edits;
/// failures leave them active in memory and expose an explicit retry.
class PreferencesController extends ChangeNotifier {
  PreferencesController({Future<PreferencesStorage> Function()? storage})
    : _storage = storage ?? FilePreferencesStorage.inAppSupport;
  final Future<PreferencesStorage> Function() _storage;
  PreferencesStorage? _store;
  PlayerPreferences _value = const PlayerPreferences();
  PlayerPreferences get value => _value;
  bool loading = true, saving = false, readFailed = false;
  String? error;
  String? controlsError;
  int _revision = 0, _saved = 0;
  bool _closed = false, _loading = false;
  Future<void>? _writer;
  bool get dirty => _revision != _saved;
  bool get hasWritten => _saved > 0;

  void _notify() {
    if (!_closed) notifyListeners();
  }

  Future<void> load() async {
    if (_loading || _closed || saving) return;
    _loading = true;
    loading = true;
    _notify();
    try {
      _store ??= await _storage();
      final loaded = await _store!.read();
      if (_closed) return;
      _value = loaded;
      _revision = _saved = 0;
      readFailed = false;
      error = null;
    } catch (_) {
      if (!_closed) {
        readFailed = true;
        error = 'Saved settings could not be read. Changes apply for this session. Retry loading or restore defaults.';
      }
    } finally {
      _loading = false;
      loading = false;
      _notify();
    }
  }

  void update(PlayerPreferences next) {
    if (_closed || loading) return;
    final encoded = next.encode();
    if (encoded == value.encode()) return;
    _value = next;
    _revision++;
    _notify();
    if (!readFailed) unawaited(retrySave());
  }

  /// Commit only the editor's control fields, preserving settings changed by
  /// other owners. The caller keeps its draft until the serialized write passes.
  Future<bool> saveControls(PlayerPreferences draft) async {
    if (loading || readFailed || _closed) return false;
    await retrySave();
    if (_closed || dirty || readFailed) return false;
    PlayerPreferences merge(PlayerPreferences base) => base.copyWith(
      joystickDiameter: draft.joystickDiameter,
      actionDiameter: draft.actionDiameter,
      joystickOpacity: draft.joystickOpacity,
      actionOpacity: draft.actionOpacity,
      actionX: draft.actionX,
      actionY: draft.actionY,
      mirrorControls: draft.mirrorControls,
      tapToHold: draft.tapToHold,
    );
    final snapshot = merge(value);
    snapshot.encode();
    final revision = _revision;
    var success = false;
    controlsError = null;
    _writer = Future<void>.microtask(() async {
      saving = true;
      error = null;
      _notify();
      try {
        await _store!.write(snapshot);
        if (_closed) return;
        final concurrentEdit = revision != _revision;
        _value = merge(value);
        _revision++;
        _saved = concurrentEdit ? revision : _revision;
        success = true;
        if (dirty) await _flush();
      } catch (_) {
        controlsError =
            'Controls could not be saved. Your preview is kept; retry Save.';
      } finally {
        saving = false;
        _notify();
      }
    }).whenComplete(() => _writer = null);
    await _writer;
    return success && !dirty && error == null && controlsError == null;
  }

  Future<void> retrySave() {
    if (_writer != null) return _writer!;
    if (_closed || loading || readFailed || !dirty) return Future.value();
    return _writer ??= Future<void>.microtask(_flush).whenComplete(() {
      _writer = null;
      if (!_closed && dirty && error == null) unawaited(retrySave());
    });
  }

  Future<void> _flush() async {
    saving = true;
    error = null;
    _notify();
    try {
      while (!_closed && dirty) {
        final revision = _revision;
        final snapshot = value;
        await _store!.write(snapshot);
        _saved = revision;
      }
    } catch (_) {
      error = 'Settings are active for this session but could not be saved. Retry saving before closing the app.';
    } finally {
      saving = false;
      _notify();
    }
  }

  Future<void> restoreDefaults() async {
    if (_closed || loading || saving) return;
    loading = true;
    _notify();
    try {
      _store ??= await _storage();
      if (readFailed) await _store!.preserveUnreadable();
      if (_closed) return;
      readFailed = false;
      _value = const PlayerPreferences();
      _revision++;
      error = null;
    } catch (_) {
      error =
          'Settings could not be reset. Existing files have been preserved.';
    } finally {
      loading = false;
      _notify();
    }
    if (!readFailed) await retrySave();
  }

  @override
  void dispose() {
    _closed = true;
    super.dispose();
  }
}
