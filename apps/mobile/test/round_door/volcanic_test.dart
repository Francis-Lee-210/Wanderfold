import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/round_door/cloak_glide.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_encounters.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_mechanics.dart';

import 'route_test.dart' show loadStage, zoneIndex, drive;

void main() {
  test('return flight clears every lower hazard and lands beside the portal across vent phases', () async {
    final stage = await loadStage();
    for (final delay in [0, 250, 720]) {
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'return'))
        ..setPaused(false);
      final thermal = r.section.course.thermals.single;
      final crossed = <int>{};
      final hazards = [
        ...r.world.geometry.hazards,
        ...r.world.flames!.views.map((v) => v.bounds),
      ];
      expect(r.world.flames!.views, hasLength(5));
      expect(r.world.geometry.hazards, hasLength(15));
      for (var i = 0; i < delay; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      var lifted = false, glided = false;
      drive(
        r,
        stopWhen: (r) => r.player.grounded && r.player.x > thermal.right,
        onStep: (r) {
          lifted |= r.glide.active && r.glide.inThermal;
          glided |= r.glide.active && !r.glide.inThermal;
          for (var i = 0; i < hazards.length; i++) {
            final b = hazards[i];
            if (r.player.x >= b.left && r.player.x <= b.right) {
              crossed.add(i);
              expect(r.player.y + 14, lessThan(b.top - 8));
              expect(r.glide.active, true);
            }
          }
        },
      );
      expect(lifted && glided, true);
      expect(crossed, hasLength(hazards.length));
      final goal = r.world.geometry.goal;
      expect(
        (goal.left + goal.right) / 2 - r.player.x,
        inInclusiveRange(40, 180),
      );
      expect(
        r.player.y + 14,
        closeTo(480, r.world.tuning.supportProbeDistance),
      );
      expect(r.glide.active, false);
      expect(r.deaths, 0);
    }
  });
  test('releasing the return glide falls into real spikes and retries at the launch bank', () async {
    final stage = await loadStage();
    final r = RoundDoorRun(stage)
      ..inspectSection(zoneIndex(stage, 'return'))
      ..setPaused(false);
    drive(r, stopWhen: (r) => r.player.x >= 1300);
    expect(r.glide.active, true);
    for (var i = 0; i < 600 && r.deaths == 0; i++) {
      r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(r.deaths, 1);
    for (var i = 0; i < 120; i++) {
      r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
    }
    expect(r.player.x, 464);
    expect(r.player.grounded, true);
    expect(r.glide.active, false);
    drive(r, stopWhen: (r) => r.section.zone == 'feast');
  });

  test('hold Jump rides the thermal across a gap too wide for an ordinary jump', () async {
    final stage = await loadStage();
    final r = RoundDoorRun(stage)
      ..inspectSection(zoneIndex(stage, 'ash'))
      ..setPaused(false);
    r.world.placeAtSafeSupport(x: 720, feet: 480);
    var thermal = false, gliding = false, landed = false;
    for (var i = 0; i < 500 && !landed; i++) {
      r.step(
        PlayerInputFrame(horizontal: 1, jumpPressed: i == 0, jumpHeld: true),
        WorldInputFrame.empty,
      );
      thermal |= r.glide.active && r.glide.inThermal;
      gliding |= r.glide.active && !r.glide.inThermal;
      landed = r.player.grounded && r.player.x > 1090;
    }
    expect(
      thermal && gliding && landed,
      true,
      reason:
          'thermal=$thermal glide=$gliding landed=$landed x=${r.player.x} feet=${r.player.y + 14} deaths=${r.deaths}',
    );
    expect(r.deaths, 0);
    expect(r.glide.active, false);
  });
  test(
    'thermal has a ceiling, pause freezes flight, release restores gravity',
    () async {
      final stage = await loadStage();
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'ash'))
        ..setPaused(false);
      r.world.placeAtSafeSupport(x: 750, feet: 480);
      for (var i = 0; i < 600; i++) {
        r.step(
          PlayerInputFrame(horizontal: 0, jumpPressed: i == 0, jumpHeld: true),
          WorldInputFrame.empty,
        );
      }
      expect(r.player.y + 14, inInclusiveRange(296.5, 298));
      final y = r.player.y;
      r.setPaused(true);
      for (var i = 0; i < 180; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.player.y, y);
      r.setPaused(false);
      for (var i = 0; i < 30; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.glide.active, false);
      expect(r.player.velocityY, greaterThan(250));
    },
  );
  test('no cloak or no thermal grants no lift; release cannot pump a second flight', () async {
    final course = (await loadStage()).sections
        .firstWhere((s) => s.zone == 'ash')
        .course;
    final g = CloakGlide(course.thermals);
    const tuning = GameTuning(),
        input = PlayerInputFrame(horizontal: 0, jumpHeld: true);
    const p = PlayerKinematicState(x: 750, y: 430, velocityY: 20);
    expect(g.prepare(p, input, tuning, hasCloak: false), 0);
    expect(g.prepare(p.copyWith(x: 600), input, tuning, hasCloak: true), 0);
    expect(g.prepare(p, input, tuning, hasCloak: true), lessThan(0));
    g.prepare(p, PlayerInputFrame.idle, tuning, hasCloak: true);
    expect(g.prepare(p, input, tuning, hasCloak: true), 0);
    expect(g.active, false);
  });
  test('pressure seals one vent, fully warns the other and unseals into a clear cycle', () async {
    final s = (await loadStage()).sections.firstWhere((s) => s.zone == 'ash');
    final f = FlameMechanics(s.document), p = s.course.pressure!;
    final a = f.entities.firstWhere((e) => e.id == p.sealed),
        b = f.entities.firstWhere((e) => e.id == p.redirected);
    f.ticks = 570;
    f.sealAndRedirect(p.sealed, p.redirected);
    for (var i = 0; i < 144; i++) {
      expect(f.view(a).phase, FlamePhase.dormant);
      expect(f.view(b).phase, FlamePhase.warning);
      expect(f.hits(f.view(b).bounds), false);
      f.step();
    }
    expect(f.view(b).phase, FlamePhase.active);
    expect(f.hits(f.view(b).bounds), true);
    for (var i = 144; i < 960; i++) {
      f.step();
    }
    expect(f.isSealed(p.sealed), false);
    expect(f.view(a).phase, FlamePhase.dormant);
    expect(f.view(b).phase, FlamePhase.dormant);
    f.reset();
    expect(f.isSealed(p.sealed), false);
    expect(f.views.every((v) => v.phase == FlamePhase.dormant), true);
  });
  test(
    'lava reaches every shelf; equal-height banks remain outside its bounds',
    () async {
      final s = (await loadStage()).sections.firstWhere(
        (s) => s.zone == 'causeway',
      );
      final encounters = RoundDoorEncounters(s.course);
      final arrival = LevelSimulation.fromV2(s.document)
        ..placeAtSafeSupport(x: 2250, feet: 416);
      for (var i = 0; i < 3000; i++) {
        encounters.step();
        encounters.prepareTide(arrival);
      }
      expect(encounters.tideStarted, false);
      expect(encounters.tideTop, 526);
      arrival.placeAtSafeSupport(x: 2450, feet: 416);
      encounters.prepareTide(arrival);
      expect(encounters.tideStarted, true);
      expect(encounters.tideTop, lessThan(526));
      final start = encounters.ticks;
      var sawWarning = false, sawFlood = false;
      for (var t = 0; t < 1440; t++) {
        encounters.step();
        sawWarning |= encounters.tideWarning;
        final b = encounters.tideBounds!;
        expect(b.top, closeTo(encounters.tideTop, .011));
        expect(b.top, greaterThanOrEqualTo(415.99));
        sawFlood |= b.top < 480;
      }
      expect(sawWarning && sawFlood, true);
      encounters.ticks = start + 500;
      for (final x in [2250.0, 2450.0, 2610.0, 2770.0, 2950.0]) {
        final w = LevelSimulation.fromV2(s.document)
          ..placeAtSafeSupport(x: x, feet: 416);
        w.step(PlayerInputFrame.idle);
        expect(w.player.grounded, true);
        expect(w.player.y + 14, 416);
        final events = w.step(
          PlayerInputFrame.idle,
          encounterHazards: encounters.hazards,
        );
        expect(events.contains(LevelEvent.died), x > 2336 && x < 2912);
      }
    },
  );
  test(
    'first-island contact starts rising; stopping is flooded and retry resets',
    () async {
      final stage = await loadStage();
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'causeway'))
        ..setPaused(false);
      drive(r, stopWhen: (r) => r.encounters.tideStarted);
      expect(r.player.grounded, true);
      expect(r.player.x, inInclusiveRange(2420, 2508));
      final top = r.encounters.tideTop;
      r.setPaused(true);
      for (var i = 0; i < 300; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.encounters.tideTop, top);
      r.setPaused(false);
      for (var i = 0; i < 800 && r.deaths == 0; i++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      expect(r.deaths, 1);
      expect(r.encounters.tideStarted, false);
      expect(r.encounters.tideTop, 526);
    },
  );
  for (final delay in [0, 240, 600, 1000]) {
    test('normal-input timed crossing survives arrival delay $delay', () async {
      final stage = await loadStage();
      final r = RoundDoorRun(stage)
        ..inspectSection(zoneIndex(stage, 'causeway'))
        ..setPaused(false);
      for (var t = 0; t < delay; t++) {
        r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
      }
      drive(r);
    });
  }
  test(
    'all four long volcanic falls move faster after the full warning',
    () async {
      final stage = await loadStage();
      var count = 0;
      for (final s in stage.sections) {
        for (final rock in s.document.entities.where(
          (e) => e.kind == ComponentKind.rockfall,
        )) {
          count++;
          final mechanics = AlpineMechanics(s.document);
          final player = PlayerKinematicState(
            x: rock.x * 32 - 120,
            y: 466,
            grounded: true,
          );
          void step(int tick) => mechanics.prepare(
            player,
            PlayerInputFrame.idle,
            0,
            WorldInputFrame.empty,
            tick,
            const GameTuning(),
          );
          step(1);
          step(168);
          expect(
            mechanics.hazards.firstWhere((h) => h.entity.id == rock.id).phase,
            AlpineHazardPhase.warning,
          );
          step(170);
          final first = mechanics.hazards
              .firstWhere((h) => h.entity.id == rock.id)
              .front!;
          step(290);
          final second = mechanics.hazards
              .firstWhere((h) => h.entity.id == rock.id)
              .front!;
          expect(second.bottom - first.bottom, closeTo(300, .001));
        }
      }
      expect(count, 4);
    },
  );

  test(
    'volcanic rockfall reuses warning, falling contact and retry grace',
    () async {
      final s = (await loadStage()).sections.firstWhere((s) => s.zone == 'ash');
      final w = LevelSimulation.fromV2(s.document)
        ..placeAtSafeSupport(x: 2272, feet: 480);
      w.step(PlayerInputFrame.idle);
      expect(w.alpine!.hazards.single.phase, AlpineHazardPhase.warning);
      for (var i = 0; i < 160; i++) {
        expect(w.step(PlayerInputFrame.idle), isNot(contains(LevelEvent.died)));
      }
      var falling = false;
      for (var i = 0; i < 500 && w.deaths == 0; i++) {
        w.step(PlayerInputFrame.idle);
        falling |= w.alpine!.hazards.any(
          (h) => h.phase == AlpineHazardPhase.falling,
        );
      }
      expect(falling, true);
      expect(w.deaths, 1);
      for (var i = 0; i < 45; i++) {
        w.step(PlayerInputFrame.idle);
      }
      expect(
        w.alpine!.hazards.every((h) => h.phase == AlpineHazardPhase.dormant),
        true,
      );
    },
  );
}
