import 'dart:io';
import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_fireworks.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';

import '../campaign/campaign_test.dart' show CampaignFileBundle, campaignRun;

CampaignProgress legacy(CampaignProgress progress, {int version = 2}) {
  final row = jsonDecode(progress.encode()) as Map<String, dynamic>;
  row.remove('checksum');
  row.remove('legacyRoundDoorAccess');
  row['schemaVersion'] = version;
  if (version == 1) row.remove('resumes');
  return CampaignProgress.decode(
    jsonEncode({
      ...row,
      'checksum': sha256
          .convert(utf8.encode(canonicalLevelJson(row)))
          .toString(),
    }),
  );
}

void main() {
  late ScenicStage stage;
  setUpAll(() async {
    stage = await ScenicStage.load((p) => File(p).readAsString());
  });
  test('known legacy checkpoints recover within the same scene only', () {
    final original = ScenicRun(stage)..inspect(9);
    final data = original.snapshot()!.toJson()
      ..remove('scenicFurthest')
      ..['contentHash'] =
          '56be6341c81326812890fa46c9e6f4b0955756b7c49955a03ba388ff1c460f3d'
      ..['local'] = null
      ..['ticks'] = 4200
      ..['attempts'] = 2;
    final legacy = LevelCheckpoint.decode(data);
    final migrated = ScenicRun.migrateSaved(stage, legacy);
    ScenicRun.validateSaved(stage, migrated);
    final restored = ScenicRun(stage)..restore(migrated);
    expect(restored.section.zone, 'tower');
    expect(restored.x, 112);
    expect(restored.ticks, 4200);
    expect(restored.attempts, 3);
    expect(restored.paused, true);
    expect(() => ScenicRun.validateSaved(stage, legacy), throwsFormatException);
    final unknown = LevelCheckpoint.decode({...data, 'contentHash': 'a' * 64});
    expect(() => ScenicRun(stage).restore(unknown), throwsFormatException);
  });

  test('all eleven short scenes finish through normal movement and required interactions', () {
    final r = ScenicRun(stage)..setPaused(false);
    var walkedTicks = 0;
    for (var i = 0; i < stage.sections.length; i++) {
      for (var tick = 0; tick < 6000 && !r.departure; tick++) {
        if (r.canBoard ||
            r.canLand ||
            r.sequence == ScenicSequence.boardReady ||
            (r.nearbyMoment != null &&
                (r.momentBits & (1 << r.nearbyMoment!)) == 0)) {
          r.interact();
        }
        if (!r.movementOwned) walkedTicks++;
        r.step(
          const PlayerInputFrame(
            horizontal: 1,
            jumpPressed: true,
            jumpHeld: true,
          ),
        );
        expect(
          r.world.player.y + r.world.tuning.playerHalfHeight,
          closeTo(480, .01),
        );
      }
      expect(
        r.departure,
        isTrue,
        reason:
            '${r.section.zone}: x=${r.x} ride=${r.ride} sequence=${r.sequence}',
      );
      expect(r.world.deaths, 0);
      expect(r.completed, isFalse);
      if (i + 1 < stage.sections.length) {
        r.commitNext();
      } else {
        r.finish();
      }
    }
    expect(r.completed, isTrue);
    expect(r.snapshot(), isNull);
    expect(r.elapsedSeconds, lessThan(180));
    expect(walkedTicks / 120, lessThan(70));
  });
  test('Auckland counts three seconds, preserves the original show beat and finishes after its afterglow', () {
    final r = ScenicRun(stage)
      ..inspect(8)
      ..setPaused(false);
    r.world.placeAtSafeSupport(x: r.momentX(0), feet: 480);
    r.interact();
    final digits = <String>{};
    for (var tick = 0; tick < 359; tick++) {
      expect(r.sequence, ScenicSequence.countdown);
      digits.add(ScenicFireworks.countdown[r.momentSeconds.floor()]);
      r.step(PlayerInputFrame.idle);
    }
    expect(digits.toList(), [
      'view-street-count-3',
      'view-street-count-2',
      'view-street-count-1',
    ]);
    final pausedTime = r.momentSeconds;
    r.setPaused(true);
    for (var tick = 0; tick < 600; tick++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.momentSeconds, pausedTime);
    r.setPaused(false);
    for (var tick = 0; tick < 3; tick++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.sequence, ScenicSequence.fireworks);
    final shown = <String>{};
    while (!r.departure) {
      final frame = ScenicFireworks.frame(r.momentSeconds);
      if (frame.mix == 1) shown.add(frame.to);
      final seconds = r.momentSeconds;
      r.interact();
      expect(
        r.momentSeconds,
        seconds,
        reason: 'Extra presses cannot skip the show',
      );
      r.step(PlayerInputFrame.idle);
      expect(r.momentSeconds, lessThan(13));
    }
    expect(shown.toList(), [
      'view-street-fireworks-launch',
      'view-street-fireworks-bloom',
      'view-street',
      'view-street-fireworks-grand',
      'view-street-fireworks-afterglow',
      'view-street-calm',
    ]);
    expect(r.completed, false);
  });

  test('one forest interaction repeats, ignores extra presses, and pause freezes its clock', () {
    final r = ScenicRun(stage)..setPaused(false);
    while (r.nearbyMoment == null) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    r.interact();
    for (var i = 0; i < 360; i++) {
      r.step(PlayerInputFrame.idle);
    }
    final time = r.momentSeconds;
    r.interact();
    expect(r.momentSeconds, time);
    r.setPaused(true);
    for (var i = 0; i < 500; i++) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(r.momentSeconds, time);
    r.setPaused(false);
    while (r.cinematic) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.momentCount, 1);
    expect(r.momentBits, 1);
    expect(r.nearbyMoment, 0);
    r.interact();
    expect(r.cinematic, isTrue);
    expect(r.momentSeconds, 0);
  });
  test('Tekapo preserves meteors, requires church interaction, and ends only after the departure walk', () {
    final r = ScenicRun(stage)
      ..inspect(7)
      ..setPaused(false);
    r.world.placeAtSafeSupport(x: r.momentX(1), feet: 480);
    expect(r.nearbyMoment, isNull, reason: 'Church follows the telescope');
    r.interact();
    expect(r.sequence, ScenicSequence.none);
    r.world.placeAtSafeSupport(x: r.momentX(0), feet: 480);
    r.interact();
    expect(r.sequence, ScenicSequence.meteor);
    for (var tick = 0; tick < 601; tick++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.momentBits, 1);
    expect(r.readyToLeave, false);
    while (r.x < r.momentX(1)) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    for (var tick = 0; tick < 120; tick++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(
      r.sequence,
      ScenicSequence.none,
      reason: 'Arrival cannot start aurora',
    );
    expect(r.nearbyMoment, 1);
    r.interact();
    expect(r.sequence, ScenicSequence.aurora);
    r.interact();
    expect(r.departure, false);
    for (var tick = 0; tick < 1100; tick++) {
      r.step(const PlayerInputFrame(horizontal: 1, jumpPressed: true));
    }
    expect(r.sequence, ScenicSequence.none);
    expect(r.momentBits, 3);
    expect(r.readyToLeave, true);
    expect(r.departure, false, reason: 'Aurora restores walking');
    final restored = ScenicRun(stage)
      ..restore(r.snapshot()!)
      ..setPaused(false);
    expect(restored.readyToLeave, true);
    for (var tick = 0; tick < 1200 && !restored.departure; tick++) {
      restored.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(restored.departure, true);
    expect(restored.x, greaterThan(restored.width - 160));
  });
  test('interaction markers stay at their authored locations while the player approaches', () {
    for (final section in [0, 1, 2, 3, 4, 6, 7, 8, 9]) {
      final r = ScenicRun(stage)
        ..inspect(section)
        ..setPaused(false);
      final anchors = r.interactionAnchors;
      expect(anchors, isNotEmpty);
      for (var i = 0; i < 45; i++) {
        r.step(const PlayerInputFrame(horizontal: 1));
      }
      expect(r.x, greaterThan(112));
      expect(r.interactionAnchors, anchors);
    }
  });
  test('geothermal reveal retains its full nine-second performance', () {
    final r = ScenicRun(stage)
      ..inspect(3)
      ..setPaused(false);
    r.world.placeAtSafeSupport(x: r.momentX(0), feet: 480);
    r.interact();
    for (var i = 0; i < 720; i++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.cinematic, true);
    expect(r.momentBits, 0);
    for (var i = 0; i < 361; i++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.cinematic, false);
    expect(r.momentBits, 1);
    r.interact();
    expect(r.momentSeconds, 0);
    expect(r.cinematic, true);
  });
  test('Milford ignores negative rowing intent and preserves its wide restored shot', () {
    final r = ScenicRun(stage)
      ..inspect(6)
      ..setPaused(false);
    r.world.placeAtSafeSupport(x: r.leftLanding, feet: 480);
    r.interact();
    for (var i = 0; i < 90; i++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.ride, ScenicRide.riding);
    final x = r.x;
    for (var i = 0; i < 240; i++) {
      r.step(const PlayerInputFrame(horizontal: -1));
    }
    expect(r.x, x);
    for (var i = 0; i < 240; i++) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(r.x, greaterThan(x + 100));
    final after = r.x;
    for (var i = 0; i < 240; i++) {
      r.step(const PlayerInputFrame(horizontal: -1));
    }
    expect(r.x, greaterThanOrEqualTo(after));
    expect(r.world.player.velocityX, 0);
    final restored = ScenicRun(stage)..restore(r.snapshot()!);
    expect(restored.ride, ScenicRide.riding);
    expect(restored.rideSeconds, greaterThanOrEqualTo(3));
  });
  test('surfing owns direction then carries the board until the player puts it down', () {
    final r = ScenicRun(stage)
      ..inspect(2)
      ..setPaused(false);
    while (!r.canBoard) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    r.interact();
    for (var i = 0; i < 2400 && r.sequence != ScenicSequence.boardReady; i++) {
      r.step(const PlayerInputFrame(horizontal: -1, jumpPressed: true));
    }
    expect(r.sequence, ScenicSequence.boardReady);
    final x = r.x;
    for (var i = 0; i < 200; i++) {
      r.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(r.x, x);
    expect(r.departure, isFalse);
    r.interact();
    for (var i = 0; i < 120; i++) {
      r.step(PlayerInputFrame.idle);
    }
    expect(r.sequence, ScenicSequence.none);
    expect(r.ride, ScenicRide.ashore);
    expect(r.readyToLeave, isTrue);
  });
  test('orchard visitors greet once, keep their spacing and leave before the far-right exit', () {
    final r = ScenicRun(stage)
      ..inspect(10)
      ..setPaused(false);
    expect(r.cameos.walkers.map((a) => a.x), [230, 388, 546, 704]);
    final greeted = <int>[];
    int? lastGreeting;
    var heldTicks = 0;
    for (var tick = 0; tick < 2400 && !r.departure; tick++) {
      final previousX = r.x, previousDistance = r.walkDistance;
      final wasGreeting = r.cameos.greeting != null;
      r.step(const PlayerInputFrame(horizontal: 1));
      final active = r.cameos.walkers.where((a) => a.greeting).toList();
      expect(active.length, lessThanOrEqualTo(1));
      if (active.isNotEmpty) {
        final index = active.single.character.index;
        if (index != lastGreeting) greeted.add(index);
        lastGreeting = index;
        expect(r.movementOwned, isTrue);
        expect(r.interactionHint, contains('${index + 1}/4'));
      }
      if (wasGreeting || active.isNotEmpty) {
        heldTicks++;
        expect(r.x, previousX, reason: 'Held input cannot bypass the greeting');
        expect(r.walkDistance, previousDistance);
        expect(r.world.player.velocityX, 0);
      }
      for (var i = 0; i < 4; i++) {
        final actor = r.cameos.walkers[i];
        if (i > 0 && !r.cameos.walkers[i - 1].exited) {
          expect(
            actor.x - r.cameos.walkers[i - 1].x,
            greaterThanOrEqualTo(81.999),
          );
        }
      }
      if (!r.cameos.allExited) expect(r.departure, false);
    }
    expect(greeted, [0, 1, 2, 3]);
    expect(heldTicks, 4 * 240);
    expect(r.cameos.allExited, true);
    expect(r.departure, true);
    expect(r.x, greaterThan(r.width - 160));
  });
  test(
    'orchard pause and save preserve the exact greeting and departure states',
    () {
      final run = ScenicRun(stage)
        ..inspect(10)
        ..setPaused(false);
      for (var i = 0; i < 180; i++) {
        run.step(const PlayerInputFrame(horizontal: 1));
      }
      final before = run.cameos.snapshot();
      run.setPaused(true);
      for (var i = 0; i < 240; i++) {
        run.step(const PlayerInputFrame(horizontal: -1));
      }
      expect(run.cameos.snapshot(), before);
      final saved = LevelCheckpoint.decode(
        jsonDecode(jsonEncode(run.snapshot()!.toJson())),
      );
      final restored = ScenicRun(stage)..restore(saved);
      expect(restored.cameos.snapshot(), before);
      expect(restored.paused, true);
      restored.setPaused(false);
      for (var i = 0; i < 2400; i++) {
        restored.step(PlayerInputFrame.idle);
      }
      expect(restored.cameos.allExited, true);
      expect(
        restored.departure,
        false,
        reason: 'NPC exit alone never completes the level',
      );
      final after = ScenicRun(stage)..restore(restored.snapshot()!);
      expect(after.cameos.allExited, true);
      final bad = saved.toJson();
      (bad['scenicCameos'] as List).first['greetingTicks'] = -1;
      expect(
        () => ScenicRun(stage).restore(LevelCheckpoint.decode(bad)),
        throwsFormatException,
      );
    },
  );
  test('legacy orchard saves remain readable and do not resurrect departed visitors', () {
    final run = ScenicRun(stage)
      ..inspect(10)
      ..setPaused(false);
    for (var i = 0; i < 250; i++) {
      run.step(const PlayerInputFrame(horizontal: 1));
    }
    final old = run.snapshot()!.toJson()..remove('scenicCameos');
    final restored = ScenicRun(stage)..restore(LevelCheckpoint.decode(old));
    expect(restored.cameos.allExited, true);
  });

  test('damaged, future-region and cross-stage resumes fail explicitly', () {
    final r = ScenicRun(stage);
    final row = r.snapshot()!.toJson();
    for (final change in [
      {'section': 11},
      {'contentHash': '0' * 64},
      {'deaths': 1},
    ]) {
      final saved = LevelCheckpoint.decode({...row, ...change});
      expect(
        () => ScenicRun.validateSaved(stage, saved),
        throwsFormatException,
      );
    }
  });
  test('legacy access migrates once, never fabricates scenic completion; fresh saves need 5-3', () async {
    final library = await CampaignLibrary.bundled(bundle: CampaignFileBundle()),
        alpine = library.byId('alpine-ascent'),
        scenic = library.byId('nz-scenic-journey'),
        round = library.byId('round-door-journey');
    final fresh = CampaignProgress().completed(alpine, campaignRun());
    expect(fresh.unlocked(library, scenic), true);
    expect(fresh.unlocked(library, round), false);
    for (final version in [1, 2]) {
      final old = legacy(fresh, version: version);
      expect(old.unlocked(library, round), true);
      expect(old.cleared.containsKey(scenic.id), false);
      final second = CampaignProgress.decode(old.entered(scenic.id).encode());
      expect(second.legacyRoundDoorAccess, true);
      expect(second.unlocked(library, round), true);
      expect(
        CampaignProgress.decode(second.encode()).encode(),
        second.encode(),
      );
    }
    final onlyFirst = legacy(
      CampaignProgress().completed(
        library.byId('glowworm-cavern'),
        campaignRun(),
      ),
    );
    expect(onlyFirst.unlocked(library, round), false);
    expect(
      fresh.completed(scenic, campaignRun()).unlocked(library, round),
      true,
    );
  });
}
