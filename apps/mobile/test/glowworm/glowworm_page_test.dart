import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_page.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/glowworm_controller.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_scene.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/sectioned_run.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

import 'sectioned_run_test.dart' as fixture;
import '../sensors/sensor_session_test.dart' show FakeDevice;

void main() {
  testWidgets(
    'diagnostics default to full light, can restore darkness and inspect sections',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final stage = (await tester.runAsync(fixture.load))!;
      final c = GlowwormController(
        stage: stage,
        capture: CavernCapture(author: true, device: FakeDevice()),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      c.assets = await tester.runAsync(() => GouacheAssets.load());
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPage(
            stage: stage,
            controller: c,
            diagnostics: true,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      GouacheScene scene() => tester
          .widgetList<CustomPaint>(find.byType(CustomPaint))
          .map((w) => w.painter)
          .whereType<GouacheScene>()
          .single;
      expect(scene().inspectionLighting, true);
      await tester.tap(find.text('Full cave lighting · test only'));
      await tester.pump();
      expect(scene().inspectionLighting, false);
      await tester.tap(find.text('Full cave lighting · test only'));
      await tester.pump();
      expect(scene().inspectionLighting, true);
      final selector = find.byType(DropdownButton<int>);
      await tester.ensureVisible(selector);
      await tester.tap(selector);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      await tester.tap(find.text('2. Limestone steps').last);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      expect(c.run.sectionIndex, 1);
      expect(c.run.paused, true);
      expect(c.run.snapshot(), isNull);
      expect(c.run.completed, false);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets('docked ferry restores touch controls and player walks ashore', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final stage = (await tester.runAsync(fixture.load))!;
    final saved = (await tester.runAsync(
      () => fixture.rest(stage, 24, scenic: 3),
    ))!;
    final c = GlowwormController(
      stage: stage,
      checkpoint: saved,
      capture: CavernCapture(author: true, device: FakeDevice()),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    c.preferences = const PlayerPreferences(music: false, soundEffects: false);
    c.assets = await tester.runAsync(() => GouacheAssets.load());
    await tester.pumpWidget(
      MaterialApp(
        home: GlowwormPage(
          stage: stage,
          controller: c,
          saveCheckpoint: (_) async => true,
          onCompleted: (_) {},
        ),
      ),
    );
    await tester.tap(find.text('Continue'));
    await tester.pump();
    await tester.pump();
    expect(c.run.ferryPhase, FerryPhase.shore);
    expect(c.run.boatX + 90, lessThan(117 * 32));
    expect(c.run.player.x, lessThan(117 * 32));
    expect(find.text('RIGHT'), findsOneWidget);
    expect(find.text('JUMP'), findsOneWidget);
    final finger = await tester.startGesture(
      tester.getCenter(find.text('RIGHT')),
    );
    for (var i = 0; i < 240 && !c.run.completed; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    await finger.up();
    expect(c.run.player.x, greaterThan(117 * 32));
    expect(c.run.completed, true);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });
  for (final size in [
    const Size(568, 320),
    const Size(844, 390),
    const Size(390, 844),
  ]) {
    testWidgets('production controls pause and clear held input at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final stage = (await tester.runAsync(fixture.load))!;
      final c = GlowwormController(
        stage: stage,
        capture: CavernCapture(author: true, device: FakeDevice()),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      c.preferences = const PlayerPreferences(
        music: false,
        soundEffects: false,
      );
      c.assets = await tester.runAsync(() => GouacheAssets.load());
      await tester.pumpWidget(
        MaterialApp(
          home: GlowwormPage(
            stage: stage,
            controller: c,
            saveCheckpoint: (_) async => true,
            onCompleted: (_) {},
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      expect(find.text('Full cave lighting · test only'), findsNothing);
      expect(
        tester
            .widgetList<CustomPaint>(find.byType(CustomPaint))
            .map((w) => w.painter)
            .whereType<GouacheScene>()
            .single
            .inspectionLighting,
        false,
      );
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump();
      final start = c.run.player.x;
      final finger = await tester.startGesture(
        tester.getCenter(find.text('RIGHT')),
      );
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      expect(c.run.player.x, greaterThan(start));
      await tester.tap(find.byTooltip('Pause'));
      await tester.pump();
      expect(c.run.paused, true);
      await finger.up();
      final stopped = c.run.player.x;
      await tester.tap(find.text('Continue'));
      await tester.pump();
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      // Some grounded deceleration is physical; a held control must not survive.
      expect(c.run.player.x - stopped, lessThan(25));
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
}
