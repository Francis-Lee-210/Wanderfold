import 'package:flutter/foundation.dart';

import 'protocol.dart';

class PublicLinkInbox extends ChangeNotifier {
  PublicAddress? _pending, _active;
  bool invalid = false;
  bool receive(String text) {
    try {
      final address = PublicAddress.parse(text);
      invalid = false;
      if (address.appLink != _active?.appLink &&
          address.appLink != _pending?.appLink) {
        _pending = address;
      }
      notifyListeners();
      return true;
    } on Object {
      return false;
    }
  }

  void reject() {
    invalid = true;
    notifyListeners();
  }

  void dismiss() {
    invalid = false;
    notifyListeners();
  }

  PublicAddress? openNext() {
    if (_active != null) return null;
    _active = _pending;
    _pending = null;
    return _active;
  }

  void closeActive() {
    _active = null;
  }
}
