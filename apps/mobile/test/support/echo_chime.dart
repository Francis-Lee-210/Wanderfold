import 'dart:async';

import 'package:journalocracy_mobile/gameplay/round_door/echo_chime.dart';

class EchoChimeProbe implements EchoChime {
  final volumes = <double>[];
  int rings = 0, stops = 0;
  Completer<void>? ringGate;
  @override
  Future<void> prepare(double volume) async => volumes.add(volume);
  @override
  Future<void> ring() async {
    rings++;
    await ringGate?.future;
  }

  @override
  Future<void> stop() async => stops++;
  @override
  Future<void> dispose() async {}
}
