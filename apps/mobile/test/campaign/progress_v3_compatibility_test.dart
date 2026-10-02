import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_controller.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/campaign/campaign_storage.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';

import 'campaign_test.dart'
    show CampaignFileBundle, MemoryCampaignStorage, campaignRun;
import 'checkpoint_resume_test.dart'
    show checkpointRoom, checkpointStage, reachedCheckpoint, resign;

Map<String, Object?> scenicCheckpoint() => {
  'version': 2,
  'rules': 'swaybound-1/section-checkpoint-1',
  'contentHash': 'a' * 64,
  'section': 2,
  'ticks': 120,
  'attempts': 1,
  'deaths': 0,
  'inputModes': ['movement:touch'],
  'local': null,
  'scenicMark': 1,
  'scenicFurthest': 185.5,
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (final access in [false, true]) {
    test(
      'v3 reload and subsequent saving preserve absent scenic progress and legacy access $access',
      () async {
        final room = checkpointRoom();
        final stage = checkpointStage(room);
        final checkpoint = reachedCheckpoint(room).exportCheckpoint()!;
        final body = jsonDecode(
          CampaignProgress()
              .completed(stage, campaignRun())
              .checkpointSaved(stage.id, checkpoint)
              .encode(),
        ) as Map<String, dynamic>;
        body['schemaVersion'] = 3;
        body['legacyRoundDoorAccess'] = access;
        (body['resumes'] as Map)['nz-scenic-journey'] = scenicCheckpoint();
        body['lastStage'] = 'nz-scenic-journey';
        final directory = await Directory.systemTemp.createTemp('campaign-v3-');
        addTearDown(() => directory.delete(recursive: true));
        await File('${directory.path}/progress-0.json')
            .writeAsString(resign(body));
        final library = CampaignLibrary(
          chapters: {1: 'Fixture'},
          levels: [stage],
        );
        final controller = CampaignController(
          library: () async => library,
          storage: () async => FileCampaignStorage(directory),
        );
        addTearDown(controller.dispose);
        await controller.load();
        expect(controller.readFailed, false);
        expect(controller.error, isNull);
        expect(controller.resumeWarnings, isEmpty);
        expect(controller.resumeFor(stage)!.toJson(), checkpoint.toJson());
        expect(
          controller.progress.resumes['nz-scenic-journey']!.toJson(),
          scenicCheckpoint(),
        );
        controller.enter(stage);
        await controller.retrySave();
        expect(await controller.saveCheckpoint(stage, checkpoint), true);
        controller.complete(stage, campaignRun());
        await controller.retrySave();
        final saved = (await FileCampaignStorage(directory).read()).progress;
        final row = jsonDecode(saved.encode()) as Map;
        expect(row['schemaVersion'], 3);
        expect(row['legacyRoundDoorAccess'], access);
        expect(
          saved.resumes['nz-scenic-journey']!.toJson(),
          scenicCheckpoint(),
        );
        expect(saved.cleared[stage.id]!.clears, 2);
        expect(saved.resumes.containsKey(stage.id), false);
        for (final merged in [
          saved.mergeSession(CampaignProgress()),
          CampaignProgress().mergeSession(saved),
        ]) {
          expect(jsonDecode(merged.encode())['schemaVersion'], 3);
          expect(merged.legacyRoundDoorAccess, access);
        }
      },
    );
  }

  test('v3 validates its access flag and scenic values; future saves stay protected', () async {
    final progress = CampaignProgress(
      legacyRoundDoorAccess: true,
      resumes: {
        'nz-scenic-journey': LevelCheckpoint.decode(scenicCheckpoint()),
      },
    );
    final row = jsonDecode(progress.encode()) as Map<String, dynamic>;
    row['legacyRoundDoorAccess'] = 'true';
    expect(() => CampaignProgress.decode(resign(row)), throwsFormatException);
    for (final invalid in [-1, 2049, '185']) {
      final broken = scenicCheckpoint()..['scenicFurthest'] = invalid;
      expect(() => LevelCheckpoint.decode(broken), throwsFormatException);
    }
    final directory = await Directory.systemTemp.createTemp('campaign-future-');
    addTearDown(() => directory.delete(recursive: true));
    await File('${directory.path}/progress-0.json')
        .writeAsString(progress.encode());
    final future = File('${directory.path}/progress-1.json');
    const untouched = '{"schemaVersion":4,"keep":"future data"}';
    await future.writeAsString(untouched);
    final storage = FileCampaignStorage(directory);
    await expectLater(storage.read(), throwsFormatException);
    await expectLater(
      storage.write(progress.entered('firstlight-quay')),
      throwsFormatException,
    );
    expect(await future.readAsString(), untouched);
  });

  final diagnostic = Platform.environment['SWAYBOUND_PROGRESS_DIAGNOSTIC'];
  test(
    'local device diagnostic copies load without changing any resume or clear',
    () async {
      final library = await CampaignLibrary.bundled(
        bundle: CampaignFileBundle(),
      );
      for (var slot = 0; slot < 2; slot++) {
        final file = File('$diagnostic/progress-$slot.json');
        final text = await file.readAsString();
        final original = jsonDecode(text) as Map;
        final decoded = CampaignProgress.decode(text);
        expect(decoded.invalidResumes, isEmpty);
        final storage = MemoryCampaignStorage()..value = decoded;
        final controller = CampaignController(
          library: () async => library,
          storage: () async => storage,
        );
        addTearDown(controller.dispose);
        await controller.load();
        expect(controller.error, isNull);
        expect(controller.readFailed, false);
        expect(controller.resumeWarnings, isEmpty);
        final encoded = jsonDecode(controller.progress.encode()) as Map;
        expect(encoded, original);
        expect(await file.readAsString(), text);
      }
    },
    skip: diagnostic == null
        ? 'Local private diagnostic files are opt-in and never committed.'
        : false,
  );
}
