import 'dart:io';
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/round_door_stage.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';

Future<RoundDoorStage> loadStage() =>
    RoundDoorStage.load((p) => File(p).readAsString());

int zoneIndex(RoundDoorStage stage, String zone) =>
    stage.sections.indexWhere((s) => s.zone == zone);

/// Synthetic sound event exercises the same input path as native clap detection.
void sound(RoundDoorRun r, {int? tick, int? sequence}) => r.step(
  PlayerInputFrame.idle,
  WorldInputFrame({
    ChannelSource.audioPulse: WorldSample(
      value: 1,
      tick: tick ?? r.ticks + 1,
      sequence: sequence ?? r.ticks + 1,
      origin: WorldInputOrigin.synthetic,
    ),
  }),
);

/// A normal-input traversal: no position edits, skips, altered physics or
/// mechanism state writes. Synthetic tilt/rotation substitute only hardware.
void drive(
  RoundDoorRun r, {
  int maxTicks = 60000,
  int extraWait = 0,
  bool Function(RoundDoorRun)? stopWhen,
  void Function(RoundDoorRun)? onStep,
}) {
  var held = 0, stationTicks = 0, wait = extraWait, previous = r.sectionIndex;
  final initialDeaths = r.deaths;
  final timings = <Map<String, Object>>[];
  for (
    var i = 0;
    i < maxTicks &&
        !r.completed &&
        r.deaths == initialDeaths &&
        !(stopWhen?.call(r) ?? false);
    i++
  ) {
    final w = r.world, p = r.player, feet = p.y + 14;
    final mill = r.section.course.watermill;
    final millSolving =
        mill != null &&
        p.grounded &&
        w.mechanisms!
            .view(mill)
            .activationBounds!
            .overlaps(p.hitbox(w.tuning)) &&
        w.mechanisms!.view(mill).bounds.top > 480.01;
    final closingStation =
        r.rescue != null && !r.rescue!.closed && r.rescue!.atFarControl(w);
    final solving =
        closingStation ||
        millSolving ||
        w.nearbyStations.any((id) => !w.mechanisms!.view(id).active);
    stationTicks = solving ? stationTicks + 1 : 0;
    final danger =
        w.flames?.views.any(
          (f) =>
              f.entity.id != r.rescue?.course.protectionVent &&
              feet > f.bounds.top &&
              f.bounds.left - p.x < 80 &&
              f.bounds.right > p.x + 10 &&
              (f.phase == FlamePhase.warning || f.phase == FlamePhase.active),
        ) ??
        false;
    final gap = w.geometry.collision
        .queryLanding(
          Aabb(
            left: p.x + 23,
            top: feet - 1,
            right: p.x + 27,
            bottom: feet + (r.section.zone == 'village' ? 68 : 4),
          ),
          feet - 1,
        )
        .isEmpty;
    final pauseForError =
        r.rescue != null &&
        w.mechanisms!.view(r.rescue!.course.coopBridge).active &&
        wait-- > 0;
    final tide = r.section.course.tide;
    final waitForTide =
        tide != null &&
        p.grounded &&
        p.x > tide.bounds.left - 100 &&
        p.x < tide.bounds.left - 20 &&
        r.encounters.tideCycle >= .12;
    // Look down from the orchard step before dropping into moving deliveries.
    final deliveryBelow =
        p.grounded &&
        r.encounters.deliveries.any(
          (d) =>
              feet < d.bounds.top &&
              feet > d.bounds.top - 35 &&
              d.bounds.left - p.x < 170 &&
              d.bounds.right > p.x,
        );
    final waiting =
        solving || danger || pauseForError || waitForTide || deliveryBelow;
    final fireShelf = r.rescue?.course.fireShelf;
    final takeShelf =
        fireShelf != null &&
        feet > 450 &&
        p.x >= fireShelf.left - 108 &&
        p.x < fireShelf.left - 80;
    final higher =
        takeShelf ||
        w.geometry.collision.overlaps(
          Aabb(
            left: p.x + 20,
            top: feet - 30,
            right: p.x + 26,
            bottom: feet - 4,
          ),
        );
    final jump =
        !r.cinematic &&
        p.grounded &&
        (gap ||
            higher ||
            r.encounters.deliveries.any(
              (d) =>
                  d.bounds.left - p.x < 45 &&
                  d.bounds.right > p.x &&
                  (d.bounds.bottom - feet).abs() < 20,
            )) &&
        !waiting &&
        (higher || p.velocityX >= 100);
    if (jump) held = r.section.course.thermals.isNotEmpty ? 1200 : 90;
    r.step(
      PlayerInputFrame(
        horizontal: waiting ? 0 : 1,
        jumpPressed: jump,
        jumpHeld: held > 0,
      ),
      WorldInputFrame({
        if (r.rescue?.nearbyEcho(w) != null)
          ChannelSource.audioPulse: WorldSample(
            value: 1,
            sequence: r.ticks + 1,
            tick: r.ticks + 1,
            origin: WorldInputOrigin.synthetic,
          ),
        ChannelSource.tiltY: WorldSample(
          value: stationTicks < 30 ? 0 : 650,
          tick: r.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
        ChannelSource.tiltX: WorldSample(
          value: stationTicks < (closingStation ? 50 : 30)
              ? 0
              : closingStation
              ? -650
              : 650,
          tick: r.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
        ChannelSource.relativeRotation: WorldSample(
          value: stationTicks < 30 ? 0 : -250,
          tick: r.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
    );
    held = math.max(0, held - 1);
    onStep?.call(r);
    if (r.sectionIndex != previous) {
      timings.add({'section': previous, 'stageSeconds': r.ticks / 120});
      previous = r.sectionIndex;
    }
  }
  expect(
    r.deaths,
    initialDeaths,
    reason:
        '${r.section.zone} x=${r.player.x} feet=${r.player.y + 14} beast=${r.pursuit.x} echoes=${r.rescue?.usedEchoes} reverse=${r.rescue?.neutralTicks}/${r.rescue?.reverseTicks} protect=${r.rescue?.fireStarted} friends=${r.rescue?.friends.map((f) => f.x).toList()} gates=${r.world.mechanisms?.views.where((v) => v.entity.kind == ComponentKind.gate).map((v) => [v.entity.id, v.active]).toList()}',
  );
  expect(
    stopWhen?.call(r) ?? r.completed,
    true,
    reason: '${r.section.zone} x=${r.player.x} ticks=${r.ticks}',
  );
  final path = Platform.environment['ROUND_DOOR_ROUTE_REPORT'];
  if (path != null) {
    File(path).writeAsStringSync(
      '${jsonEncode({'syntheticInput': true, 'positionOverrides': false, 'extraPursuitWaitTicks': extraWait, 'ticks': r.ticks, 'deaths': r.deaths, 'transitions': timings})}\n',
    );
  }
}

void main() {
  test(
    'complete authored journey through normal movement and bridges',
    () async {
      final r = RoundDoorRun(await loadStage())..setPaused(false);
      drive(r);
      expect(r.hasCloak, true);
      expect(r.hasBrush, true);
      expect(r.snapshot(), isNull);
    },
  );
  test(
    'pursuit tolerates arrival shifts and up to one second of hesitation',
    () async {
      final stage = await loadStage();
      for (final delay in [0, 30, 60, 90, 120]) {
        final r = RoundDoorRun(stage)
          ..inspectSection(RoundDoorStage.zones.indexOf('companions'))
          ..setPaused(false);
        drive(r, extraWait: delay);
      }
    },
  );
  test(
    'long hesitation after opening the cooperative bridge is caught',
    () async {
      final stage = await loadStage();
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'companions'))
        ..setPaused(false);
      drive(
        r,
        stopWhen: (r) =>
            r.world.mechanisms!.view('cooperative-crossing').active,
      );
      final x = r.pursuit.x;
      r.setPaused(true);
      for (var i = 0; i < 240; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.pursuit.x, x);
      r.setPaused(false);
      for (var i = 0; i < 1200 && r.deaths == 0; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.deaths, 1);
      expect(r.world.phase, LevelPhase.respawning);
      for (var i = 0; i < 45; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.pursuit.x, 144);
      expect(r.world.mechanisms!.view('cooperative-crossing').active, false);
    },
  );
}
