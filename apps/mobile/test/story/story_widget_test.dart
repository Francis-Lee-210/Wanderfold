import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/story/story_catalogue.dart';
import 'package:journalocracy_mobile/story/story_playback_controller.dart';
import 'package:journalocracy_mobile/story/story_player_page.dart';

import 'story_test.dart' show tinyImage;

void main() {
  late StoryCatalogue catalogue;
  setUpAll(() async {
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK'];
    if (sdk != null) {
      for (final entry in {
        'Roboto': '$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf',
        'MaterialIcons':
            '$sdk/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
        'Georgia': '/System/Library/Fonts/Supplemental/Georgia.ttf',
      }.entries) {
        final file = File(entry.value);
        if (!await file.exists()) continue;
        await (FontLoader(
          entry.key,
        )..addFont(file.readAsBytes().then(ByteData.sublistView))).load();
      }
    }
    catalogue = StoryCatalogue.decode(
      await File('assets/art/story-cg/catalogue.json').readAsString(),
    );
  });
  testWidgets(
    'manual reading reaches independent shot, transcript pauses and lifecycle never auto-resumes',
    (tester) async {
      final c = StoryPlaybackController(
        catalogue.sequences.first,
        paused: true,
        loadImage: tinyImage,
      );
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(
        MaterialApp(
          theme: paperTheme(),
          home: StoryPlayerPage(controller: c),
        ),
      );
      await tester.pump();
      expect(c.position.panel, -1);
      await tester.tap(find.byTooltip('Next panel'));
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump();
      expect(c.position.panel, 0);
      expect(c.transition, 1);
      await tester.tap(find.byTooltip('Read transcript'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));
      expect(find.textContaining('A takeaway coffee'), findsOneWidget);
      expect(c.paused, isTrue);
      await tester.tap(find.text('Close transcript'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));
      await c.play();
      await tester.pump(const Duration(milliseconds: 50));
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      expect(c.paused, isTrue);
      final elapsed = c.elapsed;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(seconds: 2));
      expect(c.paused, isTrue);
      expect(c.elapsed, elapsed);
      await tester.pumpWidget(const SizedBox.shrink());
      expect(c.decodedBytes, 0);
    },
  );
  testWidgets(
    'missing image keeps a retry and explicit skip, never an automatic outcome',
    (tester) async {
      final c = StoryPlaybackController(
        catalogue.sequences.first,
        loadImage: (_) => throw const FormatException('broken'),
      );
      await tester.pumpWidget(
        MaterialApp(
          theme: paperTheme(),
          home: StoryPlayerPage(controller: c),
        ),
      );
      await tester.pump();
      expect(find.text('Retry page'), findsOneWidget);
      expect(find.text('Skip story'), findsOneWidget);
      expect(c.paused, isTrue);
      expect(c.finished, isFalse);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
  testWidgets(
    'production artwork and controls fit four phone ratios with safe insets and large text',
    (tester) async {
      final output = Platform.environment['STORY_CAPTURE_DIR'];
      final shots = [
        (0, 0, 'campus-page'),
        (0, 3, 'lecture-shot'),
        (1, 7, 'book-opening'),
        (2, 3, 'cyan-pigment'),
        (3, 2, 'white-snowflake'),
        (3, 3, 'white-pigment'),
        (4, 2, 'full-palette'),
        (5, 6, 'final-spread'),
      ];
      for (final ratio in [16 / 9, 19.5 / 9, 20 / 9, 21 / 9]) {
        final size = Size(1080, 1080 / ratio);
        await tester.binding.setSurfaceSize(size);
        for (final (story, step, name) in shots) {
          final c = StoryPlaybackController(
            catalogue.sequences[story],
            step: step,
            paused: true,
            loadImage: output == null
                ? tinyImage
                : (path) async {
                    final bytes = await File(path).readAsBytes();
                    final codec = await ui.instantiateImageCodec(
                      bytes,
                      targetWidth: 1920,
                      allowUpscaling: false,
                    );
                    try {
                      return (await codec.getNextFrame()).image;
                    } finally {
                      codec.dispose();
                    }
                  },
          );
          await tester.runAsync(c.initialize);
          final key = GlobalKey();
          await tester.pumpWidget(
            MaterialApp(
              theme: paperTheme(),
              home: MediaQuery(
                data: MediaQueryData(
                  size: size,
                  padding: const EdgeInsets.fromLTRB(40, 0, 40, 20),
                  textScaler: TextScaler.linear(1.5),
                ),
                child: RepaintBoundary(
                  key: key,
                  child: StoryPlayerPage(controller: c, replay: true),
                ),
              ),
            ),
          );
          await tester.pump();
          await tester.pump(const Duration(milliseconds: 50));
          expect(tester.takeException(), isNull, reason: '$name at $ratio');
          expect(c.decodedBytes, lessThan(48 * 1024 * 1024));
          if (output != null) {
            final boundary =
                key.currentContext!.findRenderObject()!
                    as RenderRepaintBoundary;
            await tester.runAsync(() async {
              final image = await boundary.toImage(pixelRatio: 1);
              final bytes = await image.toByteData(
                format: ui.ImageByteFormat.png,
              );
              image.dispose();
              final file = File(
                '$output/${(ratio * 9).toStringAsFixed(1)}-9-$name.png',
              );
              await file.parent.create(recursive: true);
              await file.writeAsBytes(bytes!.buffer.asUint8List());
            });
          }
          await tester.pumpWidget(const SizedBox.shrink());
        }
      }
      await tester.binding.setSurfaceSize(null);
    },
  );
}
