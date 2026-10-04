import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/input/live_world_mechanisms.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/game_tuning.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';

import '../gameplay/directional_slide_test.dart' show roomWithSlide, tilt, Roof;
import 'sectioned_run_test.dart' as fixture;

class _Gesture {
  _Gesture({required bool official, int version = 1}) {
    final room = roomWithSlide(version: version);
    room.data['assetPackId'] = 'glowworm-gouache-v1';
    room.entity('slide')['x'] = 10;
    room.entity('slide')['width'] = 20;
    cavern = CavernMechanics(
      official ? LevelDocumentV2.officialGlowwormRegion(room.data) : room.level,
    );
  }
  late final CavernMechanics cavern;
  var player = const PlayerKinematicState(x: 400, y: 530, grounded: true);
  SolidCollisionWorld collision = SolidTileCollisionWorld.empty();
  var tick = 0;
  void step(int? value, {InputReadiness readiness = InputReadiness.ready}) {
    tick++;
    player = cavern.prepare(
      player,
      PlayerInputFrame.idle,
      tilt(value, tick, readiness: readiness),
      tick,
      const GameTuning(),
      collision,
      transport: false,
    );
  }

  void hold(int value) {
    for (var i = 0; i < 20; i++) {
      step(value);
    }
  }
}

void main() {
  test(
    'Workshop overlap ownership cannot change official proximity ordering',
    () {
      final room = roomWithSlide();
      room.data['assetPackId'] = 'glowworm-gouache-v1';
      room.add(ComponentKind.slideZone, 'nearer', 8, 0)
        ..['width'] = 24
        ..['height'] = 18;
      for (final official in [true, false]) {
        final simulation = LevelSimulation.fromV2(
          official
              ? LevelDocumentV2.officialGlowwormRegion(room.data)
              : room.level,
        );
        simulation.placeAtSafeSupport(x: 320, feet: 544);
        expect(
          eligibleWorldMechanisms(simulation).first.entity.id,
          official ? 'nearer' : 'slide',
        );
      }
    },
  );
  test(
    'official sign approach is unavailable to identically themed Workshop maps',
    () {
      for (final official in [true, false]) {
        final g = _Gesture(official: official);
        g.player = g.player.copyWith(x: 302); // Painted sign before x=320.
        g.step(0);
        g.hold(700);
        expect(g.cavern.sliding, official);
        if (official) expect(g.cavern.slideOwnerId, isNull);
      }
    },
  );
  test('official invalid neutral remains rejected while ordinary V1 stays compatible', () {
    for (final readiness in InputReadiness.values) {
      if (readiness == InputReadiness.ready) continue;
      final g = _Gesture(official: true)..step(0, readiness: readiness);
      g.hold(700);
      expect(g.cavern.sliding, false);
    }
    final official = _Gesture(official: true)..step(null);
    final workshop = _Gesture(official: false)..step(null);
    official.hold(700);
    workshop.hold(700);
    expect(official.cavern.sliding, false);
    expect(workshop.cavern.sliding, true);
  });
  test('official provenance bypasses V2 direction and owner preprocessing', () {
    final official = _Gesture(official: true, version: 2)..step(0);
    final workshop = _Gesture(official: false, version: 2)..step(0);
    official.hold(-700);
    workshop.hold(-700);
    expect(official.cavern.sliding, false);
    expect(official.cavern.slideOwnerId, isNull);
    expect(workshop.cavern.slideDriveDirection, -1);
    official.step(0);
    official.hold(700);
    expect(official.cavern.sliding, true);
    official.collision = Roof();
    final feet = official.player.y + 8;
    official.cavern.discardInput(official.tick);
    official.step(null);
    expect(official.cavern.sliding, true);
    expect(official.player.y + 8, feet);
    expect(official.cavern.movementInput(PlayerInputFrame.idle).horizontal, 1);
    official.collision = SolidTileCollisionWorld.empty();
    official.hold(700);
    expect(official.cavern.sliding, false);
    official.step(0);
    official.hold(700);
    expect(official.cavern.sliding, true);
  });
  test(
    'installed official stage retains its identity and all six V1 slides',
    () async {
      final stage = await fixture.load();
      expect(
        stage.contentHash,
        '00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305',
      );
      final slides = stage.sections
          .expand((s) => s.document.entities)
          .where((e) => e.kind.name == 'slideZone')
          .toList();
      expect(slides, hasLength(6));
      expect(slides.map((e) => e.definitionVersion), everyElement(1));
    },
  );
}
