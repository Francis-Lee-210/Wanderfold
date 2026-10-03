import 'package:flutter/services.dart';
import 'package:journalocracy_mobile/presentation/pasture_preview.dart';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/preferences/controls_page.dart';
import 'package:journalocracy_mobile/preferences/preferences_controller.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';
import 'package:journalocracy_mobile/gameplay/control_layout.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import 'preferences_test.dart' show MemoryPreferencesStorage;
import '../support/visual_capture.dart';

void main() {
  testWidgets(
    'landscape editor uses inline inspectors and an outlined Back across its full frame',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final controller = PreferencesController(
        storage: () async => MemoryPreferencesStorage(),
      );
      addTearDown(controller.dispose);
      await controller.load();
      final boundary = GlobalKey();
      if (captureWanderfold) await loadCaptureFonts(tester);
      await tester.pumpWidget(
        MaterialApp(
          theme: paperTheme(),
          home: MediaQuery(
            data: const MediaQueryData(
              size: Size(844, 390),
              padding: EdgeInsets.fromLTRB(44, 0, 44, 20),
            ),
            child: RepaintBoundary(
              key: boundary,
              child: ControlsPage(controller: controller),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(Slider), findsNWidgets(4));
      expect(find.widgetWithText(OutlinedButton, 'Back'), findsOneWidget);
      expect(find.byKey(const ValueKey('joystick-adjustments')), findsNothing);
      final action = tester.getCenter(
        find.byKey(const ValueKey('action-position')),
      );
      for (final slider in find.byType(Slider).evaluate()) {
        expect(
          tester.getRect(find.byWidget(slider.widget)).contains(action),
          isFalse,
        );
      }
      expect(tester.takeException(), isNull);
      if (captureWanderfold) {
        for (
          var i = 0;
          i < 50 &&
              find
                  .byWidgetPredicate(
                    (w) =>
                        w is CustomPaint && w.painter is PasturePreviewPainter,
                  )
                  .evaluate()
                  .isEmpty;
          i++
        ) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 100)),
          );
          await tester.pump();
        }
        await captureWidget(tester, boundary, 'controls-844-feedback');
      }
    },
  );
  test('the complete action target is clamped in either half without rewriting saved placement', () {
    for (final mirrored in [false, true]) {
      const size = Size(480, 204);
      final p = PlayerPreferences(
        mirrorControls: mirrored,
        actionDiameter: 128,
        actionX: 1,
        actionY: 1,
      );
      final layout = ControlLayout(size, p);
      expect(layout.actionRegion.contains(layout.actionRect.topLeft), isTrue);
      expect(
        layout.actionRect.right,
        lessThanOrEqualTo(layout.actionRegion.right),
      );
      expect(layout.actionRect.bottom, lessThanOrEqualTo(size.height));
      expect(p.actionX, 1);
      final moved = ControlLayout(
        size,
        layout.placedAt(const Offset(-100, -100)),
      );
      expect(
        moved.actionRect.left,
        greaterThanOrEqualTo(moved.actionRegion.left),
      );
      expect(moved.actionRect.top, greaterThanOrEqualTo(0));
    }
  });
  testWidgets(
    'local edits, Undo, failed Save, retry and dirty Back preserve the transaction',
    (tester) async {
      final semantics = tester.ensureSemantics();
      try {
        final store = MemoryPreferencesStorage();
        final controller = PreferencesController(storage: () async => store);
        addTearDown(controller.dispose);
        await controller.load();
        await tester.pumpWidget(
          MaterialApp(
            theme: paperTheme(),
            home: Builder(
              builder: (context) => FilledButton(
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute<void>(
                    builder: (_) => ControlsPage(controller: controller),
                  ),
                ),
                child: const Text('Open controls'),
              ),
            ),
          ),
        );
        await tester.tap(find.text('Open controls'));
        await tester.pumpAndSettle();
        expect(find.bySemanticsLabel('Movement joystick'), findsNothing);
        expect(find.bySemanticsLabel('JUMP'), findsNothing);
        expect(find.bySemanticsLabel('Action position'), findsOneWidget);
        await tester.tap(find.text('Swap control sides'));
        await tester.pumpAndSettle();
        expect(store.writes, isEmpty);
        await tester.tap(find.text('Undo'));
        await tester.pump();
        expect(
          tester
              .widget<FilterChip>(
                find.widgetWithText(FilterChip, 'Swap control sides'),
              )
              .selected,
          isFalse,
        );
        await tester.tap(find.text('Tap to hold'));
        await tester.pumpAndSettle();
        store.failWrite = true;
        await tester.tap(find.text('Save'));
        await tester.pumpAndSettle();
        expect(controller.value.tapToHold, isFalse);
        expect(
          find.textContaining('Controls could not be saved.'),
          findsOneWidget,
        );
        store.failWrite = false;
        await tester.tap(find.text('Save'));
        await tester.pumpAndSettle();
        expect(store.value.tapToHold, isTrue);
        await tester.tap(find.text('Swap control sides'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Back'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Keep editing'));
        await tester.pumpAndSettle();
        expect(find.byType(ControlsPage), findsOneWidget);
        await tester.tap(find.text('Back'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Discard and leave'));
        await tester.pumpAndSettle();
        expect(find.byType(ControlsPage), findsNothing);
        expect(store.value.mirrorControls, isFalse);
        expect(tester.takeException(), isNull);
      } finally {
        semantics.dispose();
      }
    },
  );
  for (final scale in [1.0, 2.0]) {
    testWidgets(
      'small safe-area Controls retains footer at text scale $scale',
      (tester) async {
        tester.view.physicalSize = const Size(568, 320);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final controller = PreferencesController(
          storage: () async => MemoryPreferencesStorage(),
        );
        addTearDown(controller.dispose);
        await controller.load();
        rootBundle.clear();
        final boundary = GlobalKey();
        if (captureWanderfold) await loadCaptureFonts(tester);
        await tester.pumpWidget(
          MaterialApp(
            theme: paperTheme(),
            home: MediaQuery(
              data: MediaQueryData(
                size: const Size(568, 320),
                padding: const EdgeInsets.fromLTRB(44, 0, 44, 20),
                textScaler: TextScaler.linear(scale),
              ),
              child: RepaintBoundary(
                key: boundary,
                child: ControlsPage(controller: controller),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        for (final label in ['Save', 'Undo', 'Back']) {
          final rect = tester.getRect(find.text(label));
          expect(rect.bottom, lessThanOrEqualTo(300));
          expect(rect.left, greaterThanOrEqualTo(44));
          expect(rect.right, lessThanOrEqualTo(524));
        }
        final position = tester.getCenter(
          find.byKey(const ValueKey('action-position')),
        );
        final button = tester.getRect(
          find.byKey(const ValueKey('action-adjustments')),
        );
        expect(button.contains(position), isFalse);
        await tester.tap(find.byKey(const ValueKey('joystick-adjustments')));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.byKey(const ValueKey('joystick-size')));
        tester
            .widget<Slider>(find.byKey(const ValueKey('joystick-size')))
            .onChanged!(144);
        await tester.pump();
        await tester.ensureVisible(
          find.byKey(const ValueKey('joystick-opacity')),
        );
        tester
            .widget<Slider>(find.byKey(const ValueKey('joystick-opacity')))
            .onChanged!(.4);
        await tester.pump();
        expect(controller.value.joystickDiameter, 96);
        await tester.tap(find.text('Back to preview'));
        await tester.pumpAndSettle();
        await tester.drag(
          find.byKey(const ValueKey('action-position')),
          const Offset(-30, -10),
        );
        await tester.pump();
        expect(
          tester.getCenter(find.byKey(const ValueKey('action-position'))),
          isNot(position),
        );
        expect(tester.takeException(), isNull);
        if (captureWanderfold) {
          for (var i = 0; i < 50; i++) {
            await tester.runAsync(
              () => Future<void>.delayed(const Duration(milliseconds: 100)),
            );
            await tester.pump();
            if (find
                .byWidgetPredicate(
                  (w) => w is CustomPaint && w.painter is PasturePreviewPainter,
                )
                .evaluate()
                .isNotEmpty) {
              break;
            }
          }
          expect(
            find.byWidgetPredicate(
              (w) => w is CustomPaint && w.painter is PasturePreviewPainter,
            ),
            findsOneWidget,
          );
          await captureWidget(
            tester,
            boundary,
            'controls-568-${scale.toInt()}x',
          );
        }
      },
    );
  }
}
