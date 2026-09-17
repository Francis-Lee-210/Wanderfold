import 'package:flutter/foundation.dart';

import '../playtests/api.dart';
import '../playtests/protocol.dart';
import 'api.dart';
import 'protocol.dart';

String publicError(Object error) => switch (error) {
  PlaytestFormatException() => error.message,
  PlaytestRequestException() => error.message,
  _ => 'Public play storage or connection is unavailable. Existing local results have been preserved. Retry when ready.',
};

class PublicBrowseController extends ChangeNotifier {
  PublicBrowseController(this.api);
  final PublicPlayApi api;
  PublicFilter filter = const PublicFilter();
  List<PublicPublication> items = const [];
  String? cursor, error;
  bool busy = false, loaded = false, _closed = false, _foreground = true;
  int _generation = 0;
  Future<void> load({PublicFilter? filter, bool more = false}) async {
    if (_closed || !_foreground || (more && (busy || cursor == null))) return;
    if (filter != null) this.filter = filter;
    final generation = ++_generation;
    final after = more ? cursor : null;
    if (!more) {
      items = const [];
      cursor = null;
      loaded = false;
    }
    busy = true;
    error = null;
    notifyListeners();
    try {
      final page = await api.browse(this.filter, cursor: after);
      if (_closed || generation != _generation) return;
      items = List.unmodifiable(
        more
            ? [
                ...items,
                ...page.items.where(
                  (item) => !items.any((old) => old.id == item.id),
                ),
              ]
            : page.items,
      );
      cursor = page.cursor;
      loaded = true;
    } on Object catch (failure) {
      if (!_closed && generation == _generation) error = publicError(failure);
    } finally {
      if (!_closed && generation == _generation) {
        busy = false;
        notifyListeners();
      }
    }
  }

  void setForeground(bool value) {
    _foreground = value;
    if (!value) {
      ++_generation;
      busy = false;
    }
    if (!_closed) notifyListeners();
  }

  @override
  void dispose() {
    _closed = true;
    ++_generation;
    super.dispose();
  }
}
