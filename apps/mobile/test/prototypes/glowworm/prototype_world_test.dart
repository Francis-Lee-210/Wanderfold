import 'dart:convert';
import 'dart:math' as math;

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_kinematic_state.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_world.dart';
import 'package:journalocracy_mobile/prototypes/glowworm/prototype_light.dart';

void advance(
  PrototypeWorld w,
  int n, {
  double horizontal = 0,
  double tilt = 0,
}) {
  for (var i = 0; i < n; i++) {
    w.step(PlayerInputFrame(horizontal: horizontal), tilt: tilt);
  }
}

PrototypeWorld at(double x, {PrototypeRoom room = PrototypeRoom.slopes}) {
  final w = PrototypeWorld(room: room)..paused = false;
  w.player = PlayerKinematicState(
    x: x,
    y: w.terrain.surface(x)! - 14,
    grounded: true,
  );
  return w;
}

String alter(String text, void Function(Map<String, dynamic>) edit) {
  final wrapper = jsonDecode(text) as Map;
  final row = jsonDecode(wrapper['payload'] as String) as Map<String, dynamic>;
  edit(row);
  final payload = jsonEncode(row);
  return jsonEncode({
    'payload': payload,
    'sha256': sha256.convert(utf8.encode(payload)).toString(),
  });
}

