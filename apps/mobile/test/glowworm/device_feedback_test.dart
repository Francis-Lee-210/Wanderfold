import '../support/game_audio.dart' show CaptureCueProbe;

import 'dart:math' as math;

import 'package:journalocracy_mobile/sensors/sensor_signal.dart';

import 'package:flutter_test/flutter_test.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_sound_features.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_mechanics.dart';
import 'package:journalocracy_mobile/gameplay/movement/solid_collision_world.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;
import '../sensors/sensor_session_test.dart' show FakeDevice;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('raw phone twist locks the flat prism without restarting the cave microphone', () async {
    final d = FakeDevice();
    final capture = CavernCapture(
      feedbackFactory: CaptureCueProbe.new,
      device: d,
      clockUs: () => d.time,
    )..audible = false;
    addTearDown(capture.close);
    await capture.start(
      microphone: true,
      tilt: true,
      rotation: true,
      caveAmbience: true,
    );
    final w = LevelSimulation.fromV2(
      (await fixture.legacyStage()).sections[15].document,
    );
    final prism = w.mechanisms!.views.singleWhere(
      (v) => v.entity.kind == ComponentKind.prismBridge,
    );
    w.placeAtSafeSupport(x: 29 * 32.0, feet: 768);
    void reading(double angle, {double horizontal = 0}) {
      d.time += 20000;
      d.emit(SensorReadingKind.gravity, [0, 0, -1]);
      d.emit(SensorReadingKind.rotationRate, [0, 0, 0]);
      d.emit(SensorReadingKind.attitude, [
        0,
        0,
        math.sin(angle * math.pi / 360),
        math.cos(angle * math.pi / 360),
      ]);
      for (var i = 0; i < 2; i++) {
        w.step(
          PlayerInputFrame(horizontal: horizontal),
          worldInput: capture.frame(w.ticks + 1),
        );
      }
    }

    for (var i = 0; i < 45; i++) {
      reading(0);
    }
    for (var i = 0; i < 30; i++) {
      reading(30);
    }
    for (var i = 0; i < 22; i++) {
      reading(30, horizontal: 1);
    }
    for (var i = 0; i < 10; i++) {
      reading(30);
    }
    expect(w.nearbyStations, contains(prism.entity.id));
    expect(w.mechanisms!.view(prism.entity.id).inputValue, closeTo(0, 1));
    expect(w.mechanisms!.view(prism.entity.id).active, false);
    for (var i = 0; i < 65; i++) {
      reading(-15);
    }
    expect(w.mechanisms!.view(prism.entity.id).active, true);
    expect(d.starts, 1);
    expect(
      d.requested,
      containsAll([SensorFamily.gyroscope, SensorFamily.microphone]),
    );
    expect(capture.session.running, true);
  });

  test(
    'official caves remove currents and hanging obstacles join the roof',
    () async {
      final stage = await fixture.legacyStage();
      for (final section in stage.sections) {
        expect(
          section.document.entities.where(
            (e) => e.kind == ComponentKind.sideCurrent,
          ),
          isEmpty,
        );
        final w = LevelSimulation.fromV2(section.document);
        for (final e in section.document.entities.where(
          (e) => e.kind == ComponentKind.lowArch,
        )) {
          final b = cavernBounds(e), x = (b.left + b.right) / 2;
          expect(
            w.geometry.collision.overlaps(
              Aabb(
                left: x - 4,
                right: x + 4,
                top: b.top - 140,
                bottom: b.top - 100,
              ),
            ),
            true,
            reason: 'The former floating block top is inside an attached hanging rock.',
          );
          expect(
            w.geometry.collision.overlaps(
              Aabb(
                left: x - 4,
                right: x + 4,
                top: b.bottom - 16,
                bottom: b.bottom - 1,
              ),
            ),
            false,
            reason: 'Sliding retains the clear route under the lowest tip.',
          );
        }
      }
    },
  );
  test(
    'flat-to-slope seams never stop or push a walking player backwards',
    () async {
      final stage = await fixture.legacyStage();
      for (final section in stage.sections.where((s) => !s.ferry)) {
        for (final slope in section.document.entities.where(
          (e) => e.kind == ComponentKind.slope,
        )) {
          final w = LevelSimulation.fromV2(section.document);
          final left = slope.x * 32.0, right = (slope.x + slope.width) * 32.0;
          final feet =
              (slope.y + (slope.flag('risesRight') ? slope.height : 0)) * 32.0;
          w.placeAtSafeSupport(x: left - 48, feet: feet);
          var stopped = 0;
          for (var i = 0; i < 1200 && w.player.x < right + 20; i++) {
            final oldX = w.player.x;
            w.step(
              const PlayerInputFrame(horizontal: 1),
              worldInput: fixture.signal(w.ticks + 1),
            );
            stopped = w.player.x <= oldX ? stopped + 1 : 0;
            expect(
              w.player.x,
              greaterThanOrEqualTo(oldX - .001),
              reason: '${section.label}: ${slope.id} at $oldX',
            );
            expect(
              stopped,
              lessThan(2),
              reason: '${section.label}: ${slope.id} stalled at $oldX',
            );
          }
          expect(w.deaths, 0, reason: section.label);
          expect(
            w.player.x,
            greaterThanOrEqualTo(right + 20),
            reason: section.label,
          );
        }
      }
    },
  );
  test(
    'entering and releasing a slide on a descent preserves forward progress',
    () async {
      final stage = await fixture.legacyStage();
      for (final index in [0, 4]) {
        final document = stage.sections[index].document;
        for (final slope in document.entities.where(
          (e) => e.kind == ComponentKind.slope && !e.flag('risesRight'),
        )) {
          final w = LevelSimulation.fromV2(document);
          final end = (slope.x + slope.width) * 32.0 + 20;
          w.placeAtSafeSupport(x: slope.x * 32.0 - 48, feet: slope.y * 32.0);
          var entered = false, stood = false;
          for (var i = 0; i < 1200 && w.player.x < end; i++) {
            final previous = w.player.x;
            w.step(
              const PlayerInputFrame(horizontal: 1),
              worldInput: fixture.signal(
                w.ticks + 1,
                tilt: i >= 18 && i < 80 ? 900 : 0,
              ),
            );
            entered |= w.cavern!.sliding;
            stood |= entered && !w.cavern!.sliding;
            expect(
              w.player.x,
              greaterThan(previous),
              reason: 'section ${index + 1}, ${slope.id}, tick $i',
            );
            expect(
              w.geometry.collision.overlaps(w.player.hitbox(w.playerTuning)),
              false,
            );
          }
          expect(entered && stood, true);
          expect(w.deaths, 0);
          expect(w.player.x, greaterThanOrEqualTo(end));
        }
      }
    },
  );
  test('upright stationary phone noise cannot become full right tilt', () {
    final detector = CavernTiltDetector();
    var time = 0;
    SensorSignal reading(double x, double z) => detector.ingest(
      SensorReading(
        session: 1,
        kind: SensorReadingKind.gravity,
        timestampUs: time += 20000,
        values: [x, -math.sqrt(1 - x * x - z * z), z],
      ),
      100,
    );
    for (var i = 0; i < 60; i++) {
      reading(.002, -.001);
    }
    for (var i = 0; i < 600; i++) {
      final s = reading(math.sin(i) * .006, math.cos(i) * .006);
      expect(s.state, SensorSignalState.ready);
      expect(s.value, 0);
    }
    expect(reading(.25, 0).value, greaterThan(800));
  });

  test(
    'constant tilted entry cannot slide; neutral then sustained tilt can',
    () async {
      final stage = await fixture.legacyStage();
      final w = LevelSimulation.fromV2(stage.sections[13].document);
      final zone = w.cavern!.of(ComponentKind.slideZone).first;
      w.placeAtSafeSupport(x: (zone.x + 1) * 32.0, feet: 768);
      for (var i = 0; i < 120; i++) {
        w.step(
          PlayerInputFrame.idle,
          worldInput: fixture.signal(w.ticks + 1, tilt: 900),
        );
      }
      expect(w.cavern!.sliding, false);
      w.step(PlayerInputFrame.idle, worldInput: fixture.signal(w.ticks + 1));
      for (var i = 0; i < 30; i++) {
        w.step(
          PlayerInputFrame.idle,
          worldInput: fixture.signal(w.ticks + 1, tilt: 900),
        );
      }
      expect(w.cavern!.sliding, true);
    },
  );

  test(
    'both outdoor bridges require deliberate input after arriving',
    () async {
      final stage = await fixture.legacyStage();
      for (final spec in [
        (3, ChannelSource.tiltX),
        (5, ChannelSource.heading),
      ]) {
        final w = LevelSimulation.fromV2(stage.sections[spec.$1].document);
        final v = w.mechanisms!.views.singleWhere(
          (v) =>
              v.entity.kind == ComponentKind.foldingBridge ||
              v.entity.kind == ComponentKind.compassBridge,
        );
        final a = v.entity.activation!;
        w.placeAtSafeSupport(
          x: (a.x + 1) * 32.0,
          feet: (a.y + a.height) * 32.0,
        );
        void hold(int value, int ticks) {
          for (var i = 0; i < ticks; i++) {
            w.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                spec.$2: WorldSample(
                  value: value,
                  tick: w.ticks + 1,
                  origin: WorldInputOrigin.native,
                ),
              }),
            );
          }
        }

        final target = spec.$2 == ChannelSource.tiltX ? 700 : 0;
        hold(target, 300);
        expect(w.mechanisms!.view(v.entity.id).active, false);
        expect(w.cavern!.stationReady(v.entity.id), false);
        hold(spec.$2 == ChannelSource.tiltX ? 0 : 200, 30);
        expect(w.cavern!.stationReady(v.entity.id), true);
        hold(target, 400);
        expect(w.mechanisms!.view(v.entity.id).active, true);
      }
    },
  );

  test('lamp expires six seconds after a single sound', () async {
    final w = LevelSimulation.fromV2(
      (await fixture.legacyStage()).sections[15].document,
    );
    w.step(PlayerInputFrame.idle, worldInput: fixture.signal(1, pulse: true));
    expect(w.cavern!.lampSeconds, 6);
    for (var i = 0; i < 721; i++) {
      w.step(PlayerInputFrame.idle);
    }
    expect(w.cavern!.lampSeconds, 0);
  });
}
