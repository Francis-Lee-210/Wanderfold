import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/gameplay_notices.dart';
import 'package:journalocracy_mobile/gameplay/sensor_gameplay_hint.dart';

const _hintKey = ValueKey('hint');

void main() {
  Future<void> show(
    WidgetTester tester, {
    required Size size,
    double scale = 1,
    bool saved = false,
    Widget? hint,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(
            size: size,
            textScaler: TextScaler.linear(scale),
          ),
          child: Scaffold(
            body: Padding(
              padding: const EdgeInsets.fromLTRB(36, 54, 24, 0),
              child: Align(
                alignment: Alignment.topCenter,
                child: GameplayNotices(
                  checkpointVisible: saved,
                  checkpointRevision: 1,
                  hint:
                      hint ??
                      const SensorGameplayHint(
                        key: _hintKey,
                        text: 'Hold neutral, then tilt right until the bridge locks.',
                        icon: Icons.screen_rotation,
                      ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  for (final width in [568.0, 640.0, 715.0, 844.0, 1280.0]) {
    for (final scale in [1.0, 1.3, 2.0]) {
      testWidgets('Android hint stays compact at $width and text $scale', (
        tester,
      ) async {
        addTearDown(tester.view.reset);
        final size = Size(width, 320);
        await show(tester, size: size, scale: scale);
        final before = tester.getRect(find.byKey(_hintKey));
        expect(before.width, lessThanOrEqualTo(320.001));
        expect(before.height, lessThanOrEqualTo(scale == 1 ? 40 : 68));
        expect(before.left, greaterThanOrEqualTo(36));
        expect(before.right, lessThanOrEqualTo(width - 24));
        await show(tester, size: size, scale: scale, saved: true);
        await tester.pumpAndSettle();
        expect(tester.getRect(find.byKey(_hintKey)), before);
        expect(
          tester.getRect(find.text('Checkpoint saved')).overlaps(before),
          isFalse,
        );
        await show(tester, size: size, scale: scale);
        await tester.pumpAndSettle();
        expect(tester.getRect(find.byKey(_hintKey)), before);
        expect(tester.takeException(), isNull);
      }, variant: TargetPlatformVariant.only(TargetPlatform.android));
    }
  }

  testWidgets('Android keeps retry, calibration and mechanism choices usable', (
    tester,
  ) async {
    addTearDown(tester.view.reset);
    var retry = 0, recalibrate = 0;
    String? selected;
    await show(
      tester,
      size: const Size(568, 320),
      scale: 2,
      hint: SensorGameplayHint(
        key: _hintKey,
        text: 'No audio · tap to retry',
        icon: Icons.mic_none,
        onTap: () => retry++,
        showRecalibrate: true,
        onRecalibrate: () => recalibrate++,
        choices: const {'bridge': 'Bridge', 'wheel': 'Wheel'},
        selectedId: 'bridge',
        onSelect: (value) => selected = value,
      ),
    );
    final label = tester.widget<Text>(find.text('No audio · tap to retry'));
    expect(label.semanticsLabel, label.data);
    expect(find.byTooltip(label.data!), findsOneWidget);
    await tester.tap(find.text(label.data!));
    expect(retry, 1);
    for (final key in ['recalibrate-microphone', 'choose-mechanism']) {
      final rect = tester.getRect(find.byKey(ValueKey(key)));
      expect(rect.width, greaterThanOrEqualTo(48));
      expect(rect.height, greaterThanOrEqualTo(48));
    }
    await tester.tap(find.byTooltip('Recalibrate microphone'));
    expect(recalibrate, 1);
    await tester.tap(find.byTooltip('Choose mechanism'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Wheel'));
    await tester.pumpAndSettle();
    expect(selected, 'wheel');
    expect(tester.takeException(), isNull);
  }, variant: TargetPlatformVariant.only(TargetPlatform.android));

  testWidgets(
    'Android explicit action stays available without duplicate status',
    (tester) async {
      addTearDown(tester.view.reset);
      var used = false;
      await show(
        tester,
        size: const Size(568, 320),
        hint: SensorGameplayHint(
          text: 'Ready when you are',
          icon: Icons.elevator,
          action: TextButton(
            onPressed: () => used = true,
            child: const Text('Use platform'),
          ),
        ),
      );
      expect(find.text('Ready when you are'), findsNothing);
      await tester.tap(find.text('Use platform'));
      expect(used, isTrue);
    },
    variant: TargetPlatformVariant.only(TargetPlatform.android),
  );

  testWidgets('iOS retains its original hint and checkpoint layout', (
    tester,
  ) async {
    addTearDown(tester.view.reset);
    const hint = SensorGameplayHint(
      key: _hintKey,
      text: 'Keep quiet',
      icon: Icons.mic_none,
      showRecalibrate: true,
    );
    await show(tester, size: const Size(874, 402), hint: hint);
    final top = tester.getTopLeft(find.byKey(_hintKey)).dy;
    final label = tester.widget<Text>(find.text('Keep quiet'));
    expect(label.maxLines, isNull);
    expect(label.style!.fontSize, 13);
    expect(
      tester.widget(find.byKey(const ValueKey('recalibrate-microphone'))),
      isA<TextButton>(),
    );
    await show(tester, size: const Size(874, 402), hint: hint, saved: true);
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(find.byKey(_hintKey)).dy, top + 38);
    expect(
      tester.widget<Text>(find.text('Checkpoint saved')).style!.fontSize,
      16,
    );
    expect(tester.takeException(), isNull);
  }, variant: TargetPlatformVariant.only(TargetPlatform.iOS));
}
