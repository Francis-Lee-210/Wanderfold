import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/chapter_soundscapes.dart';
import 'package:journalocracy_mobile/gameplay/audio/feedback_sound_guard.dart';
import 'package:journalocracy_mobile/gameplay/death_notice.dart';
import 'package:journalocracy_mobile/gameplay/game_haptics.dart';
import 'package:journalocracy_mobile/gameplay/scene_readability.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

void main() {
  testWidgets(
    'scene contrast uses one flat label; white remains the dark-scene default',
    (tester) async {
      expect(sceneTextColor('entrance'), Colors.white);
      expect(sceneTextColor('ash'), Colors.white);
      expect(sceneTextColor('tower'), Colors.white);
      expect(chapterSceneTitle('5-3', 'milford'), '5-3 · Milford Sound');
      for (final zone in [
        'pasture',
        'foothills',
        'snowline',
        'camp',
        'upper',
        'cliff',
        'summit',
      ]) {
        expect(sceneTextColor(zone), Colors.white, reason: zone);
      }
      expect(mechanismHintIcon(ComponentKind.prismBridge), Icons.rotate_right);
      expect(
        mechanismHintIcon(ComponentKind.foldingBridge),
        Icons.screen_rotation,
      );
      await tester.pumpWidget(
        MaterialApp(
          home: SceneText('Attempt 2', color: sceneTextColor('entrance')),
        ),
      );
      final text = tester.widget<Text>(find.text('Attempt 2'));
      expect(text.style!.foreground, isNull);
      expect(text.style!.shadows, isNull);
      expect(find.byType(RichText), findsOneWidget);
    },
  );
  testWidgets(
    'distinct haptic strengths, death rhythm and interruption cancellation',
    (tester) async {
      final pulses = <HapticStrength>[];
      final haptics = GameHaptics(
        emit: (v) async {
          pulses.add(v);
        },
      );
      haptics.events([LevelEvent.jumped]);
      haptics.events([LevelEvent.landed]);
      haptics.events([LevelEvent.mechanismActivated]);
      expect(pulses, [
        HapticStrength.soft,
        HapticStrength.light,
        HapticStrength.medium,
      ]);
      pulses.clear();
      haptics.events([LevelEvent.landed, LevelEvent.died]);
      await tester.pump(const Duration(milliseconds: 100));
      await tester.pump(const Duration(milliseconds: 130));
      expect(pulses, List.filled(3, HapticStrength.heavy));
      pulses.clear();
      haptics.events([LevelEvent.checkpoint]);
      haptics.cancel();
      await tester.pump(const Duration(milliseconds: 200));
      expect(pulses, [HapticStrength.medium]);
      haptics.enabled = false;
      haptics.events([LevelEvent.died]);
      haptics.interact();
      expect(pulses, [HapticStrength.medium]);
    },
  );
  test('feedback guard preserves motion, rejects stale output pulses and restores voice', () {
    final guard = FeedbackSoundGuard()..suppress(2);
    WorldInputFrame frame(int sequence) => WorldInputFrame(
      {
        ChannelSource.audioPulse: WorldSample(
          origin: WorldInputOrigin.native,
          value: 1,
          tick: 1,
          sequence: sequence,
        ),
        ChannelSource.audioLevel: WorldSample(
          origin: WorldInputOrigin.native,
          value: 600,
          tick: 1,
        ),
        ChannelSource.tiltX: WorldSample(
          origin: WorldInputOrigin.native,
          value: 700,
          tick: 1,
        ),
      },
      targets: {
        ChannelSource.audioPulse: 'echo',
        ChannelSource.tiltX: 'bridge',
      },
    );
    for (var i = 0; i < 2; i++) {
      final filtered = guard.filter(frame(4));
      expect(filtered.samples.keys, [ChannelSource.tiltX]);
      expect(filtered.targets.keys, [ChannelSource.tiltX]);
    }
    final tail = guard.filter(frame(4));
    expect(tail.samples[ChannelSource.audioPulse], isNull);
    expect(tail.samples[ChannelSource.audioLevel]!.value, 600);
    expect(guard.filter(frame(5)).samples[ChannelSource.audioPulse]!.value, 1);
    guard.reset();
    expect(guard.filter(frame(1)).samples[ChannelSource.audioPulse], isNotNull);
  });
  test(
    '28 scenes have ambience; only hazardous chapters have checkpoint melodies',
    () {
      expect(chapterSoundscapes, hasLength(28));
      expect(
        chapterCheckpointSounds.keys,
        unorderedEquals(
          chapterSoundscapes.keys.where((key) => !key.startsWith('5-3/')),
        ),
      );
      expect(chapterCheckpointSounds.values.toSet(), hasLength(17));
      expect(scenicInteractionSounds, hasLength(12));
      expect(scenicInteractionSounds.values.toSet(), hasLength(12));
      for (final path in [
        ...chapterSoundscapes.values,
        ...chapterCheckpointSounds.values,
        ...scenicInteractionSounds.values,
      ]) {
        expect(File('assets/$path').existsSync(), isTrue, reason: path);
        expect(path, isNot('audio/ambient.wav'));
      }
      expect(chapterSoundscapes['5-3/forest'], 'audio/chapter5-birds.wav');
      expect(chapterSoundscapes['5-3/napier'], 'audio/scenic-town.wav');
      expect(File('assets/audio/scenic-duet.wav').existsSync(), isTrue);
      for (final key in chapterSoundscapes.keys) {
        final parts = key.split('/');
        expect(
          chapterSceneTitle(parts[0], parts[1]).length,
          lessThanOrEqualTo(25),
        );
      }
    },
  );
  testWidgets(
    'death notice is centred and survives the short respawn before fading',
    (tester) async {
      Widget screen(int deaths) => MaterialApp(
        home: DeathNotice(deaths: deaths, active: true, color: Colors.white),
      );
      await tester.pumpWidget(screen(0));
      expect(find.text('Another fold. Try again.'), findsNothing);
      await tester.pumpWidget(screen(1));
      await tester.pump(const Duration(milliseconds: 700));
      final notice = find.text('Another fold. Try again.');
      expect(notice, findsOneWidget);
      expect(tester.getCenter(notice).dx, closeTo(400, 1));
      expect(tester.getCenter(notice).dy, closeTo(300, 1));
      await tester.pump(const Duration(milliseconds: 950));
      expect(notice, findsNothing);
    },
  );
}
