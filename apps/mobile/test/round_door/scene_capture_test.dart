import 'dart:io';

import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/flame_mechanics.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_run.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_scene.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';

import '../support/sensor_capture.dart' show loadSensorCaptureFonts;
import '../sensors/sensor_session_test.dart' show FakeDevice;
import '../support/game_audio.dart' show AudioProbe, CaptureCueProbe;
import 'route_test.dart' show loadStage, drive, sound;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(loadSensorCaptureFonts);
  test(
    'production art renders all regions, gift stages and actor scale',
    () async {
      final stage = await loadStage();
      final controller = RoundDoorController(
        stage: stage,
        capture: CavernCapture(
          feedbackFactory: CaptureCueProbe.new,
          author: true,
          device: FakeDevice(),
        ),
        audio: AudioProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(() => controller.close(save: false));
      final dir = Platform.environment['ROUND_DOOR_CAPTURE_DIR'];
      if (dir != null) await Directory(dir).create(recursive: true);
      for (final frame in <(String, double?, String)>[
        ('village', null, 'village'),
        ('village', 1, 'village-water-raised'),
        ('village', 2, 'orchard-deliveries'),
        ('village', 3, 'delivery-refuges'),
        ('village', 4, 'orchard-checkpoint-spacing'),
        ('village', 5, 'delivery-checkpoint-spacing'),
        ('village', 6, 'orchard-cellar-ground'),
        ('village', 7, 'delivery-cellar-ground'),
        ('village', 8, 'orchard-stream-0'),
        ('village', 9, 'orchard-stream-1'),
        ('village', 10, 'orchard-stream-reduced'),
        ('village', 11, 'delivery-stream'),
        ('threshold', null, 'start-no-cloak'),
        ('threshold', 20, 'round-door-endpoint'),
        ('threshold', 9.5, 'cloak-magic'),
        ('threshold', 12, 'cloak-front'),
        ('ash', null, 'ash-entry'),
        ('ash', 0, 'flame-warning'),
        ('ash', 1, 'flame-active'),
        ('ash', 10, 'thermal-lift'),
        ('ash', 11, 'cloak-glide'),
        ('ash', 12, 'pressure-warning'),
        ('ash', 16, 'pressure-idle'),
        ('ash', 13, 'pressure-release'),
        ('ash', 14, 'rockfall-warning'),
        ('ash', 15, 'rockfall-falling'),
        ('causeway', 1, 'lava-warning'),
        ('causeway', 2, 'lava-high'),
        ('causeway', null, 'causeway'),
        ('causeway', 3, 'crumble-group-intact'),
        ('causeway', 4, 'crumble-group-cracking'),
        ('causeway', 5, 'crumble-group-fallen'),
        ('companions', 0, 'cooperation'),
        ('companions', 1, 'echo-detour'),
        ('companions', 2, 'pursuit'),
        ('companions', 3, 'bridge-closing'),
        ('companions', 4, 'bridge-closed'),
        ('companions', 5, 'companions'),
        ('companions', 6, 'fire-shelf'),
        ('companions', 7, 'fire-shelf-active'),
        ('companions', 8, 'thanks-walk-left'),
        ('companions', 9, 'thanks-walk-right'),
        ('companions', 10, 'thanks-endpoints'),
        ('companions', 11, 'thanks-restored'),
        ('return', null, 'return'),
        ('return', 1, 'return-lift'),
        ('return', 2, 'return-glide'),
        ('return', 3, 'return-portal'),
        ('return', 4, 'return-glide-fire'),
        ('feast', 8, 'feast-serving'),
        ('feast', 13, 'feast-toast'),
        ('feast', 24, 'brush-magic'),
        ('feast', 26.5, 'brush-admire'),
        ('feast', 27.3, 'brush-lift'),
        ('feast', 28, 'brush-raised'),
        ('feast', 29.7, 'brush-lowered'),
        ('feast', 30.1, 'brush-walk-close-0'),
        ('feast', 30.3, 'brush-walk-close-1'),
        ('feast', 30.5, 'brush-walk-close-2'),
        ('feast', 30.7, 'brush-walk-close-3'),
        ('feast', 33, 'brush-walk-to-door'),
        ('feast', 34, 'brush-walk-left'),
        ('feast', 35, 'brush-jump'),
        ('feast', 36, 'brush-fall'),
      ]) {
        var r = RoundDoorRun(
          stage,
        )..inspectSection(stage.sections.indexWhere((s) => s.zone == frame.$1));
        // Exercise the actual per-region asset set, not an all-assets fixture
        // that could conceal a missing foreground or cinematic master.
        controller.run.inspectSection(r.sectionIndex);
        await controller.initialize();
        expect(controller.artReady, true, reason: controller.error);
        if (frame.$1 == 'companions') {
          r.setPaused(false);
          if (frame.$2 == 0) {
            r.world.placeAtSafeSupport(x: 500, feet: 480);
            for (var i = 0; i < 60; i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          } else if (frame.$2 == 1) {
            drive(r, stopWhen: (r) => r.rescue!.nearbyEcho(r.world) != null);
            sound(r);
            for (var i = 0; i < 18; i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
            expect(r.deaths, 0);
            expect(r.rescue!.usedEchoes, hasLength(1));
          } else if (frame.$2 == 2) {
            drive(r, stopWhen: (r) => r.player.x > 890);
          } else if (frame.$2 == 3) {
            drive(r, stopWhen: (r) => r.rescue!.closing);
            for (var i = 0; i < 24; i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          } else if (frame.$2 == 6 || frame.$2 == 7) {
            drive(
              r,
              stopWhen: (r) =>
                  r.rescue!.fireStarted &&
                  r.player.grounded &&
                  r.player.x > r.rescue!.course.fireShelf.left + 60 &&
                  r.player.y + 14 <= r.rescue!.course.fireShelf.top,
            );
            if (frame.$2 == 7) {
              for (var i = 0; i < 150; i++) {
                r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
              }
            }
          } else {
            drive(r, stopWhen: (r) => r.cinematic);
            r.sceneSeconds = frame.$2 == 4 ? 0 : 5;
            if (frame.$2 == 8 || frame.$2 == 9) {
              r.sceneSeconds = .65;
              r.world.placeAtSafeSupport(
                x: r.sceneAnchor + (frame.$2 == 8 ? 60 : -40),
                feet: 480,
              );
              r.facing = frame.$2 == 8 ? 1 : -1;
            }
            if (frame.$2 == 10 || frame.$2 == 11) {
              drive(r, stopWhen: (r) => r.sceneDone);
              if (frame.$2 == 11) {
                r = RoundDoorRun(stage)..restore(r.snapshot()!);
              }
            }
          }
        }
        if (frame.$1 == 'village' && frame.$2 != null) {
          r.world.setPaused(false);
          r.world.placeAtSafeSupport(x: 344, feet: 480);
          for (var i = 0; i < 250; i++) {
            r.world.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                ChannelSource.tiltY: WorldSample(
                  value: i < 30 ? 0 : 650,
                  tick: r.world.ticks + 1,
                  origin: WorldInputOrigin.synthetic,
                ),
              }),
            );
          }
          if (frame.$2 == 2 || frame.$2 == 3) {
            r.world.placeAtSafeSupport(
              x: frame.$2 == 2 ? 1386 : 2708,
              feet: 416,
            );
            r.encounters.ticks = frame.$2 == 2 ? 639 : 694;
          } else if (frame.$2 == 4 || frame.$2 == 5) {
            r.world.placeAtSafeSupport(
              x: frame.$2 == 4 ? 912 : 2160,
              feet: 480,
            );
            r.world.step(PlayerInputFrame.idle);
            r.world.placeAtSafeSupport(
              x: frame.$2 == 4 ? 1040 : 2286,
              feet: 480,
            );
          } else if (frame.$2 == 6 || frame.$2 == 7) {
            final route = r.section.course.deliveries[frame.$2 == 6 ? 0 : 1];
            r.world.placeAtSafeSupport(x: route.right + 24, feet: 480);
          } else if (frame.$2! >= 8) {
            final route = r.section.course.deliveries[frame.$2 == 11 ? 1 : 0];
            r.world.placeAtSafeSupport(x: route.right + 50, feet: 480);
            r.ticks = frame.$2 == 8 ? 0 : 90;
          }
        } else if (frame.$1 == 'return' && frame.$2 != null) {
          r.setPaused(false);
          if (frame.$2 == 4) {
            for (var i = 0; i < 360; i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          }
          drive(
            r,
            stopWhen: (r) => switch (frame.$2) {
              1 => r.glide.active && r.glide.inThermal && r.player.x > 860,
              2 => r.glide.active && !r.glide.inThermal && r.player.x > 1290,
              4 =>
                r.glide.active &&
                    !r.glide.inThermal &&
                    r.player.x > 1200 &&
                    r.world.flames!.views.any(
                      (v) =>
                          v.phase == FlamePhase.active &&
                          (v.bounds.left - r.player.x).abs() < 350,
                    ),
              _ => r.player.grounded && r.player.x > 1750,
            },
          );
        } else if (frame.$1 == 'ash' && frame.$2 != null && frame.$2! >= 10) {
          r.setPaused(false);
          if (frame.$2! < 12) {
            r.world.placeAtSafeSupport(x: 750, feet: 480);
            for (var i = 0; i < (frame.$2 == 10 ? 60 : 145); i++) {
              r.step(
                PlayerInputFrame(
                  horizontal: 1,
                  jumpPressed: i == 0,
                  jumpHeld: true,
                ),
                WorldInputFrame.empty,
              );
            }
          } else if (frame.$2 == 16) {
            r.world.placeAtSafeSupport(x: 1210, feet: 480);
          } else if (frame.$2! < 14) {
            r.world.placeAtSafeSupport(x: 1310, feet: 480);
            for (var i = 0; i < (frame.$2 == 12 ? 60 : 175); i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          } else {
            r.world.placeAtSafeSupport(x: 2272, feet: 480);
            for (var i = 0; i < (frame.$2 == 14 ? 60 : 285); i++) {
              r.step(PlayerInputFrame.idle, WorldInputFrame.empty);
            }
          }
        } else if (frame.$1 == 'causeway' && frame.$2 != null) {
          if (frame.$2! >= 3) {
            r.world.setPaused(false);
            r.world.placeAtSafeSupport(x: 1975, feet: 480);
            for (
              var i = 0;
              i <
                  (frame.$2 == 3
                      ? 1
                      : frame.$2 == 4
                      ? 50
                      : 90);
              i++
            ) {
              r.world.step(PlayerInputFrame.idle);
            }
            final rock = r.world.cavern!.of(ComponentKind.crumblingLedge).first;
            expect(r.world.cavern!.collapsed(rock), frame.$2 == 5);
            if (frame.$2 == 4) {
              expect(
                r.world.cavern!.crackFraction(rock),
                inExclusiveRange(.3, 1),
              );
            }
          } else {
            r.world.placeAtSafeSupport(x: 2450, feet: 416);
            r.encounters.prepareTide(r.world);
            r.encounters.ticks = frame.$2 == 1 ? 160 : 500;
          }
        } else if (frame.$1 == 'ash' && frame.$2 != null) {
          r.world.placeAtSafeSupport(x: 560, feet: 480);
          r.world.flames!.ticks = frame.$2 == 0 ? 500 : 570;
        } else if (frame.$1 == 'threshold' && frame.$2 == 20) {
          r.sceneStarted = r.sceneDone = true;
          r.world.placeAtSafeSupport(x: 896, feet: 416);
        } else if (frame.$1 != 'companions' && frame.$2 != null) {
          final t = frame.$2!;
          r.sceneStarted = true;
          r.sceneSeconds = t;
          r.ticks = (t * 120).round();
          if (frame.$1 == 'feast' && t >= 33) {
            r.sceneDone = true;
            r.world.placeAtSafeSupport(x: 740, feet: 480);
            if (t >= 34) {
              r.setPaused(false);
              final steps = t == 34
                  ? 12
                  : t == 35
                  ? 8
                  : 43;
              for (var i = 0; i < steps; i++) {
                r.step(
                  PlayerInputFrame(
                    horizontal: t == 34 ? -1 : 1,
                    jumpPressed: t > 34 && i == 0,
                    jumpHeld: t > 34,
                  ),
                  WorldInputFrame.empty,
                );
              }
              expect(r.hasBrush, true);
              expect(r.player.grounded, t == 34);
            }
          }
        }
        final recorder = ui.PictureRecorder();
        RoundDoorScene(
          assets: controller.assets!,
          run: r,
          reducedMotion: frame.$1 == 'village' && frame.$2 == 10,
        ).paint(ui.Canvas(recorder), const ui.Size(960, 540));
        expect(controller.assets!.missingImageIds, isEmpty);
        final picture = recorder.endRecording(),
            image = await picture.toImage(960, 540),
            data = (await image.toByteData(format: ui.ImageByteFormat.png))!
                .buffer
                .asUint8List();
        expect(data.length, greaterThan(10000));
        if (dir != null) await File('$dir/${frame.$3}.png').writeAsBytes(data);
        image.dispose();
        picture.dispose();
      }
    },
  );
}
