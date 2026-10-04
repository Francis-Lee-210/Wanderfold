import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'sectioned_run_test.dart' as fixture;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('standing phone view shows roof colonies without a lamp or a jump', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
    for (final section in [1, 2]) {
      final run = SectionedRun(stage)..inspectSection(section);
      final colony = run.world.cavern!.swarms.first.entity;
      run.world.placeAtSafeSupport(x: colony.x * 32.0, feet: 768);
      run.world.cavern!.lampSeconds = 0;
      for (final inspection in [false, true]) {
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
          inspectionLighting: inspection,
        ).paint(ui.Canvas(recorder), const ui.Size(844, 390));
        final picture = recorder.endRecording();
        final image = await picture.toImage(844, 390);
        if (!inspection) {
          final rgba = (await image.toByteData())!;
          var glowPixels = 0;
          // Below the HUD and above the hero: bright teal larvae must remain
          // visible in the normal, unlit standing view on a wide phone.
          for (var y = 55; y < 135; y++) {
            for (var x = 80; x < 764; x++) {
              final at = (y * 844 + x) * 4;
              final r = rgba.getUint8(at),
                  g = rgba.getUint8(at + 1),
                  b = rgba.getUint8(at + 2);
              if (r > 60 && g > 100 && b > 100 && g > r * 1.15) glowPixels++;
            }
          }
          expect(
            glowPixels,
            greaterThan(30),
            reason: 'Standing colonies in section $section',
          );
        }
        if (evidence != null) {
          await Directory(evidence).create(recursive: true);
          final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
          await File(
            '$evidence/standing-phone-$section-${inspection ? "inspection" : "dark"}.png',
          ).writeAsBytes(png.buffer.asUint8List());
        }
        image.dispose();
        picture.dispose();
      }
    }
  });
  test('ordinary jump lands directly in idle without a landing pose', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final run = SectionedRun(await fixture.load())..inspectSection(1);
    run.world.placeAtSafeSupport(x: 600, feet: 768);
    run.setPaused(false);
    final scene = GouacheScene(assets: assets, world: run.world, run: run);
    var airborne = false, landed = false;
    for (var i = 0; i < 160; i++) {
      run.step(
        PlayerInputFrame(jumpPressed: i == 0, jumpHeld: i < 35),
        fixture.signal(run.ticks + 1),
      );
      expect(run.landingSeconds, 0);
      expect(scene.heroPose, isNot('hero-7'));
      if (!run.player.grounded) airborne = true;
      if (airborne && run.player.grounded) landed = true;
    }
    expect(airborne, true);
    expect(landed, true);
    expect(scene.heroPose, 'hero-0');
  });
  test('slide jump uses rise, fall and the atlas landing pose without locking movement', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final run = SectionedRun(await fixture.legacyStage())..inspectSection(13);
    final arch = run.world.cavern!.of(ComponentKind.lowArch).first;
    run.world.placeAtSafeSupport(x: (arch.x - 1) * 32.0, feet: 768);
    run.setPaused(false);
    void step({bool jump = false, bool held = false, int tilt = 800}) =>
        run.step(
          PlayerInputFrame(horizontal: 1, jumpPressed: jump, jumpHeld: held),
          fixture.signal(run.ticks + 1, tilt: tilt),
        );
    step(tilt: 0);
    for (var i = 0; i < 125; i++) {
      step();
    }
    final scene = GouacheScene(assets: assets, world: run.world, run: run);
    expect(run.world.cavern!.sliding, true);
    expect(scene.heroPose, 'hero-9');
    step(jump: true, held: true);
    expect(run.world.player.grounded, false);
    expect(scene.heroPose, 'hero-5');
    var sawFall = false, sawLanding = false;
    for (var i = 0; i < 180; i++) {
      step(held: i < 35);
      if (!run.player.grounded && run.player.velocityY > 0) {
        expect(scene.heroPose, 'hero-6');
        sawFall = true;
      }
      if (run.landingSeconds > 0) {
        expect(scene.heroPose, 'hero-7');
        sawLanding = true;
        break;
      }
    }
    expect(sawFall, true);
    expect(sawLanding, true);
    final landingAt = run.player.x;
    for (var i = 0; i < 20; i++) {
      step(tilt: 0);
    }
    expect(run.landingSeconds, 0);
    expect(run.player.x, greaterThan(landingAt));
    expect(scene.heroPose, isNot('hero-7'));
  });
  test(
    'walking renders eight anchored poses and reduced motion steadies the lamp',
    () async {
      final assets = await GouacheAssets.load(chapterCues: true);
      addTearDown(assets.dispose);
      final run = SectionedRun(await fixture.load())..inspectSection(1);
      run.world.placeAtSafeSupport(x: 600, feet: 768);
      run.setPaused(false);
      for (var i = 0; i < 10; i++) {
        run.step(
          const PlayerInputFrame(horizontal: 1),
          fixture.signal(run.ticks + 1),
        );
      }
      expect(run.world.player.grounded, true);
      expect(run.walkDistance, greaterThan(0));
      final travelled = run.walkDistance;
      run.setPaused(true);
      run.step(
        const PlayerInputFrame(horizontal: 1),
        fixture.signal(run.ticks + 1),
      );
      expect(run.walkDistance, travelled);
      run.world.cavern!.lampSeconds = 2;
      Future<ui.Image> render(
        double distance, {
        bool steady = false,
        bool inspection = false,
      }) async {
        run.walkDistance = distance;
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
          reducedMotion: steady,
          inspectionLighting: inspection,
        ).paint(ui.Canvas(recorder), const ui.Size(800, 450));
        final picture = recorder.endRecording();
        final image = await picture.toImage(800, 450);
        picture.dispose();
        return image;
      }

      Future<double> lightDifference(bool steady) async {
        final a = await render(14, steady: steady),
            b = await render(42, steady: steady);
        final aa = (await a.toByteData())!, bb = (await b.toByteData())!;
        var total = 0;
        for (var y = 195; y < 335; y++) {
          for (var x = 370; x < 475; x++) {
            for (var ch = 0; ch < 3; ch++) {
              total +=
                  (aa.getUint8((y * 800 + x) * 4 + ch) -
                          bb.getUint8((y * 800 + x) * 4 + ch))
                      .abs();
            }
          }
        }
        a.dispose();
        b.dispose();
        return total / (140 * 105 * 3);
      }

      expect(await lightDifference(false), greaterThan(.1));
      expect(await lightDifference(true), lessThan(.01));
      Future<double> poseBoundaryDifference(bool steady) async {
        final a = await render(27.9, steady: steady, inspection: true),
            b = await render(28.1, steady: steady, inspection: true);
        final aa = (await a.toByteData())!, bb = (await b.toByteData())!;
        var total = 0;
        for (var y = 245; y < 305; y++) {
          for (var x = 255; x < 310; x++) {
            for (var ch = 0; ch < 3; ch++) {
              total +=
                  (aa.getUint8((y * 800 + x) * 4 + ch) -
                          bb.getUint8((y * 800 + x) * 4 + ch))
                      .abs();
            }
          }
        }
        a.dispose();
        b.dispose();
        return total / (60 * 55 * 3);
      }

      final sharpChange = await poseBoundaryDifference(true);
      expect(sharpChange, greaterThan(.1));
      expect(
        await poseBoundaryDifference(false),
        lessThan(sharpChange * .15),
        reason: 'Crossing a frame boundary should not visibly pop the legs.',
      );
      final sheet = ui.PictureRecorder(), board = ui.Canvas(sheet);
      final silhouettes = <String>{};
      for (var i = 0; i < 8; i++) {
        final frame = await render(i * 14 + 1, steady: true, inspection: true);
        final pixels = (await frame.toByteData())!;
        final signature = <int>[];
        for (var y = 245; y < 305; y++) {
          for (var x = 255; x < 310; x++) {
            signature.add(pixels.getUint32((y * 800 + x) * 4));
          }
        }
        silhouettes.add(signature.join(','));
        board.drawImageRect(
          frame,
          const ui.Rect.fromLTWH(245, 230, 80, 90),
          ui.Rect.fromLTWH((i % 4) * 240, (i ~/ 4) * 270, 240, 270),
          ui.Paint(),
        );
        frame.dispose();
      }
      expect(
        silhouettes,
        hasLength(8),
        reason: 'Every intermediate pose must be used.',
      );
      final picture = sheet.endRecording(),
          image = await picture.toImage(960, 540);
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      if (evidence != null) {
        await Directory(evidence).create(recursive: true);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
        await File('$evidence/walking-eight-poses.png')
            .writeAsBytes(bytes.buffer.asUint8List());
      }
      image.dispose();
      picture.dispose();
    },
  );
  test('headlamp reveals terrain below the floor and inspection removes the dark mask', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final run = SectionedRun(await fixture.load())..inspectSection(1);
    run.world.placeAtSafeSupport(x: 600, feet: 768);
    Future<(double, double)> sample({
      required bool lamp,
      bool inspection = false,
    }) async {
      run.world.cavern!.lampSeconds = lamp ? 6 : 0;
      final recorder = ui.PictureRecorder();
      final scene = GouacheScene(
        assets: assets,
        world: run.world,
        run: run,
        inspectionLighting: inspection,
      );
      scene.paint(ui.Canvas(recorder), const ui.Size(800, 450));
      final picture = recorder.endRecording(),
          image = await picture.toImage(800, 450);
      final pixels = (await image.toByteData())!;
      double brightness(ui.Offset world) {
        final x = (world.dx - scene.view.left).round(),
            y = (world.dy - scene.view.top).round();
        var total = 0;
        for (var yy = y - 2; yy <= y + 2; yy++) {
          for (var xx = x - 2; xx <= x + 2; xx++) {
            for (var channel = 0; channel < 3; channel++) {
              total += pixels.getUint8((yy * 800 + xx) * 4 + channel);
            }
          }
        }
        return total / 75;
      }

      final values = (
        brightness(const ui.Offset(710, 775)),
        brightness(const ui.Offset(1100, 790)),
      );
      image.dispose();
      picture.dispose();
      return values;
    }

    final dark = await sample(lamp: false),
        lit = await sample(lamp: true),
        full = await sample(lamp: false, inspection: true);
    expect(
      dark.$2,
      lessThan(6),
      reason: 'Unlit distant rock should remain almost black.',
    );
    expect(
      lit.$2,
      lessThan(6),
      reason: 'The short headlamp must not reveal distant rock.',
    );
    expect(
      lit.$1,
      greaterThan(dark.$1 + 10),
      reason: 'The complete cone reaches below solid terrain, not only its top edge.',
    );
    expect(
      full.$2,
      greaterThan(dark.$2 + 10),
      reason: 'Distant terrain is visible without a sound pulse in inspection mode.',
    );
  });
  test('voyage renders distinct corridor, reveal, hall, waterfall, exit and dock frames', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    final run = SectionedRun(stage)
      ..restore(await fixture.rest(stage, 3, scenic: 0))
      ..setPaused(false);
    final sheet = ui.PictureRecorder(), reduced = ui.PictureRecorder();
    final canvas = ui.Canvas(reduced);
    // Draw from the actual fixed-step ferry trajectory at each story beat.
    final board = ui.Canvas(sheet);
    var panel = 0;
    for (final seconds in [0, 24, 48, 76, 106, 120]) {
      while (run.scenicStorySeconds < seconds &&
          run.ferryPhase == FerryPhase.cruise) {
        run.step(PlayerInputFrame.idle, fixture.signal(run.ticks + 1));
      }
      board.save();
      board.translate((panel % 2) * 600.0, (panel ~/ 2) * 300.0);
      GouacheScene(
        assets: assets,
        world: run.world,
        run: run,
        time: run.elapsedSeconds,
      ).paint(board, const ui.Size(600, 300));
      board.restore();
      panel++;
      // Every beat must also work with reduced motion and a phone-shaped view.
      GouacheScene(
        assets: assets,
        world: run.world,
        run: run,
        reducedMotion: true,
      ).paint(canvas, const ui.Size(844, 320));
    }
    final picture = sheet.endRecording(),
        image = await picture.toImage(1200, 900);
    final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
    if (evidence != null) {
      await Directory(evidence).create(recursive: true);
      final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      await File('$evidence/voyage-storyboard.png')
          .writeAsBytes(bytes.buffer.asUint8List());
    }
    image.dispose();
    picture.dispose();
    reduced.endRecording().dispose();
    expect(run.ferryPhase, FerryPhase.shore);
    expect(run.completed, false);
  });
  test('terrain texture remains at the same world position across a camera tile boundary', () async {
    final assets = await GouacheAssets.load(chapterCues: true);
    addTearDown(assets.dispose);
    final stage = await fixture.load();
    for (final section in [0, 1]) {
      final run = SectionedRun(stage)..inspectSection(section);
      Future<ui.Image> render(double x) async {
        run.world.placeAtSafeSupport(x: x, feet: 768);
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
        ).paint(ui.Canvas(recorder), const ui.Size(800, 450));
        final picture = recorder.endRecording();
        final image = await picture.toImage(800, 450);
        picture.dispose();
        return image;
      }

      final a = await render(1700), b = await render(1732);
      final aa = (await a.toByteData())!, bb = (await b.toByteData())!;
      var difference = 0;
      for (var y = 365; y < 420; y++) {
        for (var x = 350; x < 410; x++) {
          for (var c = 0; c < 3; c++) {
            difference +=
                (aa.getUint8((y * 800 + x) * 4 + c) -
                        bb.getUint8((y * 800 + x - 32) * 4 + c))
                    .abs();
          }
        }
      }
      a.dispose();
      b.dispose();
      expect(
        difference / (55 * 60 * 3),
        lessThan(.1),
        reason: 'section $section',
      );
    }
  });
  test(
    'production atlases decode and render pasture, darkness, light and ferry',
    () async {
      final assets = await GouacheAssets.load(chapterCues: true);
      addTearDown(assets.dispose);
      expect(
        assets.images.length,
        23,
        reason: '20 scene masters plus 3 gouache cue sheets',
      );
      final stage = await fixture.load();
      final evidence = Platform.environment['GLOWWORM_CAPTURE_DIR'];
      for (final spec in [
        ('pasture', 0),
        ('cave', 1),
        ('unlit-cave', 1),
        ('headlamp-only', 1),
        ('hall', 3),
        ('boarding', 3),
        ('inspection', 1),
        ('ceiling-jump', 1),
        ('low-pendant', 1),
        ('mirror-crossing', 2),
        ('depths-slide-sign', 2),
        ('docked-ferry', 3),
      ]) {
        final run = SectionedRun(stage)..inspectSection(spec.$2);
        if (spec.$1 == 'pasture') {
          run.world.placeAtSafeSupport(x: 168 * 32, feet: 608);
        }
        if (spec.$1 == 'unlit-cave' || spec.$1 == 'headlamp-only') {
          run.world.placeAtSafeSupport(x: 600, feet: 768);
          run.world.cavern!.lampSeconds = spec.$1 == 'headlamp-only' ? 2 : 0;
        }
        if (spec.$1 == 'cave' || spec.$1 == 'inspection') {
          run.world.placeAtSafeSupport(x: 54 * 32, feet: 768);
          run.world.setPaused(false);
          run.world.step(
            const PlayerInputFrame(),
            worldInput: fixture.signal(1, pulse: true),
          );
        }
        if (spec.$1 == 'hall') {
          run.restore(await fixture.rest(stage, 3, scenic: 1));
        }
        if (spec.$1 == 'docked-ferry') {
          run.restore(await fixture.rest(stage, 3, scenic: 3));
        }
        if (spec.$1 == 'ceiling-jump') {
          run.world.placeAtSafeSupport(x: 54 * 32, feet: 768);
          run.world.setPaused(false);
          for (var i = 0; i < 40; i++) {
            run.world.step(
              PlayerInputFrame(jumpPressed: i == 0, jumpHeld: true),
            );
          }
        }
        if (spec.$1 == 'low-pendant') {
          run.world.placeAtSafeSupport(x: 83 * 32, feet: 768);
          run.world.setPaused(false);
          run.world.step(PlayerInputFrame.idle, worldInput: fixture.signal(1));
          for (var i = 0; i < 70; i++) {
            run.world.step(
              const PlayerInputFrame(horizontal: 1),
              worldInput: fixture.signal(run.world.ticks + 1, tilt: 900),
            );
          }
        }
        if (spec.$1 == 'mirror-crossing') {
          run.world.placeAtSafeSupport(x: 55 * 32.0, feet: 768);
          run.world.setPaused(false);
          for (var i = 0; i < 130; i++) {
            run.world.step(
              PlayerInputFrame.idle,
              worldInput: WorldInputFrame({
                ChannelSource.relativeRotation: WorldSample(
                  value: i < 20 ? 0 : -250,
                  tick: run.world.ticks + 1,
                  origin: WorldInputOrigin.synthetic,
                ),
              }),
            );
          }
        }
        if (spec.$1 == 'boarding') {
          run.ferryPhase = FerryPhase.boarding;
          run.boatX = 1440;
          run.boardingSeconds = 1.5;
        }
        if (spec.$1 == 'depths-slide-sign') {
          run.world.placeAtSafeSupport(x: 82 * 32.0, feet: 768);
          run.world.cavern!.lampSeconds = 6;
        }
        final recorder = ui.PictureRecorder();
        GouacheScene(
          assets: assets,
          world: run.world,
          run: run,
          time: 12,
          inspectionLighting: [
            'inspection',
            'ceiling-jump',
            'low-pendant',
            'mirror-crossing',
          ].contains(spec.$1),
        ).paint(ui.Canvas(recorder), const ui.Size(1200, 650));
        expect(assets.missingImageIds, isEmpty);
        final picture = recorder.endRecording(),
            image = await picture.toImage(1200, 650);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        expect(bytes!.lengthInBytes, greaterThan(30000));
        if (evidence != null) {
          await Directory(evidence).create(recursive: true);
          await File('$evidence/${spec.$1}.png')
              .writeAsBytes(bytes.buffer.asUint8List());
        }
        image.dispose();
        picture.dispose();
      }
    },
  );
}
