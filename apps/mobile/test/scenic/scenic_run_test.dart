import 'dart:io';
import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/levels/scenic_stage.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';
import 'package:journalocracy_mobile/gameplay/scenic/scenic_run.dart';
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
  test('touch-only full route boards, travels, lands, commits ten scenes and finishes only at final exit', () {
    final r = ScenicRun(stage)..setPaused(false);
    var total = 0;
    for (var i = 0; i < 10; i++) {
      for (var tick = 0; tick < 14000 && !r.departure; tick++) {
        if (r.canBoard && r.x < r.leftLanding + 50) r.board();
        if (r.canLand && r.x > r.rightLanding - 110) r.land();
        r.step(const PlayerInputFrame(horizontal: 1));
        total++;
      }
      expect(
        r.departure,
        true,
        reason: 'Could not finish ${r.section.zone} at ${r.x}, ${r.ride}',
      );
      expect(r.world.deaths, 0);
      expect(r.completed, false);
      if (i < 9) {
        r.commitNext();
        expect(r.sectionIndex, i + 1);
        expect(r.snapshot()!.section, i + 1);
      } else {
        r.finish();
      }
    }
    expect(r.completed, true);
    expect(r.snapshot(), null);
    expect(total / 120, greaterThan(500));
    expect(r.completion.movement, isNotEmpty);
  });
  test('all scenes remain safe while idle, reversing and jumping at either boundary', () {
    final r = ScenicRun(stage);
    for (var i = 0; i < 10; i++) {
      r.inspect(i);
      r.setPaused(false);
      for (var tick = 0; tick < 1800; tick++) {
        r.step(
          PlayerInputFrame(
            horizontal: tick < 900 ? -1 : 0,
            jumpPressed: tick % 120 == 0,
            jumpHeld: tick % 120 < 30,
          ),
        );
      }
      expect(r.world.deaths, 0, reason: r.section.zone);
      expect(r.world.player.x, greaterThanOrEqualTo(32));
      expect(r.completed, false);
    }
  });
  test('pause freezes ride, moment and time; natural and skipped moments commit the same flags', () {
    final a = ScenicRun(stage)..setPaused(false),
        b = ScenicRun(stage)..setPaused(false);
    for (final r in [a, b]) {
      r.world.placeAtSafeSupport(x: r.momentX(0), feet: 480);
      r.enjoy();
      expect(r.cinematic, true);
    }
    a.setPaused(true);
    for (var t = 0; t < 120; t++) {
      a.step(const PlayerInputFrame(horizontal: 1));
    }
    expect(a.ticks, 0);
    expect(a.momentSeconds, 0);
    a.setPaused(false);
    a.finishMoment();
    for (var t = 0; t < 1081; t++) {
      b.step(PlayerInputFrame.idle);
    }
    expect(a.momentBits, b.momentBits);
    expect(a.x, b.x);
    expect(a.completed, false);
    expect(b.completed, false);
  });
  test('vehicle coast, brake, reverse and restore share safe movement instead of walking input', () {
    for (final index in [1, 2, 6]) {
      final r = ScenicRun(stage)
        ..inspect(index)
        ..setPaused(false);
      r.world.placeAtSafeSupport(x: r.leftLanding, feet: 480);
      r.board();
      for (var t = 0; t < 80; t++) {
        r.step(PlayerInputFrame.idle);
      }
      expect(r.ride, ScenicRide.riding);
      for (var t = 0; t < 600; t++) {
        r.step(const PlayerInputFrame(horizontal: 1));
      }
      final x = r.x;
      r.step(PlayerInputFrame.idle);
      expect(r.x, greaterThan(x));
      for (var t = 0; t < 500; t++) {
        r.step(PlayerInputFrame.idle);
      }
      expect(r.world.player.velocityX.abs(), lessThan(.01));
      final stopped = r.x;
      for (var t = 0; t < 150; t++) {
        r.step(const PlayerInputFrame(horizontal: -1));
      }
      expect(r.x, lessThan(stopped));
      expect(r.world.deaths, 0);
      final saved = r.snapshot()!;
      final restored = ScenicRun(stage)..restore(saved);
      expect(restored.paused, true);
      expect(restored.sectionIndex, index);
      expect(restored.world.deaths, 0);
    }
  });
  test('damaged, future-region and cross-stage resumes fail explicitly', () {
    final r = ScenicRun(stage);
    final row = r.snapshot()!.toJson();
    for (final change in [
      {'section': 10},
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
