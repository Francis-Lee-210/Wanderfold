// Offline visual proposal only. This painter is deliberately not imported by gameplay.
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

import '../support/sensor_capture.dart' show loadSensorCaptureFonts;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final directory = Platform.environment['ALPINE_AVALANCHE_PREVIEW'];
  test(
    'capture the complete proposed avalanche cycle',
    () async {
      await loadSensorCaptureFonts();
      final assets = await GouacheAssets.load(root: 'assets/art/alpine');
      addTearDown(assets.dispose);
      final codec = await ui.instantiateImageCodec(
        await File(
          '../../art/alpine-ascent/proposals/avalanche-v1/avalanche-motion-v1.png',
        ).readAsBytes(),
      );
      final parts = (await codec.getNextFrame()).image;
      codec.dispose();
      addTearDown(parts.dispose);
      await Directory(directory!).create(recursive: true);
      for (var frame = 0; frame < 288; frame++) {
        final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
        paintProposal(c, assets, parts, frame / 24);
        final picture = recorder.endRecording(),
            image = await picture.toImage(960, 540);
        final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!
            .buffer
            .asUint8List();
        await File('$directory/${frame.toString().padLeft(4, '0')}.png')
            .writeAsBytes(bytes);
        image.dispose();
        picture.dispose();
      }
    },
    skip: directory == null ? 'Opt-in visual proposal capture' : false,
    timeout: const Timeout(Duration(minutes: 5)),
  );
}

