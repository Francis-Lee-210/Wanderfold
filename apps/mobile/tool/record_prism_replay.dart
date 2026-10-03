import 'dart:convert';
import 'dart:io';

import 'package:journalocracy_mobile/gameplay/input/run_replay.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

/// Records normal live inputs, without paused station transactions or snapshots.
/// Run from apps/mobile; --check verifies the existing clip without rewriting it.
void main(List<String> arguments) {
  if (arguments.any((argument) => argument != '--check')) {
    throw ArgumentError(
      'Usage: dart run tool/record_prism_replay.dart [--check]',
    );
  }
  final level = LevelDocumentV2.parse(
    jsonDecode(File('assets/levels/prism-crossing.v2.json').readAsStringSync()),
  );
  final sim = LevelSimulation.fromV2(level);
  final steps = <Map<String, Object>>[];
  var held = false;
  String? previousKey;

  void require(bool condition, String message) {
    if (!condition) {
      throw StateError('Folding Crossing tick ${sim.ticks}: $message');
    }
  }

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
    if (previousKey == key) {
      steps.last['ticks'] = (steps.last['ticks']! as int) + 1;
    } else {
      steps.add({
        'ticks': 1,
        'horizontal': horizontal,
        'jump': jump,
        'world': values,
      });
      previousKey = key;
    }
    final tick = sim.ticks + 1;
    sim.step(
      PlayerInputFrame(
        horizontal: horizontal.toDouble(),
        jumpHeld: jump,
        jumpPressed: jump && !held,
        jumpReleased: !jump && held,
      ),
      worldInput: WorldInputFrame({
        for (final entry in world.entries)
          entry.key: WorldSample(
            value: entry.value,
            tick: tick,
            sequence: tick,
            origin: WorldInputOrigin.equivalent,
          ),
      }),
    );
    held = jump;
    require(sim.deaths == 0, 'the route died');
  }

  void walkTo(double x) {
    for (
      var tick = 0;
      tick < 1200 && sim.player.x < x && sim.phase == LevelPhase.playing;
      tick++
    ) {
      step(horizontal: 1);
    }
    require(
      sim.phase == LevelPhase.completed || sim.player.x >= x,
      'could not walk to $x from ${sim.player.x}, ${sim.player.y}',
    );
  }

  void holdInput(String station, ChannelSource source, int value, int ticks) {
    for (var tick = 0; tick < ticks; tick++) {
      require(
        sim.nearbyStations.contains(station),
        'input requires static ground inside the $station activation area',
      );
      step(world: {source: value});
    }
  }

  walkTo(176);
  require(sim.isCheckpointVisited(0), 'shore lantern was not reached');
  holdInput('folding-bridge', ChannelSource.tiltX, 320, 90);
  require(
    !sim.mechanisms!.view('folding-bridge').locked,
    'partial tilt locked the bridge',
  );
  holdInput('folding-bridge', ChannelSource.tiltX, 650, 140);
  require(
    sim.mechanisms!.view('folding-bridge').active,
    'alignment did not lock bridge',
  );
  for (var tick = 0; tick < 120; tick++) {
    step();
  }
  walkTo(272);
  require(
    sim.player.grounded &&
        (sim.player.y + sim.tuning.playerHalfHeight - 320).abs() < .02,
    'crossing did not use the locked board',
  );
  walkTo(464);
  require(sim.isCheckpointVisited(1), 'far lantern was not reached');
  walkTo(515);
  require(sim.player.grounded, 'final jump needs ground support');
  step(horizontal: 1, jump: true);
  for (
    var tick = 0;
    tick < 240 && !sim.player.grounded && sim.phase == LevelPhase.playing;
    tick++
  ) {
    step(horizontal: 1, jump: true);
  }
  step(horizontal: 1);
  walkTo(695);
  require(sim.phase == LevelPhase.completed, 'exit was not reached');

  final text =
      '${const JsonEncoder.withIndent('  ').convert({'schemaVersion': 1, 'contentHash': level.contentHash, 'rulesVersion': RunReplay.rulesVersion, 'tickHz': RunReplay.tickHz, 'steps': steps})}\n';
  final replay = RunReplay.parse(text, level: level);
  final verification = LevelSimulation.fromV2(level);
  for (var tick = 1; tick <= replay.totalTicks; tick++) {
    final input = replay.frame(tick);
    for (final source in [ChannelSource.tiltX]) {
      final sample = input.world.usable(source, tick);
      require(
        sample == null || sample.origin == WorldInputOrigin.replay,
        'playback did not retain replay provenance',
      );
    }
    verification.step(input.movement, worldInput: input.world);
  }
  require(
    verification.phase == LevelPhase.completed &&
        verification.deaths == 0 &&
        verification.ticks == sim.ticks &&
        verification.player.x == sim.player.x &&
        verification.player.y == sim.player.y &&
        verification.isCheckpointVisited(0) &&
        verification.isCheckpointVisited(1),
    'parsed replay diverged from the recorded run',
  );
  final file = File('assets/replays/prism-crossing-folding-cleanup.json');
  if (arguments.contains('--check')) {
    require(file.readAsStringSync() == text, 'replay fixture drift');
  } else {
    file.parent.createSync(recursive: true);
    file.writeAsStringSync(text);
  }
  stdout.writeln(
    'Folding Crossing: ${replay.totalTicks} ticks, ${steps.length} steps; '
    'recorded live input and parsed replay both reached the exit with 0 deaths; '
    '${level.contentHash}',
  );
}
