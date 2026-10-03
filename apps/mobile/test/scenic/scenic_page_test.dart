import '../support/touch_controls.dart';

import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_page.dart';
import 'package:journalocracy_mobile/gameplay/level_hud.dart';
import 'package:journalocracy_mobile/gameplay/sensor_gameplay_hint.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../support/game_audio.dart';
import '../campaign/campaign_test.dart' show CampaignFileBundle;

import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';

void main() {
  testWidgets('a pending autosave never disables the shared pause control', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(874, 402);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final stage = await tester.runAsync(
      () => ScenicStage.load((p) => File(p).readAsString()),
    );
    final saved = Completer<bool>();
    final c = ScenicController(
      stage: stage!,
      audio: AudioProbe(),
      saveCheckpoint: (_) => saved.future,
      onCompleted: (_) {},
    );
    await tester.runAsync(c.initialize);
    await tester.pumpWidget(MaterialApp(home: ScenicPage(controller: c)));
    await tester.tap(find.text('Continue'));
    await tester.pump();
    final write = c.persist();
    await tester.pump();
    expect(c.saving, true);
    expect(
      tester.widget<LevelHud>(find.byType(LevelHud)).onTogglePause,
      isNotNull,
    );
    await tester.tap(find.byTooltip('Pause level'));
    await tester.pump();
    expect(c.run.paused, true);
    expect(find.text('Saving progress…'), findsOneWidget);
    saved.complete(true);
    await tester.pump();
    await write;
    await tester.pump();
    expect(c.saving, false);
    expect(c.run.paused, true);
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });

  testWidgets(
    'Sky Tower centre interaction finishes naturally then orchard exits alone',
    (tester) async {
      tester.view.physicalSize = const Size(874, 402);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = await tester.runAsync(
        () => ScenicStage.load((p) => File(p).readAsString()),
      );
      final artwork = await tester.runAsync(
        () async => {
          for (final section in stage!.sections.skip(9))
            section.zone: await GouacheAssets.load(
              bundle: CampaignFileBundle(),
              root: 'assets/art/scenic',
              assetIds: section.artIds,
              maxDecodeWidth: 1024,
            ),
        },
      );
      var completions = 0;
      final c = ScenicController(
        stage: stage!,
        audio: AudioProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) => completions++,
        loadArt: (section) async => artwork![section.zone]!,
      );
      c.run.inspect(9);
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(MaterialApp(home: ScenicPage(controller: c)));
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(
        tester.widget<LevelHud>(find.byType(LevelHud)).textColor,
        Colors.white,
      );
      expect(controlSemantics('JUMP'), findsNothing);
      expect(find.text('Take a moment'), findsNothing);
      expect(find.text('Continue walking'), findsNothing);
      expect(controlSemantics('INTERACT'), findsOneWidget);
      var gesture = await startJoystick(tester);
      var moments = 0;
      for (var frame = 0; frame < 1100 && !c.run.completed; frame++) {
        await tester.pump(const Duration(milliseconds: 100));
        if (c.run.nearbyMoment != null && !c.run.cinematic) {
          await gesture.up();
          await tester.pump();
          await tester.tap(controlSemantics('INTERACT'));
          await tester.pump();
          expect(c.run.cinematic, isTrue);
          expect(find.byType(LevelHud), findsOneWidget);
          expect(find.byType(SensorGameplayHint), findsOneWidget);
          expect(controlSemantics('INTERACT'), findsNothing);
          expect(find.text('Skip scene'), findsNothing);
          for (var f = 0; f < 140 && c.run.cinematic; f++) {
            await tester.pump(const Duration(milliseconds: 100));
          }
          await tester.runAsync(() async {
            for (var n = 0; n < 500 && c.busy; n++) {
              await Future<void>.delayed(const Duration(milliseconds: 10));
            }
          });
          for (var f = 0; f < 60 && c.transitioning; f++) {
            await tester.pump(const Duration(milliseconds: 100));
          }
          expect(
            c.run.cinematic,
            isFalse,
            reason:
                'Moment stuck x=${c.run.x} target=${c.run.activeMoment} seconds=${c.run.momentSeconds} paused=${c.run.paused} cover=${c.cover} busy=${c.busy} error=${c.error}',
          );
          moments++;
          gesture = await startJoystick(tester);
        }
        expect(tester.takeException(), isNull);
      }
      await gesture.up();
      expect(
        c.run.completed,
        isTrue,
        reason:
            'Stopped at ${c.run.x}; paused=${c.run.paused}, '
            'cinematic=${c.run.cinematic}, phase=${c.run.world.phase}',
      );
      expect(moments, 1);
      expect(completions, 1);
      expect(find.text('The next page awaits'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    },
  );
  testWidgets(
    'landscape play clears held input on background and requires explicit resume',
    (tester) async {
      tester.view.physicalSize = const Size(844, 390);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = await tester.runAsync(
        () => ScenicStage.load((p) => File(p).readAsString()),
      );
      var saves = 0;
      final audio = AudioProbe();
      final c = ScenicController(
        stage: stage!,
        audio: audio,
        saveCheckpoint: (_) async {
          saves++;
          return true;
        },
        onCompleted: (_) {},
      );
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(MaterialApp(home: ScenicPage(controller: c)));
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(controlSemantics('JUMP'), findsNothing);
      expect(find.text('Take a moment'), findsNothing);
      expect(find.text('Continue walking'), findsNothing);
      expect(controlSemantics('INTERACT'), findsOneWidget);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.arrowRight);
      for (var frame = 0; frame < 40; frame++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      final x = c.run.x;
      expect(x, greaterThan(150));
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      await tester.pump();
      expect(c.run.paused, true);
      expect(audio.active, false);
      expect(saves, greaterThan(0));
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(seconds: 2));
      expect(c.run.x, x);
      expect(c.run.paused, true);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.arrowRight);
      for (final size in [const Size(667, 375), const Size(1194, 834)]) {
        tester.view.physicalSize = size;
        await tester.pump();
        expect(tester.takeException(), isNull);
      }
      await tester.tap(find.text('Continue'));
      await tester.pump();
      expect(controlSemantics('JUMP'), findsNothing);
      expect(find.text('Take a moment'), findsNothing);
      expect(find.text('Continue walking'), findsNothing);
      expect(controlSemantics('INTERACT'), findsOneWidget);
      for (var frame = 0; frame < 20; frame++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      // Momentum decelerates after resume; no held direction is revived.
      expect(c.run.x, inInclusiveRange(x, x + 10));
      expect(c.run.world.player.velocityX, 0);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
      expect(audio.disposed, true);
    },
  );
}
