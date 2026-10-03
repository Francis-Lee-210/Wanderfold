import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_controller.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_transition.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/gouache_assets.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/game_haptics.dart';
import 'package:journalocracy_mobile/gameplay/audio/chapter_soundscapes.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle;
import '../support/game_audio.dart';

class ScenicAudioProbe extends AudioProbe implements RegionalGameAudio {
  final regionalCues = <String>[];
  @override
  Future<void> setAmbience(String asset) async {}
  @override
  Future<void> playAmbientCue(String asset) async {
    regionalCues.add(asset);
  }
}

Future<GouacheAssets> emptyArt() => GouacheAssets.load(
  bundle: CampaignFileBundle(
    overrides: {
      'assets/art/glowworm/manifest.json': '{"files":{},"sprites":{}}',
    },
  ),
);
void ticks(ScenicController c, int count) {
  for (var i = 0; i < count; i++) {
    c.step(PlayerInputFrame.idle);
  }
}

void reachExit(ScenicController c) {
  c.run.momentBits = 1;
  c.run.world.placeAtSafeSupport(x: c.run.width - 110, feet: 480);
  for (var i = 0; i < 200 && !c.transitioning && !c.run.completed; i++) {
    c.step(const PlayerInputFrame(horizontal: 1));
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late ScenicStage stage;
  setUpAll(() async {
    stage = await ScenicStage.load((p) => File(p).readAsString());
  });
  test('walking and Te Paki sandboarding never emit movement sounds', () async {
    final audio = ScenicAudioProbe();
    final c = ScenicController(
      stage: stage,
      audio: audio,
      loadArt: (_) => emptyArt(),
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    addTearDown(c.close);
    await c.initialize();
    for (var section = 0; section < stage.sections.length; section++) {
      await c.inspect(section);
      await c.resume();
      for (var i = 0; i < 120; i++) {
        c.step(const PlayerInputFrame(horizontal: 1));
      }
    }
    await c.inspect(1);
    await c.resume();
    c.run.ride = ScenicRide.riding;
    for (var i = 0; i < 240; i++) {
      c.step(const PlayerInputFrame(horizontal: 1));
    }
    await Future<void>.delayed(Duration.zero);
    expect(audio.regionalCues, isEmpty);
  });
  for (final pauseDuringStory in [false, true]) {
    test(
      'tower story handoff keeps pause intent separate: $pauseDuringStory',
      () async {
        final story = Completer<bool>();
        final c = ScenicController(
          stage: stage,
          audio: AudioProbe(),
          loadArt: (_) => emptyArt(),
          saveCheckpoint: (_) async => true,
          beforeTowerDeparture: () => story.future,
          onCompleted: (_) {},
        );
        addTearDown(c.close);
        await c.inspect(9);
        await c.resume();
        c.run.restoreStoryDeparture();
        c.step(PlayerInputFrame.idle);
        await Future<void>.delayed(Duration.zero);
        expect(c.storyPending, true);
        expect(c.run.paused, false);
        final before = c.run.ticks;
        ticks(c, 120);
        expect(c.run.ticks, before);
        if (pauseDuringStory) await c.pause();
        story.complete(true);
        await Future<void>.delayed(Duration.zero);
        expect(c.storyPending, false);
        expect(c.run.paused, pauseDuringStory);
        if (!pauseDuringStory) {
          ticks(c, 1);
          expect(c.transitioning, true);
        }
      },
    );
  }
  test('scenic autosaves are silent; one accepted Interact emits one cue and haptic', () async {
    final audio = ScenicAudioProbe(), pulses = <HapticStrength>[];
    var saves = 0;
    final c = ScenicController(
      stage: stage,
      audio: audio,
      haptics: GameHaptics(
        emit: (value) async {
          pulses.add(value);
        },
      ),
      loadArt: (_) => emptyArt(),
      saveCheckpoint: (_) async {
        saves++;
        return true;
      },
      onCompleted: (_) {},
    );
    addTearDown(c.close);
    await c.initialize();
    await c.resume();
    final marker = c.run.world.geometry.checkpoints.first;
    c.run.world.placeAtSafeSupport(
      x: (marker.left + marker.right) / 2,
      feet: marker.bottom,
    );
    ticks(c, 12);
    await Future<void>.delayed(Duration.zero);
    expect(saves, greaterThan(0));
    expect(pulses, isEmpty);
    expect(audio.regionalCues, isEmpty);
    c.run.world.placeAtSafeSupport(x: c.run.momentX(0), feet: 480);
    expect(c.run.canInteract, true);
    c.interact();
    c.interact();
    c.interact();
    await Future<void>.delayed(Duration.zero);
    expect(audio.regionalCues, ['audio/scenic-interact-forest-moment-0.wav']);
    expect(pulses, [HapticStrength.light]);
    await c.pause();
    c.interact();
    expect(audio.regionalCues, hasLength(1));
    expect(pulses, hasLength(1));
  });
  test(
    'all twelve scenic interaction points have distinct, single accepted cues',
    () async {
      final audio = ScenicAudioProbe(), pulses = <HapticStrength>[];
      final c = ScenicController(
        stage: stage,
        audio: audio,
        loadArt: (_) => emptyArt(),
        haptics: GameHaptics(
          emit: (value) async {
            pulses.add(value);
          },
        ),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      final visited = <String>{};
      for (final zone
          in scenicInteractionSounds.keys
              .map((k) => k.split('/').first)
              .toSet()) {
        await c.inspect(stage.sections.indexWhere((s) => s.zone == zone));
        await c.resume();
        final expected = scenicInteractionSounds.entries
            .where((e) => e.key.startsWith('$zone/'))
            .toList();
        final r = c.run;
        var accepted = 0;
        for (var tick = 0; tick < 8000 && accepted < expected.length; tick++) {
          if (r.canInteract &&
              (r.canBoard ||
                  r.canLand ||
                  r.sequence == ScenicSequence.boardReady ||
                  (r.nearbyMoment != null &&
                      (r.momentBits & (1 << r.nearbyMoment!)) == 0))) {
            final entry = expected[accepted++];
            audio.regionalCues.clear();
            pulses.clear();
            c.interact();
            c.interact();
            c.interact();
            await Future<void>.delayed(Duration.zero);
            expect(audio.regionalCues, [entry.value], reason: entry.key);
            expect(pulses, [HapticStrength.light], reason: entry.key);
            visited.add(entry.key);
          }
          if (accepted < expected.length) {
            c.step(const PlayerInputFrame(horizontal: 1));
          }
        }
        expect(accepted, expected.length, reason: zone);
        await c.pause();
        audio.regionalCues.clear();
        pulses.clear();
        c.interact();
        expect(audio.regionalCues, isEmpty);
        expect(pulses, isEmpty);
      }
      expect(visited, unorderedEquals(scenicInteractionSounds.keys));
      // A visible button away from any interaction anchor remains silent.
      await c.inspect(0);
      await c.resume();
      c.run.world.placeAtSafeSupport(x: 112, feet: 480);
      audio.regionalCues.clear();
      pulses.clear();
      c.interact();
      expect(audio.regionalCues, isEmpty);
      expect(pulses, isEmpty);
    },
  );
  test('checkpoint menu recovery cancels an uncommitted page and preserves progress', () async {
    final pending = Completer<GouacheAssets>();
    final saved = <LevelCheckpoint>[];
    final c = ScenicController(
      stage: stage,
      audio: AudioProbe(),
      loadArt: (section) =>
          section.zone == 'forest' ? emptyArt() : pending.future,
      saveCheckpoint: (checkpoint) async {
        if (checkpoint != null) saved.add(checkpoint);
        return true;
      },
      onCompleted: (_) => fail('Recovery must not finish the stage'),
    );
    addTearDown(c.close);
    await c.initialize();
    expect(c.hasCheckpoint, false);
    final marker = c.run.world.geometry.checkpoints.first;
    final anchor = (marker.left + marker.right) / 2;
    c.run.world.placeAtSafeSupport(x: anchor, feet: marker.bottom);
    expect(c.run.world.captureScenicCheckpoint(horizontalReach: 64), true);
    c.run.momentBits = 1;
    await c.persist();
    await c.resume();
    reachExit(c);
    expect(c.cover, ScenicCover.closing);
    expect(c.busy, true);
    final ticksBefore = c.run.ticks, attemptsBefore = c.run.attempts;
    final art = c.assets;
    await c.returnToCheckpoint();
    expect(c.run.sectionIndex, 0);
    expect(c.run.x, anchor);
    expect(c.run.momentBits, 1);
    expect(c.run.ticks, ticksBefore);
    expect(c.run.attempts, attemptsBefore + 1);
    expect(c.run.paused, true);
    expect(c.cover, ScenicCover.none);
    expect(c.assets, same(art));
    expect(saved.last.attempts, attemptsBefore + 1);
    pending.complete(await emptyArt());
    await Future<void>.delayed(Duration.zero);
    expect(c.run.sectionIndex, 0);
    expect(c.cover, ScenicCover.none);
    expect(c.busy, false);
    await c.resume();
    ticks(c, 1);
    expect(c.run.sectionIndex, 0);
  });

  test(
    'saving stays busy across queued writes and clears after a failed write',
    () async {
      final first = Completer<bool>(), second = Completer<bool>();
      var calls = 0;
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) => ++calls == 1 ? first.future : second.future,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      final a = c.persist(), b = c.persist();
      expect(c.saving, true);
      first.complete(true);
      await a;
      expect(c.saving, true);
      second.complete(false);
      await b;
      expect(c.saving, false);
      expect(c.saveError, isNotNull);
    },
  );

  test(
    'opaque cover plus ready art is required; pause wins over delayed decode',
    () async {
      final decoded = Completer<GouacheAssets>();
      final saved = <LevelCheckpoint>[];
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (s) => s.zone == 'forest' ? emptyArt() : decoded.future,
        saveCheckpoint: (value) async {
          if (value != null) saved.add(value);
          return true;
        },
        onCompleted: (_) => fail('Intermediate exit must not complete stage'),
      );
      addTearDown(c.close);
      await c.initialize();
      await c.resume();
      reachExit(c);
      expect(c.cover, ScenicCover.closing);
      ticks(c, 600);
      expect(c.cover, ScenicCover.holding);
      expect(c.run.sectionIndex, 0);
      await c.pause();
      final time = c.ambientSeconds;
      decoded.complete(await emptyArt());
      await Future<void>.delayed(Duration.zero);
      ticks(c, 600);
      expect(c.run.sectionIndex, 0);
      expect(c.ambientSeconds, time);
      expect(saved.last.section, 0);
      await c.resume();
      ticks(c, 1);
      expect(c.run.sectionIndex, 1);
      expect(c.cover, ScenicCover.opening);
      await c.persist();
      expect(saved.last.section, 1);
      ticks(c, 144);
      expect(c.cover, ScenicCover.none);
      expect(c.run.world.player.velocityX, 0);
    },
  );
  test(
    'failed next scene keeps old region; explicit retry does not auto-resume',
    () async {
      var failLoad = true;
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (s) async {
          if (s.zone == 'dunes' && failLoad) {
            throw StateError('fixture missing image');
          }
          return emptyArt();
        },
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      await c.initialize();
      await c.resume();
      reachExit(c);
      await Future<void>.delayed(Duration.zero);
      expect(c.error, isNotNull);
      expect(c.run.paused, true);
      expect(c.run.sectionIndex, 0);
      failLoad = false;
      await c.retry();
      expect(c.run.paused, true);
      expect(c.error, isNull);
      await c.resume();
      ticks(c, 600);
      expect(c.run.sectionIndex, 1);
    },
  );
  test(
    'ready artwork still receives the complete 4.8 second painted transition',
    () async {
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) =>
            fail('An intermediate transition cannot complete the journey'),
      );
      addTearDown(c.close);
      await c.initialize();
      await c.resume();
      final pauseStates = <bool>[];
      c.addListener(() => pauseStates.add(c.run.paused));
      reachExit(c);
      await Future<void>.delayed(Duration.zero);
      expect(c.busy, false);
      ticks(c, 120);
      expect(c.cover, ScenicCover.closing);
      expect(c.run.sectionIndex, 0);
      ticks(c, 312);
      expect(c.cover, ScenicCover.holding);
      expect(c.run.sectionIndex, 0);
      ticks(c, 24);
      expect(c.cover, ScenicCover.opening);
      expect(c.run.sectionIndex, 1);
      ticks(c, 108);
      expect(c.cover, ScenicCover.opening);
      ticks(c, 16);
      expect(c.cover, ScenicCover.none);
      expect(c.run.sectionIndex, 1);
      expect(c.run.paused, false);
      expect(pauseStates, isNot(contains(true)));
      expect(c.run.world.player.velocityX, 0);
    },
  );
  test('all four paintings have complete holds; delayed decode holds the last frame', () {
    for (final beat in <double, int>{.1: 0, .8: 1, 1.5: 2, 2.4: 3}.entries) {
      expect(ScenicTransition.displayPhase(beat.key), beat.value);
      expect(ScenicTransition.displayPhase(beat.key + .2), beat.value);
    }
    var previous = 0.0;
    for (var tick = 0; tick <= 312; tick++) {
      final phase = ScenicTransition.displayPhase(tick / 120);
      expect(phase, inInclusiveRange(previous, 3));
      previous = phase;
    }
    expect(ScenicTransition.displayPhase(60), 3);
  });
  for (final cover in [
    ScenicCover.closing,
    ScenicCover.holding,
    ScenicCover.opening,
  ]) {
    test('pause freezes and resumes the $cover transition beat', () async {
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) async => true,
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      await c.initialize();
      await c.resume();
      c.cover = cover;
      c.coverSeconds = .25;
      final progress = c.coverProgress;
      await c.pause();
      ticks(c, 600);
      expect(c.cover, cover);
      expect(c.coverSeconds, .25);
      expect(c.coverProgress, progress);
      await c.resume();
      ticks(c, 1);
      expect(c.cover, cover);
      expect(c.coverSeconds, greaterThan(.25));
    });
  }
  test(
    'save failure is explicit, retry succeeds and writes remain serialized',
    () async {
      var failSave = true, concurrent = 0, peak = 0;
      final gate = Completer<void>();
      final c = ScenicController(
        stage: stage,
        audio: AudioProbe(),
        loadArt: (_) => emptyArt(),
        saveCheckpoint: (_) async {
          concurrent++;
          if (concurrent > peak) peak = concurrent;
          await gate.future;
          concurrent--;
          return !failSave;
        },
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      await c.initialize();
      final a = c.persist(), b = c.persist();
      gate.complete();
      await Future.wait([a, b]);
      expect(c.saveError, isNotNull);
      expect(peak, 1);
      failSave = false;
      await c.persist();
      expect(c.saveError, isNull);
    },
  );
  test(
    'audio failure still pauses and saves; restart invalidates prefetch',
    () async {
      final pending = Completer<GouacheAssets>();
      final audio = AudioProbe()..failStop = true;
      var writes = 0;
      final c = ScenicController(
        stage: stage,
        audio: audio,
        loadArt: (s) => s.zone == 'dunes' ? pending.future : emptyArt(),
        saveCheckpoint: (_) async {
          writes++;
          return true;
        },
        onCompleted: (_) {},
      );
      addTearDown(c.close);
      await c.initialize();
      await c.resume();
      c.run.world.placeAtSafeSupport(x: c.run.width - 800, feet: 480);
      ticks(c, 1);
      expect(c.busy, true);
      await c.pause();
      expect(c.run.paused, true);
      expect(c.resumeNotice, contains('silently'));
      expect(writes, greaterThan(0));
      await c.restart();
      pending.complete(await emptyArt());
      await Future<void>.delayed(Duration.zero);
      expect(c.run.sectionIndex, 0);
      expect(c.cover, ScenicCover.none);
      expect(c.run.paused, true);
      expect(c.error, null);
      expect(c.artReady, true);
    },
  );
  test('closing during decode cannot activate scene or audio', () async {
    final ready = Completer<GouacheAssets>(), audio = AudioProbe();
    final c = ScenicController(
      stage: stage,
      audio: audio,
      loadArt: (_) => ready.future,
      saveCheckpoint: (_) async => true,
      onCompleted: (_) {},
    );
    final loading = c.initialize();
    await c.close();
    ready.complete(await emptyArt());
    await loading;
    expect(c.closed, true);
    expect(c.assets, isNull);
    expect(audio.disposed, true);
  });
}
