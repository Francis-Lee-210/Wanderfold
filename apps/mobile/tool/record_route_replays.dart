import 'dart:convert';
import 'dart:io';

import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

/// Recreates the documented campaign routes using movement intentions only.
/// Run from apps/mobile. --check verifies fixtures without rewriting them.
void main(List<String> arguments) {
  if (arguments.any((arg) => arg != '--check')) {
    throw ArgumentError(
      'Usage: dart run tool/record_route_replays.dart [--check]',
    );
  }
  for (final id in ['firstlight-quay', 'sway-channel']) {
    final level = LevelDocumentV2.parse(
      jsonDecode(File('assets/levels/$id.v2.json').readAsStringSync()),
    );
    final route = _Route(level);
    if (id == 'firstlight-quay') {
      route.walkTo(228);
      route.jumpForward();
      route.walkTo(364);
      route.jumpForward();
      route.walkTo(600);
      route.jumpForward();
      route.walkTo(720);
      route.jumpForward();
      route.walkTo(935);
    } else {
      route.walkTo(432);
      // The traveller boards the ferry in the normal game loop. A deliberate
      // neutral grip releases the berth; unoccupied boats cannot be driven.
      for (var tick = 0; tick < 60; tick++) {
        route.step(world: {ChannelSource.tiltX: 0});
      }
      for (var tick = 0; tick < 240; tick++) {
        route.step(world: {ChannelSource.tiltX: 1000});
      }
      route.step(world: {ChannelSource.tiltX: 0});
      route.walkTo(935);
    }
    route.requireFinished();
    final text =
        '${const JsonEncoder.withIndent('  ').convert({'schemaVersion': 1, 'contentHash': level.contentHash, 'rulesVersion': RunReplay.rulesVersion, 'tickHz': RunReplay.tickHz, 'steps': route.steps})}\n';
    final replay = RunReplay.parse(text, level: level);
    final verification = LevelSimulation.fromV2(level);
    for (var tick = 1; tick <= replay.totalTicks; tick++) {
      final input = replay.frame(tick);
      verification.step(input.movement, worldInput: input.world);
    }
    if (verification.phase != LevelPhase.completed ||
        verification.deaths != 0 ||
        verification.ticks != route.sim.ticks ||
        verification.player.x != route.sim.player.x ||
        verification.player.y != route.sim.player.y) {
      throw StateError('$id: replay diverged from the recorded route');
    }
    final file = File('assets/replays/$id.json');
    if (arguments.contains('--check')) {
      if (file.readAsStringSync() != text) {
        throw StateError('$id: fixture drift');
      }
    } else {
      file.parent.createSync(recursive: true);
      file.writeAsStringSync(text);
    }
    stdout.writeln(
      '$id: ${replay.totalTicks} ticks, ${route.steps.length} steps, '
      'exit reached without deaths; ${level.contentHash}',
    );
  }
}

class _Route {
  _Route(LevelDocumentV2 level) : sim = LevelSimulation.fromV2(level);
  final LevelSimulation sim;
  final steps = <Map<String, Object>>[];
  bool _held = false;
  String? _lastKey;

  void step({
    int horizontal = 0,
    bool jump = false,
    Map<ChannelSource, int> world = const {},
  }) {
    if (sim.phase == LevelPhase.completed) return;
    final values = {
      for (final entry in world.entries) entry.key.name: entry.value,
    };
    final key = jsonEncode([horizontal, jump, values]);
    if (_lastKey == key) {
      steps.last['ticks'] = (steps.last['ticks']! as int) + 1;
    } else {
      steps.add({
        'ticks': 1,
        'horizontal': horizontal,
        'jump': jump,
        'world': values,
      });
      _lastKey = key;
    }
    final tick = sim.ticks + 1;
    sim.step(
      PlayerInputFrame(
        horizontal: horizontal.toDouble(),
        jumpHeld: jump,
        jumpPressed: jump && !_held,
        jumpReleased: !jump && _held,
      ),
      worldInput: WorldInputFrame({
        for (final entry in world.entries)
          entry.key: WorldSample(
            value: entry.value,
            tick: tick,
            sequence: tick,
            origin: WorldInputOrigin.replay,
          ),
      }),
    );
    _held = jump;
    if (sim.deaths != 0) throw StateError('Route died at tick ${sim.ticks}');
  }

  void walkTo(double x) {
    for (
      var tick = 0;
      tick < 3000 && sim.player.x < x && sim.phase != LevelPhase.completed;
      tick++
    ) {
      step(horizontal: 1);
    }
    if (sim.phase != LevelPhase.completed && sim.player.x < x) {
      throw StateError(
        'Could not walk to $x from ${sim.player.x}, ${sim.player.y}',
      );
    }
  }

  void jumpForward() {
    if (!sim.player.grounded) throw StateError('Jump needs grounded support');
    step(horizontal: 1, jump: true);
    for (
      var tick = 0;
      tick < 240 && !sim.player.grounded && sim.phase == LevelPhase.playing;
      tick++
    ) {
      step(horizontal: 1, jump: true);
    }
    step(horizontal: 1);
  }

  void requireFinished() {
    if (sim.phase != LevelPhase.completed || sim.deaths != 0) {
      throw StateError('Route has not reached the exit without deaths');
    }
  }
}
