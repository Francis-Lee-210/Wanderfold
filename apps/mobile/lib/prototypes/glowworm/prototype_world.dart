import 'dart:convert';
import 'dart:math' as math;

import 'package:crypto/crypto.dart';

import '../../gameplay/movement/game_tuning.dart';
import '../../gameplay/movement/player_input_frame.dart';
import '../../gameplay/movement/player_kinematic_state.dart';
import '../../gameplay/movement/player_movement_controller.dart';
import '../../gameplay/movement/solid_collision_world.dart';

enum PrototypeRoom { slopes, cave, scenic }

enum FerryPhase { manual, boarding, cruise, landed, complete }

class GroundSegment {
  const GroundSegment(this.left, this.right, this.startY, this.endY);
  final double left, right, startY, endY;
  double height(double x) =>
      startY + (endY - startY) * (x - left) / (right - left);
}

/// Experimental surface solver. It delegates jump timing and rectangular
/// obstruction sweeps to the existing motor; legacy worlds never use it.
class PrototypeTerrain extends SolidCollisionWorld {
  static const ground = [
    GroundSegment(0, 200, 330, 330),
    GroundSegment(200, 420, 330, 210),
    GroundSegment(420, 560, 210, 210),
    GroundSegment(560, 780, 210, 330),
    GroundSegment(780, 990, 330, 330),
    GroundSegment(1070, 1700, 330, 330),
  ];
  static const arch = Aabb(left: 825, top: 245, right: 915, bottom: 308);
  static const blocks = [arch];
  double? surface(double x) {
    for (final s in ground) {
      if (x >= s.left && x <= s.right) return s.height(x);
    }
    return null;
  }

  @override
  Iterable<Aabb> query(Aabb bounds) => blocks.where(bounds.overlaps);
  @override
  Iterable<Aabb> queryLanding(Aabb bounds, double previousFeet) =>
      query(bounds);
}

class PrototypeWorld {
  PrototypeWorld({this.room = PrototypeRoom.slopes}) {
    if (room == PrototypeRoom.cave) {
      player = const PlayerKinematicState(
        x: 570,
        y: 201.4545454545,
        grounded: true,
      );
    }
  }
  static const dt = 1 / 120;
  static const identity = 'glowworm-p2-rooms-1';
  static const lampDuration = 18.0, swarmDuration = 35.0;
  final PrototypeRoom room;
  final terrain = PrototypeTerrain();
  PlayerKinematicState player = const PlayerKinematicState(
    x: 90,
    y: 316,
    grounded: true,
  );
  bool paused = true, crouched = false;
  int ticks = 0, deaths = 0, facing = 1, pulseCount = 0;
  double lamp = 0, swarm = 0, swarmX = 660, pulseCooldown = 0;
  double boatX = 190, phaseTime = 0;
  FerryPhase ferry = FerryPhase.manual;
  bool get passenger => ferry.index >= FerryPhase.cruise.index;
  bool get scenic => room == PrototypeRoom.scenic;
  bool get complete => scenic ? ferry == FerryPhase.complete : player.x >= 1510;
  double get halfHeight => crouched ? 7 : 14;
  double get feet => player.y + halfHeight;
  Aabb get body => player.hitbox(GameTuning(playerHalfHeight: halfHeight));
  bool get microphoneWanted => room == PrototypeRoom.cave;
  String get milestone => scenic
      ? ferry.name
      : (player.x < 560 ? 'ridge approach' : 'cave approach');

  void sound() {
    if (paused || !microphoneWanted || pulseCooldown > 0) return;
    pulseCooldown = .45;
    pulseCount++;
    lamp = lampDuration;
    if ((player.x - 660).abs() <= 500) swarm = swarmDuration;
  }

  void step(PlayerInputFrame input, {double tilt = 0, bool pulse = false}) {
    if (paused || complete) return;
    if (!tilt.isFinite) tilt = 0;
    tilt = tilt.clamp(-1, 1);
    ticks++;
    pulseCooldown = math.max(0, pulseCooldown - dt);
    if (pulse) sound();
    lamp = math.max(0, lamp - dt);
    swarm = math.max(0, swarm - dt);
    final target = swarm > 0 ? 1010.0 : 660.0;
    swarmX += (target - swarmX).clamp(-65 * dt, 65 * dt);
    if (scenic) {
      _boat(input, tilt);
    } else {
      _move(input, tilt);
    }
  }

