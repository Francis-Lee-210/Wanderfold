import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_page.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';

import '../support/game_audio.dart';

void main() {
  testWidgets(
    'Sky Tower touch travel survives both moments and reaches the hill exit',
    (tester) async {
      tester.view.physicalSize = const Size(874, 402);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final stage = await tester.runAsync(
        () => ScenicStage.load((p) => File(p).readAsString()),
      );
      var completions = 0;
      final c = ScenicController(
        stage: stage!,
        audio: AudioProbe(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) => completions++,
      );
      c.run.inspect(9);
      await tester.runAsync(c.initialize);
      await tester.pumpWidget(MaterialApp(home: ScenicPage(controller: c)));
      await tester.tap(find.text('Continue'));
      await tester.pump();
      var gesture = await tester.startGesture(
        tester.getCenter(find.text('RIGHT')),
      );
      var moments = 0;
      for (var frame = 0; frame < 1100 && !c.run.completed; frame++) {
        await tester.pump(const Duration(milliseconds: 100));
        if (c.run.nearbyMoment != null && !c.run.cinematic) {
          await gesture.up();
          await tester.pump();
          await tester.tap(find.text('Take a moment'));
          await tester.pump();
          expect(c.run.cinematic, isTrue);
          for (var f = 0; f < 140 && c.run.cinematic; f++) {
            await tester.pump(const Duration(milliseconds: 100));
          }
          expect(
            c.run.cinematic,
            isFalse,
            reason: 'Moment stuck at ${c.run.x}, target ${c.run.activeMoment}',
          );
          moments++;
          gesture = await tester.startGesture(
            tester.getCenter(find.text('RIGHT')),
          );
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
      expect(moments, 2);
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