void main() {
  test(
    'walk climbs actual ramp and follows crest/downhill without falling',
    () {
      final w = at(180);
      var highest = w.player.y;
      for (var i = 0; i < 370; i++) {
        w.step(const PlayerInputFrame(horizontal: 1));
        highest = math.min(highest, w.player.y);
        expect(w.player.grounded, true);
        expect(w.feet, closeTo(w.terrain.surface(w.player.x)!, .01));
      }
      expect(highest, closeTo(196, .01));
      expect(w.player.x, greaterThan(730));
      expect(w.deaths, 0);
    },
  );
  test('neutral tilt stops slide and arch prevents standing until clear', () {
    final w = at(800);
    advance(w, 38, tilt: 1);
    expect(w.player.x, inInclusiveRange(825, 905));
    expect(w.crouched, true);
    advance(w, 60);
    expect(w.player.velocityX, 0);
    expect(w.crouched, true);
    expect(w.terrain.overlaps(w.body), false);
    advance(w, 80, tilt: 1);
    expect(w.player.x, greaterThan(925));
  });
  test('jump detaches from ramp and jump release shortens rise', () {
    final full = at(330), short = at(330);
    full.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true));
    short.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: false));
    advance(full, 12);
    advance(short, 12);
    expect(full.player.grounded, false);
    expect(full.feet, lessThan(full.terrain.surface(full.player.x)! - 10));
    expect(short.player.y, greaterThan(full.player.y));
  });
  test('slide-speed jump clears gap without teleporting or death', () {
    final w = at(960);
    advance(w, 12, tilt: 1);
    w.step(const PlayerInputFrame(jumpPressed: true, jumpHeld: true), tilt: 1);
    advance(w, 85, tilt: 1);
    expect(w.player.x, greaterThan(1090));
    expect(w.deaths, 0);
    expect(w.player.grounded, true);
  });
  test('fall and thin thread death restore safe checkpoint paused', () {
    final fall = at(985);
    fall.player = fall.player.copyWith(
      x: 1020,
      y: 535,
      grounded: false,
      velocityY: 500,
    );
    advance(fall, 10);
    expect(fall.deaths, 1);
    expect(fall.paused, true);
    expect(() => PrototypeWorld.restore(fall.save()), returnsNormally);
    final thread = at(930, room: PrototypeRoom.cave);
    advance(thread, 30, horizontal: 1);
    expect(thread.deaths, 1);
    expect(thread.player.x, 570);
  });
  test('crouched player fits thread clearance at bounded high speed', () {
    final w = at(930, room: PrototypeRoom.cave);
    advance(w, 38, tilt: 1);
    expect(w.deaths, 0);
    expect(w.player.x, greaterThan(955));
  });
  test('sound fans out, does not teleport swarm, expires and pauses', () {
    final w = at(600, room: PrototypeRoom.cave);
    w.sound();
    expect(w.lamp, 18);
    expect(w.swarm, 35);
    advance(w, 120);
    final x = w.swarmX;
    w.sound();
    expect(w.swarmX, x);
    expect(w.swarm, 35);
    w.paused = true;
    advance(w, 1000);
    expect(w.swarm, 35);
    w.paused = false;
    advance(w, 4201);
    expect(w.lamp, 0);
    expect(w.swarm, 0);
    advance(w, 1000);
    expect(w.swarmX, 660);
    w.sound();
    expect(w.swarm, 35);
  });
  test('far sound only activates headlamp; onset cooldown prevents spam', () {
    final w = at(1300, room: PrototypeRoom.cave);
    w.sound();
    w.sound();
    expect(w.pulseCount, 1);
    expect(w.swarm, 0);
    expect(w.lamp, 18);
  });
  test('lamp and swarm rays stop at arch and ground', () {
    expect(PrototypeLight.swarmRange, greaterThan(PrototypeLight.lampRange));
    expect(PrototypeLight.ray(800, 270, 0, 225), inInclusiveRange(20, 25));
    expect(PrototypeLight.ray(800, 315, 0, 225), 225);
    expect(
      PrototypeLight.ray(100, 300, math.pi / 2, 225),
      lessThanOrEqualTo(30),
    );
  });
  test('ferry requires tilt then boards, cruises and requires shore walk', () {
    final w = PrototypeWorld(room: PrototypeRoom.scenic)..paused = false;
    advance(w, 300, horizontal: 1);
    expect(w.boatX, 190);
    advance(w, 289, tilt: 1);
    expect(w.ferry, FerryPhase.boarding);
    expect(w.passenger, false);
    advance(w, 361);
    expect(w.ferry, FerryPhase.cruise);
    expect(w.passenger, true);
    advance(w, 14401);
    expect(w.ferry, FerryPhase.landed);
    expect(w.complete, false);
    advance(w, 160, horizontal: 1);
    expect(w.complete, true);
  });
  test('skip lands paused with passenger, never completes level', () {
    final w = PrototypeWorld(room: PrototypeRoom.scenic)..skipToDock();
    expect(w.passenger, true);
    expect(w.complete, false);
    expect(w.paused, true);
    expect(PrototypeWorld.restore(w.save()).ferry, FerryPhase.landed);
  });
  test('every ferry phase restores same passenger position and paused', () {
    final w = PrototypeWorld(room: PrototypeRoom.scenic)..paused = false;
    for (final steps in [0, 289, 361, 1000, 13401]) {
      advance(w, steps, tilt: 1);
      final restored = PrototypeWorld.restore(w.save());
      expect(restored.ferry, w.ferry);
      expect(restored.passenger, w.passenger);
      expect(restored.boatX, w.boatX);
      expect(restored.phaseTime, w.phaseTime);
      expect(restored.paused, true);
      expect(restored.player.velocityX, 0);
    }
  });
  test('identity/checksum/bounds/unsafe positions fail closed', () {
    final w = at(600);
    final saved = w.save();
    expect(
      () => PrototypeWorld.restore(saved.replaceFirst('sha256', 'bad')),
      throwsFormatException,
    );
    for (final edit in <void Function(Map<String, dynamic>)>[
      (r) => r['identity'] = 'old-level',
      (r) => r['version'] = 2,
      (r) => r['lamp'] = 100,
      (r) => r['x'] = 1020,
      (r) => r['y'] = 0,
      (r) => r['phase'] = 'cruise',
    ]) {
      expect(
        () => PrototypeWorld.restore(alter(saved, edit)),
        throwsFormatException,
      );
    }
    final boat = PrototypeWorld(room: PrototypeRoom.scenic)..skipToDock();
    expect(
      () => PrototypeWorld.restore(alter(boat.save(), (r) => r['boatX'] = 200)),
      throwsFormatException,
    );
  });
}