  void _move(PlayerInputFrame input, double tilt) {
    final previousFeet = feet;
    final slide = tilt > .22 && player.x >= 560;
    final standing = Aabb(
      left: player.x - 10,
      right: player.x + 10,
      top: previousFeet - 28,
      bottom: previousFeet,
    );
    final low = slide || (crouched && terrain.overlaps(standing));
    if (low != crouched) {
      crouched = low;
      player = player.copyWith(y: previousFeet - halfHeight);
    }
    // Existing jump/coyote/buffer semantics, with opt-in experimental slide tuning.
    final tuning = GameTuning(
      playerHalfHeight: halfHeight,
      moveSpeed: slide ? 370 * tilt : 192,
      groundAcceleration: slide ? 650 : 1600,
      groundDeceleration: 950,
      airAcceleration: 900,
    );
    final effective = PlayerInputFrame(
      horizontal: slide ? 1 : input.horizontal,
      jumpPressed: input.jumpPressed,
      jumpHeld: input.jumpHeld,
      jumpReleased: input.jumpReleased,
    );
    final old = player;
    final result = PlayerMovementController(tuning: tuning)
        .stepWithEvents(state: old, input: effective, world: terrain);
    var next = result.state;
    final support = terrain.surface(next.x);
    final oldSupport = terrain.surface(old.x);
    if (support != null) {
      final onRamp =
          old.grounded &&
          !result.jumped &&
          oldSupport != null &&
          (support - oldSupport).abs() <= (next.x - old.x).abs() * .6 + .6;
      final landing =
          next.velocityY >= 0 &&
          previousFeet <= (oldSupport ?? support) + .6 &&
          next.y + halfHeight >= support;
      if (onRamp || landing) {
        final candidate = next.copyWith(
          y: support - halfHeight,
          velocityY: 0,
          grounded: true,
          coyoteTimeRemaining: 0,
        );
        if (!terrain.overlaps(candidate.hitbox(tuning))) next = candidate;
      } else if (next.y + halfHeight > support + .6 && next.x != old.x) {
        // A cliff side is solid, not an upward teleport onto a distant ledge.
        if (oldSupport == null || previousFeet > oldSupport + .6) {
          next = next.copyWith(x: old.x, velocityX: 0);
        }
      }
    }
    player = next.copyWith(x: next.x.clamp(10, 1690));
    if (player.velocityX.abs() > 1) facing = player.velocityX > 0 ? 1 : -1;
    final threadHit = room == PrototypeRoom.cave && threads.any(body.overlaps);
    if (player.y > 540 || threadHit) {
      deaths++;
      player = const PlayerKinematicState(
        x: 570,
        y: 201.4545454545,
        grounded: true,
      );
      crouched = false;
      lamp = 0;
      swarm = 0;
      swarmX = 660;
      paused = true;
    }
  }

  static const threads = [
    Aabb(left: 952, top: 160, right: 955, bottom: 311),
    Aabb(left: 1170, top: 130, right: 1173, bottom: 291),
  ];

  void _boat(PlayerInputFrame input, double tilt) {
    if (ferry == FerryPhase.boarding || ferry == FerryPhase.cruise) {
      phaseTime += dt;
    }
    switch (ferry) {
      case FerryPhase.manual:
        boatX = (boatX + tilt * 100 * dt).clamp(190, 430);
        if (boatX >= 430) {
          ferry = FerryPhase.boarding;
          phaseTime = 0;
        }
      case FerryPhase.boarding:
        if (phaseTime >= 3) {
          ferry = FerryPhase.cruise;
          phaseTime = 0;
        }
      case FerryPhase.cruise:
        boatX = 430 + 930 * (phaseTime / 120).clamp(0, 1);
        if (phaseTime >= 120) {
          ferry = FerryPhase.landed;
          phaseTime = 0;
          player = const PlayerKinematicState(x: 1360, y: 292, grounded: true);
        }
      case FerryPhase.landed:
        player = player.copyWith(
          x: (player.x + input.horizontal * 150 * dt).clamp(1340, 1630),
        );
        if (player.x >= 1550) ferry = FerryPhase.complete;
      case FerryPhase.complete:
        break;
    }
  }

