import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_replay.dart';
import 'package:journalocracy_mobile/gameplay/station_page.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import 'pressure_station_test.dart' show pressureLevel;

void main() {
  testWidgets(
    'pressure station captures, adjusts, balances and keeps through its controls',
    (tester) async {
      tester.view.physicalSize = const Size(1100, 1000);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final level = pressureLevel();
      final clips = <String, WorldInputReplay>{};
      var confirmed = false;
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) {
              return Scaffold(
                body: TextButton(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<bool>(
                        builder: (_) => StationPage(
                          level: level,
                          ids: const ['pressure-island'],
                          replays: clips,
                          onConfirmed: (controller) {
                            confirmed = true;
                            expect(
                              controller.usage
                                  .completed(attempts: 1, durationMs: 1)
                                  .world[ChannelSource.pressure],
                              [WorldInputOrigin.equivalent],
                            );
                          },
                        ),
                      ),
                    );
                  },
                  child: const Text('Open station'),
                ),
              );
            },
          ),
        ),
      );
      await tester.tap(find.text('Open station'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));

      FilledButton button(String label) =>
          tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));
      Future<void> tap(String label) async {
        final target = label == 'Stop input'
            ? find.byTooltip(label)
            : find.text(label);
        await tester.ensureVisible(target);
        await tester.tap(target);
        await tester.pump();
      }

      expect(button('Use this sample').onPressed, isNull);
      expect(button('Keep result & play').onPressed, isNull);
      await tap('Start input');
      expect(button('Use this sample').onPressed, isNotNull);
      await tap('Use this sample');
      expect(
        find.textContaining('Captured environment 0 · equivalent'),
        findsOneWidget,
      );
      expect(find.textContaining('Collection stopped.'), findsOneWidget);
      expect(find.text('Equivalent controls · 0 on'), findsNothing);
      expect(find.text('Ballast 0'), findsOneWidget);
      final ballast = find.byKey(const ValueKey('pressure-ballast'));
      await tester.ensureVisible(ballast);
      final rect = tester.getRect(ballast);
      await tester.tapAt(rect.center);
      for (var frame = 0; frame < 40; frame++) {
        await tester.pump(const Duration(milliseconds: 17));
      }
      expect(tester.widget<Slider>(ballast).value, lessThan(0));
      expect(level.mechanisms!.view('pressure-island').y, 640);
      await tap('Balance');
      expect(tester.widget<Slider>(ballast).value, 0);
      await tap('Sample again');
      expect(find.textContaining('Captured environment'), findsNothing);
      expect(ballast, findsNothing);
      expect(button('Keep result & play').onPressed, isNull);
      await tap('Use this sample');
      await tester.ensureVisible(ballast);
      await tester.tapAt(tester.getRect(ballast).center);
      for (var frame = 0; frame < 40; frame++) {
        await tester.pump(const Duration(milliseconds: 17));
      }
      await tap('Balance');
      await tap('Stop input');
      expect(tester.widget<Slider>(ballast).onChanged, isNull);
      expect(button('Keep result & play').onPressed, isNotNull);
      await tap('Keep result & play');
      for (var frame = 0; frame < 5; frame++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(confirmed, true);
      expect(
        find.text('The station changed. Start again before keeping a result.'),
        findsNothing,
      );
      expect(find.textContaining('Control · '), findsNothing);
      expect(level.mechanisms!.view('pressure-island').y, lessThan(640));
      expect(clips['pressure-island']!.recordedOrigins, {
        WorldInputOrigin.equivalent,
      });
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}
