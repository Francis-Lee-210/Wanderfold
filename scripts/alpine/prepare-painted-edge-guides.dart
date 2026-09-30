import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';

// Geometry/reference extraction only. The replacement geology is painted by
// image generation, not by this guide renderer.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('extract edge references at their actual route positions', () async {
    const root = '../../art/alpine-ascent';
    final layout = jsonDecode(
      await File('$root/painted-edges-v1/edge-layout.json').readAsString(),
    ) as List;
    final routes = jsonDecode(
      await File('$root/painted-edges-v1/route-layout.json').readAsString(),
    ) as Map;
    for (final weather in ['rain', 'snow', 'upper', 'cliff']) {
      if (Platform.environment['ALPINE_GUIDE_WEATHER'] case final String only
          when weather != only)
        continue;
      final codec = await ui.instantiateImageCodec(
        await File('$root/painted-edges-v1/guides/$weather-interior.png')
            .readAsBytes(),
      );
      final source = (await codec.getNextFrame()).image;
      codec.dispose();
      final zone =
          {'rain': 'foothills', 'snow': 'snowline'}[weather] ?? weather;
      for (final item in layout.where((e) => e['weather'] == weather)) {
        final r = (item['rect'] as List).cast<num>();
        final rect = ui.Rect.fromLTWH(
          r[0].toDouble(),
          r[1].toDouble(),
          r[2].toDouble(),
          r[3].toDouble(),
        );
        for (final annotated in [false, true]) {
          final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
          c.scale(3);
          final bank = ui.Path()
            ..moveTo(item['side'] == 'left' ? 0 : rect.width, 0);
          for (final point in item['edge'] as List) {
            bank.lineTo(
              (point[1] as num).toDouble(),
              (point[0] as num).toDouble(),
            );
          }
          bank
            ..lineTo(item['side'] == 'left' ? 0 : rect.width, rect.height)
            ..close();
          c.save();
          c.clipPath(bank);
          c.drawImageRect(
            source,
            ui.Rect.fromLTWH(
              rect.left * 3,
              rect.top * 3,
              rect.width * 3,
              rect.height * 3,
            ),
            ui.Rect.fromLTWH(0, 0, rect.width, rect.height),
            ui.Paint(),
          );
          c.restore();
          if (annotated) {
            final path = ui.Path();
            var first = true;
            for (final point in item['edge'] as List) {
              final x = (point[1] as num).toDouble(),
                  y = (point[0] as num).toDouble();
              if (first) {
                path.moveTo(x, y);
                first = false;
              } else {
                path.lineTo(x, y);
              }
            }
            c.drawPath(
              path,
              ui.Paint()
                ..color = const ui.Color(0xffff9850)
                ..style = ui.PaintingStyle.stroke
                ..strokeWidth = 1.3,
            );
            for (final deck in (routes[zone]?['decks'] ?? []) as List) {
              final y = (deck['y'] as num).toDouble() - rect.top;
              if (y < 0 || y > rect.height) continue;
              c.drawLine(
                ui.Offset((deck['left'] as num).toDouble() - rect.left, y),
                ui.Offset((deck['right'] as num).toDouble() - rect.left, y),
                ui.Paint()
                  ..color = const ui.Color(0xff38e9b0)
                  ..strokeWidth = 2,
              );
            }
          }
          final p = recorder.endRecording();
          final output = await p.toImage(
            (rect.width * 3).round(),
            (rect.height * 3).round(),
          );
          p.dispose();
          await File(
            '$root/painted-edges-v1/guides/${item['id']}${annotated ? '-guide' : '-reference'}.png',
          ).writeAsBytes(
            (await output.toByteData(format: ui.ImageByteFormat.png))!.buffer
                .asUint8List(),
          );
          output.dispose();
        }
      }
      source.dispose();
    }
  }, timeout: const Timeout(Duration(minutes: 5)));
}
