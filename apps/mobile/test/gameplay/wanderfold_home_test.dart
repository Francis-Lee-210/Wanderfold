import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/presentation/wanderfold_home_scene.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';

import '../support/visual_capture.dart';

void main() {
  for (final size in [const Size(844, 390), const Size(568, 320)]) {
    for (final scale in [1.0, 2.0]) {
      testWidgets(
        'Home fits $size at text scale $scale with four usable entries',
        (tester) async {
          tester.view.physicalSize = size;
          tester.view.devicePixelRatio = 1;
          addTearDown(tester.view.reset);
          rootBundle.clear();
          final boundary = GlobalKey();
          var opened = 0;
          final capture = captureWanderfold;
          if (capture) await loadCaptureFonts(tester);
          await tester.pumpWidget(
            MaterialApp(
              theme: paperTheme(),
              home: MediaQuery(
                data: MediaQueryData(
                  size: size,
                  textScaler: TextScaler.linear(scale),
                  padding: const EdgeInsets.fromLTRB(44, 0, 44, 20),
                ),
                child: RepaintBoundary(
                  key: boundary,
                  child: WanderfoldHomeScene(
                    entries: [
                      HomeEntry(
                        'Play official levels',
                        Icons.auto_stories_outlined,
                        () => opened++,
                      ),
                      HomeEntry(
                        'Workshop',
                        Icons.explore_outlined,
                        () => opened++,
                      ),
                      HomeEntry('Settings', Icons.tune, () => opened++),
                      HomeEntry('More', Icons.more_horiz, () => opened++),
                    ],
                  ),
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();
          expect(find.byType(Scrollable), findsNothing);
          for (final button in find.byType(BotanicalMenuButton).evaluate()) {
            final rect = tester.getRect(find.byWidget(button.widget));
            expect(rect.height, greaterThanOrEqualTo(44));
            expect(rect.top, greaterThanOrEqualTo(0));
            expect(rect.bottom, lessThanOrEqualTo(size.height - 20));
            expect(rect.right, lessThanOrEqualTo(size.width - 44));
          }
          await tester.tap(find.text('Settings'));
          expect(opened, 1);
          expect(tester.takeException(), isNull);
          if (capture) {
            await tester.runAsync(() async {
              await Future<void>.delayed(const Duration(milliseconds: 100));
            });
            for (var i = 0; i < 30; i++) {
              await tester.pump();
              if (find
                  .byWidgetPredicate(
                    (w) =>
                        w is CustomPaint && w.painter is HomeTravellerPainter,
                  )
                  .evaluate()
                  .isNotEmpty) {
                break;
              }
              await tester.runAsync(
                () => Future<void>.delayed(const Duration(milliseconds: 100)),
              );
            }
            expect(
              find.byWidgetPredicate(
                (w) => w is CustomPaint && w.painter is HomeTravellerPainter,
              ),
              findsOneWidget,
            );
            await tester.pump();
            await captureWidget(
              tester,
              boundary,
              'home-${size.width.toInt()}-${scale.toInt()}x',
            );
          }
        },
      );
    }
  }
}
