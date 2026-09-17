import 'package:flutter/foundation.dart';

import 'protocol.dart';

/// A bounded, memory-only inbox. Links select credentials, never destinations.
/// The active page retains its credential until it and its child routes close.
class PlaytestLinkInbox extends ChangeNotifier {
  String? _pending, _active;
  bool _invalid = false;
  bool get hasInvalidLink => _invalid;

  void receive(String text) {
    String? token;
    try {
      token = parsePlaytestCredential(text)['token'];
    } on PlaytestFormatException {
      // Only the generic notice is retained; never retain rejected input.
    } on FormatException {
      // Malformed URI escaping is also untrusted input.
    }
    if (token == null) {
      _invalid = true;
    } else {
      _invalid = false;
      final credential = 'swaybound://play/session?token=$token';
      if (credential != _active && credential != _pending) {
        _pending = credential;
      }
    }
    notifyListeners();
  }

  String? openNext() {
    if (_active != null || _pending == null) return null;
    _active = _pending;
    _pending = null;
    return _active;
  }

  void closeActive() => _active = null;

  void dismissInvalidLink() {
    _invalid = false;
    notifyListeners();
  }
}