  void skipToDock() {
    if (!scenic) return;
    ferry = FerryPhase.landed;
    boatX = 1360;
    phaseTime = 0;
    player = const PlayerKinematicState(x: 1360, y: 292, grounded: true);
    paused = true;
  }

  Map<String, Object?> _snapshot() => {
    'identity': identity,
    'version': 1,
    'room': room.name,
    'ticks': ticks,
    'deaths': deaths,
    'x': player.x,
    'y': player.y,
    'low': crouched,
    'lamp': lamp,
    'swarm': swarm,
    'swarmX': swarmX,
    'boatX': boatX,
    'phase': ferry.name,
    'phaseTime': phaseTime,
    'facing': facing,
  };

  String save() {
    final payload = jsonEncode(_snapshot());
    return jsonEncode({
      'payload': payload,
      'sha256': sha256.convert(utf8.encode(payload)).toString(),
    });
  }

  /// Experimental saves are separate from official campaign progress. Always
  /// restore paused with no input velocity or active capture.
  static PrototypeWorld restore(String text) {
    if (text.length > 8192) {
      throw const FormatException('Prototype save too large');
    }
    final wrapper = jsonDecode(text);
    if (wrapper is! Map ||
        wrapper.length != 2 ||
        wrapper['payload'] is! String ||
        sha256.convert(utf8.encode(wrapper['payload'] as String)).toString() !=
            wrapper['sha256']) {
      throw const FormatException('Prototype checksum mismatch');
    }
    final row = jsonDecode(wrapper['payload'] as String);
    if (row is! Map ||
        row.length != 15 ||
        row['identity'] != identity ||
        row['version'] != 1) {
      throw const FormatException('Unsupported prototype identity');
    }
    double number(String key, double min, double max) {
      final v = row[key];
      if (v is! num || !v.isFinite || v < min || v > max) {
        throw FormatException('Invalid $key');
      }
      return v.toDouble();
    }

    final room = PrototypeRoom.values
        .where((v) => v.name == row['room'])
        .firstOrNull;
    final phase = FerryPhase.values
        .where((v) => v.name == row['phase'])
        .firstOrNull;
    if (room == null ||
        phase == null ||
        row['low'] is! bool ||
        row['ticks'] is! int ||
        row['deaths'] is! int ||
        ![-1, 1].contains(row['facing'])) {
      throw const FormatException('Invalid prototype state');
    }
    final w = PrototypeWorld(room: room)
      ..ticks = number('ticks', 0, 10000000).toInt()
      ..deaths = number('deaths', 0, 100000).toInt()
      ..crouched = row['low'] as bool
      ..player = PlayerKinematicState(
        x: number('x', 10, 1690),
        y: number('y', -500, 540),
      )
      ..lamp = number('lamp', 0, lampDuration)
      ..swarm = number('swarm', 0, swarmDuration)
      ..swarmX = number('swarmX', 660, 1010)
      ..boatX = number('boatX', 190, 1360)
      ..ferry = phase
      ..phaseTime = number('phaseTime', 0, 121)
      ..facing = row['facing'] as int;
    if (room != PrototypeRoom.scenic && phase != FerryPhase.manual) {
      throw const FormatException('Invalid room phase');
    }
    final surface = w.terrain.surface(w.player.x);
    if (!w.scenic &&
        (surface == null ||
            (w.feet - surface).abs() > .7 ||
            w.terrain.overlaps(w.body))) {
      throw const FormatException('Resume needs safe grounded position');
    }
    if (w.scenic) {
      final bad = switch (phase) {
        FerryPhase.manual => w.boatX > 430 || w.phaseTime != 0,
        FerryPhase.boarding => w.boatX != 430 || w.phaseTime > 3,
        FerryPhase.cruise =>
          w.phaseTime > 120 ||
              (w.boatX - (430 + 930 * w.phaseTime / 120)).abs() > .01,
        FerryPhase.landed || FerryPhase.complete =>
          w.boatX != 1360 ||
              w.phaseTime != 0 ||
              w.player.x < 1340 ||
              w.player.x > 1630 ||
              w.player.y != 292,
      };
      if (bad ||
          w.crouched ||
          (phase == FerryPhase.complete && w.player.x < 1550)) {
        throw const FormatException('Inconsistent ferry state');
      }
    }
    w.player = w.player.copyWith(grounded: true);
    return w;
  }
}
