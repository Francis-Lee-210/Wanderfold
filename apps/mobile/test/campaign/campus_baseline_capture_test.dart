// Run explicitly with flutter test; this is an evidence exporter, not runtime code.
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:crypto/crypto.dart';
import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/campaign/campaign_library.dart';
import 'package:journalocracy_mobile/campaign/campaign_progress.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_game.dart';
import 'package:journalocracy_mobile/gameplay/flame/level_paper_scene.dart';
import 'package:journalocracy_mobile/gameplay/level_screen.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';
import 'package:journalocracy_mobile/levels/level_json.dart';
import 'package:journalocracy_mobile/presentation/paper_theme.dart';

import 'approved_campaign_routes.dart';
import 'campaign_test.dart' show CampaignFileBundle, campaignRun;
import '../support/game_audio.dart';
import '../sensors/sensor_session_test.dart' show FakeDevice;

const baseline = '../../docs/evidence/2026-10-02-campus-comic-baseline';
const captureKey = ValueKey('campus-baseline');

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final output = Platform.environment['SWAYBOUND_CAMPUS_CAPTURE'];
  if (output == null) {
    test(
      'P0 evidence export is opt-in',
      () {},
      skip: 'Set SWAYBOUND_CAMPUS_CAPTURE to a new output directory.',
    );
    return;
  }
  late CampaignLibrary library;
  late List<OfficialLevel> stages;
  final records = <Map<String, Object?>>[];

  Future<void> write(String name, List<int> bytes) async {
    final file = File('$output/$name');
    if (await file.exists()) throw StateError('Refusing to overwrite $name');
    await file.parent.create(recursive: true);
    await file.writeAsBytes(bytes);
    records.add({
      'path': name,
      'sha256': sha256.convert(bytes).toString(),
      'bytes': bytes.length,
    });
  }

  Future<void> writeJson(String name, Object value) => write(
    name,
    utf8.encode('${const JsonEncoder.withIndent('  ').convert(value)}\n'),
  );

  Future<void> saveImage(String name, ui.Image image) async {
    final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
    await write(name, bytes.buffer.asUint8List());
    image.dispose();
  }

  setUpAll(() async {
    library = await CampaignLibrary.bundled(bundle: CampaignFileBundle());
    stages = library.story.where((level) => level.chapter <= 4).toList();
    expect(stages, hasLength(15));
    final frozen = jsonDecode(
      File('$baseline/stage-baseline.json').readAsStringSync(),
    ) as Map;
    for (final row in frozen['stages'] as List) {
      final level = library.byId(row['id'] as String);
      final document = LevelDocumentV2.parse(
        jsonDecode(File('$baseline/maps/${row['asset']}').readAsStringSync()),
      );
      expect(document.contentHash, row['contentHash']);
      expect(level.contentHash, document.contentHash);
      expect(level.title, row['runtimeTitle']);
    }
    final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
    for (final font in {
      'Roboto': 'Roboto-Regular.ttf',
      'MaterialIcons': 'MaterialIcons-Regular.otf',
    }.entries) {
      await (FontLoader(font.key)..addFont(
            File('$sdk/bin/cache/artifacts/material_fonts/${font.value}')
                .readAsBytes()
                .then(ByteData.sublistView),
          ))
          .load();
    }
  });

  test(
    'retain reproducible, explicitly synthetic progress and checkpoint samples',
    () async {
      var progress = CampaignProgress();
      await write('saves/fresh-v2.json', utf8.encode(progress.encode()));
      for (final stage in stages) {
        progress = progress.completed(stage, campaignRun());
      }
      await write(
        'saves/all-fifteen-cleared-v2.json',
        utf8.encode(progress.encode()),
      );
      expect(CampaignProgress.decode(progress.encode()).cleared.length, 15);
      final retired = OfficialLevel(
        id: 'three-bearings',
        chapter: 2,
        number: 2,
        laboratory: false,
        summary: 'Historical compatibility sample',
        briefing: const [],
        document: LevelDocumentV2.parse(
          jsonDecode(
            File('assets/levels/three-bearings.v2.json').readAsStringSync(),
          ),
        ),
      );
      final legacy = jsonDecode(
        progress.completed(retired, campaignRun()).entered(retired.id).encode(),
      ) as Map<String, dynamic>;
      legacy['schemaVersion'] = 1;
      legacy.remove('resumes');
      legacy.remove('checksum');
      legacy['checksum'] = sha256
          .convert(utf8.encode(canonicalLevelJson(legacy)))
          .toString();
      final legacyText = jsonEncode(legacy);
      expect(CampaignProgress.decode(legacyText).cleared.length, 16);
      await write(
        'saves/legacy-v1-with-retired-garden.json',
        utf8.encode(legacyText),
      );

      final routeResults = <Map<String, Object?>>[];
      for (final id in approvedCampaignIds) {
        final checkpoints = <LevelCheckpoint>[];
        final route = ApprovedCampaignRoute(
          id,
          onCheckpoint: (route) {
            checkpoints.add(route.sim.exportCheckpoint()!);
          },
        )..complete();
        expect(route.sim.phase, LevelPhase.completed);
        expect(route.sim.deaths, 0);
        expect(checkpoints, isNotEmpty);
        final stage = library.byId(id);
        var previous = CampaignProgress();
        for (final earlier in stages.takeWhile((level) => level.id != id)) {
          previous = previous.completed(earlier, campaignRun());
        }
        final sample = previous
            .entered(id)
            .checkpointSaved(id, checkpoints.last);
        final decoded = CampaignProgress.decode(sample.encode());
        final saved = decoded.resumes[id]!;
        final restored = LevelSimulation.fromV2(stage.document)
          ..restoreSavedCheckpoint(saved);
        expect(restored.paused, true);
        expect(restored.attempts, saved.attempts + 1);
        expect(restored.deaths, saved.deaths);
        expect(restored.ticks, saved.ticks);
        await write(
          'saves/$id-checkpoint-v2.json',
          utf8.encode(sample.encode()),
        );
        routeResults.add({
          'id': id,
          'contentHash': stage.contentHash,
          'ticks': route.sim.ticks,
          'deaths': route.sim.deaths,
          'attempts': route.sim.attempts,
          'checkpointCount': checkpoints.length,
          'inputOrigin': 'equivalent derived input; no hardware acquisition',
        });
      }
      await writeJson('route-results.json', routeResults);
    },
  );

  test(
    'capture all fifteen complete maps through the production paper renderer',
    () async {
      for (final stage in stages) {
        final document = stage.document;
        final sim = LevelSimulation.fromV2(document);
        for (var i = 0; i < 120; i++) {
          sim.step(PlayerInputFrame.idle);
        }
        final width = document.width * 32, height = document.height * 32;
        final scene = LevelPaperScene(
          terrain: document.terrain,
          columns: document.width,
          documentV2: document,
          simulation: sim,
          visibleBounds: () =>
              ui.Rect.fromLTWH(0, 0, width.toDouble(), height.toDouble()),
          hazardDirections: document.entities
              .where((e) => e.kind.name.startsWith('spike'))
              .map((e) => e.kind.name)
              .toList(),
        );
        scene.update(1 / 60);
        final recorder = ui.PictureRecorder();
        scene.render(ui.Canvas(recorder));
        final picture = recorder.endRecording();
        await saveImage(
          'maps/${stage.id}.png',
          await picture.toImage(width, height),
        );
        picture.dispose();
        scene.atlas.dispose();
      }
    },
  );

  testWidgets('capture fifteen real LevelScreen entry views at 844 by 390', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(844, 390);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    for (final stage in stages) {
      await tester.pumpWidget(
        MaterialApp(
          theme: paperTheme().copyWith(
            textTheme: paperTheme().textTheme.apply(fontFamily: 'Roboto'),
          ),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(
              padding: const EdgeInsets.fromLTRB(47, 0, 47, 21),
              viewPadding: const EdgeInsets.fromLTRB(47, 0, 47, 21),
            ),
            child: RepaintBoundary(key: captureKey, child: child!),
          ),
          home: LevelScreen.v2(
            document: stage.document,
            title: stage.title,
            instructions: stage.briefing,
            exitLabel: 'Return to journey',
            audio: AudioProbe(),
            sensorDevice: FakeDevice.new,
          ),
        ),
      );
      for (var i = 0; i < 60; i++) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      final game = tester
          .widget<GameWidget<LevelGame>>(find.byType(GameWidget<LevelGame>))
          .game!;
      expect(game.contentHash, stage.contentHash);
      expect(game.isLoaded, true);
      expect(tester.takeException(), isNull);
      final boundary = tester.renderObject<RenderRepaintBoundary>(
        find.byKey(captureKey),
      );
      await tester.runAsync(() async {
        await saveImage('screens/${stage.id}.png', await boundary.toImage());
      });
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    }
  });

  tearDownAll(() async {
    await writeJson('capture-index.json', {
      'sourceCommit': 'f9633a8e37c7782a4d1088ea09a8ef485c78dcdd',
      'evidenceKind':
          'Flutter test renderer, real LevelScreen and LevelPaperScene',
      'hardware':
          'Injected FakeDevice without readings; AudioProbe; no physical play',
      'saveProvenance':
          'Synthetic codec/route fixtures; not a backup of user progress',
      'screens': '844x390 at DPR 1; safe area 47/0/47/21; entry only',
      'maps': 'Full map at tile size 32; idle input for 120 ticks; initial mechanism states',
      'files': [...records],
    });
  });
}
