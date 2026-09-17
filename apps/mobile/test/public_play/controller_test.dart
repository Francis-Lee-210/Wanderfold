import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/public_play/api.dart';
import 'package:journalocracy_mobile/public_play/controller.dart';

import 'support.dart';

class DelayedApi extends PublicPlayApi {
  DelayedApi() : super(FakeTransport());
  final waits = <Completer<PublicPage>>[];
  final filters = <PublicFilter>[];
  @override
  Future<PublicPage> browse(PublicFilter filter, {String? cursor}) {
    filters.add(filter);
    final wait = Completer<PublicPage>();
    waits.add(wait);
    return wait.future;
  }
}

void main() {
  test('late filter response cannot replace current results and background response is ignored', () async {
    final api = DelayedApi();
    final browse = PublicBrowseController(api);
    addTearDown(browse.dispose);
    final first = browse.load(filter: const PublicFilter(search: 'old'));
    final second = browse.load(filter: const PublicFilter(search: 'new'));
    api.waits[1].complete(PublicPage([entry().stage], null));
    await second;
    api.waits[0].complete(PublicPage([], null));
    await first;
    expect(browse.items, hasLength(1));
    expect(browse.filter.search, 'new');
    final next = browse.load();
    browse.setForeground(false);
    api.waits.last.complete(PublicPage([entry().stage], null));
    await next;
    expect(browse.items, isEmpty);
    expect(browse.busy, isFalse);
    browse.setForeground(true);
    final refresh = browse.load();
    api.waits.last.completeError(StateError('offline'));
    await refresh;
    expect(browse.error, isNotNull);
  });
}