void paintProposal(
  ui.Canvas c,
  GouacheAssets assets,
  ui.Image parts,
  double seconds,
) {
  const screen = ui.Rect.fromLTWH(0, 0, 960, 540);
  c.clipRect(screen);
  assets.draw(
    c,
    'snow-background',
    screen,
    filterQuality: ui.FilterQuality.high,
  );
  c.drawRect(screen, ui.Paint()..color = const ui.Color(0x40566d84));
  // The snowfield and cornice stay anchored; only the released snow moves.
  final face = ui.Path()
    ..moveTo(672, 30)
    ..lineTo(917, 540)
    ..lineTo(274, 540)
    ..lineTo(555, 70)
    ..close();
  c.save();
  c.clipPath(face);
  assets.draw(
    c,
    'snow-fill',
    const ui.Rect.fromLTWH(270, 25, 650, 520),
    filterQuality: ui.FilterQuality.high,
  );
  c.restore();
  assets.draw(
    c,
    'crag-1',
    const ui.Rect.fromLTWH(705, 35, 200, 600),
    filterQuality: ui.FilterQuality.high,
  );
  assets.draw(
    c,
    'rock-source',
    const ui.Rect.fromLTWH(265, 320, 130, 150),
    filterQuality: ui.FilterQuality.high,
  );
  assets.draw(
    c,
    'hero-idle',
    const ui.Rect.fromLTWH(308, 377, 50, 50),
    filterQuality: ui.FilterQuality.high,
  );
  void part(
    int index,
    double x,
    double y,
    double width,
    double angle,
    double opacity,
  ) {
    if (opacity <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImageRect(
      parts,
      ui.Rect.fromLTWH(index % 3 * 512.0, index ~/ 3 * 512.0, 512, 512),
      ui.Rect.fromLTWH(-width / 2, -width / 2, width, width),
      ui.Paint()
        ..filterQuality = ui.FilterQuality.high
        ..color = ui.Color.fromRGBO(255, 255, 255, opacity.clamp(0, 1)),
    );
    c.restore();
  }

  double center(double y) => 625 - (y - 80) * .43;
  final head = ((seconds - 2) / 3.1).clamp(0.0, 1.2) * 490 + 80;
  final tail = ((seconds - 6.3) / 2.7).clamp(0.0, 1.2) * 490 + 80;
  if (seconds >= 2 && tail < 540) {
    final bottom = math.min(head, 570.0),
        top = math.max(80.0, tail),
        body = ui.Path();
    final ys = <double>[];
    for (double y = top; y < bottom; y += 18) {
      ys.add(y);
    }
    ys.add(bottom);
    double radius(double y) =>
        24 + (y - 80) * .16 + math.sin(y * .035 - seconds * 7) * 6;
    body.moveTo(center(top) - radius(top), top);
    for (final y in ys) {
      body.lineTo(center(y) - radius(y), y);
    }
    for (final y in ys.reversed) {
      body.lineTo(
        center(y) + radius(y) + math.sin(y * .09 + seconds * 9) * 8,
        y + math.sin(y * .05) * 5,
      );
    }
    body.close();
    c.save();
    c.clipPath(body);
    c.drawRect(screen, ui.Paint()..color = const ui.Color(0xffd6e4f0));
    for (var row = -2; row < 5; row++) {
      final y = row * 200 + (seconds * 185) % 200;
      assets.draw(
        c,
        'snow-fill',
        ui.Rect.fromLTWH(310, y, 430, 210),
        filterQuality: ui.FilterQuality.high,
      );
    }
    c.restore();
    // Fresh, differently sized lobes continually join the front, then tumble
    // through the body. Their rotation/scale/phase never move in lockstep.
    for (var i = 0; i < 42; i++) {
      final born = 2 + i * .105, age = seconds - born;
      if (age < 0 || age > 3.4) continue;
      final progress = age / 3.4, y = 80 + progress * 505;
      final lateral = math.sin(i * 2.4) * (.18 + progress * .82);
      final x = center(y) + lateral * (28 + progress * 57);
      final width = 55 + progress * 115 + (i % 3) * 12;
      final alpha = (math.min(1, age * 8) * math.min(1, (3.4 - age) * 4)).clamp(
        0.0,
        1.0,
      );
      part(i % 3, x, y, width, math.sin(age * 3 + i) * .22, alpha * .94);
      part(
        3 + (i % 2) * 2,
        x + (i.isEven ? -1 : 1) * width * .3,
        y - 25,
        width * 1.2,
        math.sin(i.toDouble()) * .3,
        alpha * .34,
      );
    }
    for (var i = 0; i < 30; i++) {
      final age = seconds - 2 - i * .14;
      if (age < 0 || age > 4) continue;
      final y = 80 + age * 150,
          x = center(y) + math.sin(i * 4.3) * (25 + age * 15);
      part(
        4,
        x,
        y,
        22 + i % 4 * 9,
        age * 1.7 + i,
        math.min(1, age * 3) * math.min(1, (4 - age) * 2),
      );
    }
  }
  // Fracture warning comes from the cornice, before any downward flow.
  assets.draw(
    c,
    'snow-flat',
    const ui.Rect.fromLTWH(537, 54, 159, 32),
    filterQuality: ui.FilterQuality.high,
  );
  if (seconds < 2) {
    c.drawPath(
      ui.Path()
        ..moveTo(563, 65)
        ..lineTo(585, 69)
        ..lineTo(601, 66)
        ..lineTo(627, 72)
        ..lineTo(650, 68),
      ui.Paint()
        ..color = ui.Color.fromRGBO(49, 71, 92, .25 + .55 * seconds / 2)
        ..style = ui.PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );
    for (var i = 0; i < 6; i++) {
      part(4, 562 + i * 18.0, 80 + (seconds * 16 + i * 7) % 32, 15, 0, .5);
    }
  }
  c.drawRRect(
    ui.RRect.fromRectAndRadius(
      const ui.Rect.fromLTWH(20, 20, 328, 101),
      const ui.Radius.circular(12),
    ),
    ui.Paint()..color = const ui.Color(0xdc263440),
  );
  final label = seconds < 2
      ? '01  Cornice warning'
      : seconds < 5
      ? '02  Continuous release'
      : seconds < 8
      ? '03  Rolling front and powder'
      : '04  Tail clears · safe crossing';
  final text = TextPainter(
    text: TextSpan(
      text:
          'AVALANCHE · MOTION PROPOSAL\n$label\n12-second loop · not yet in gameplay',
      style: const TextStyle(
        color: ui.Color(0xfff2eee1),
        fontSize: 15,
        height: 1.65,
        fontFamily: 'Roboto',
      ),
    ),
    textDirection: ui.TextDirection.ltr,
  )..layout(maxWidth: 304);
  text.paint(c, const ui.Offset(34, 30));
  text.dispose();
}
