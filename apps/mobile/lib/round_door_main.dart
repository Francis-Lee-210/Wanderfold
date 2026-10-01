import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

import 'levels/round_door_stage.dart';
import 'presentation/paper_theme.dart';
import 'preferences/preferences_controller.dart';
import 'preferences/preferences_scope.dart';
import 'preferences/preferences_storage.dart';
import 'preferences/player_preferences.dart';
import 'campaign/campaign_progress.dart';
import 'campaign/campaign_storage.dart';
import 'gameplay/round_door/round_door_page.dart';
import 'gameplay/round_door/round_door_controller.dart';
import 'gameplay/round_door/round_door_run.dart';

/// Production-stage inspection target. Native saves use the same two-slot
/// codec in a separate directory; this cannot unlock or overwrite the journey.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  final preferences = PreferencesController(
    storage: kIsWeb ? () async => _SessionPreferences() : null,
  );
  await preferences.load();
  runApp(
    PreferencesScope(
      controller: preferences,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: paperTheme(),
        home: kReleaseMode
            ? const Scaffold(
                body: Center(
                  child: Text(
                    'Use a debug or profile build for the isolated 5-4 inspection.',
                  ),
                ),
              )
            : const _Preview(),
      ),
    ),
  );
}

class _Preview extends StatefulWidget {
  const _Preview();
  @override
  State<_Preview> createState() => _PreviewState();
}

class _PreviewState extends State<_Preview> {
  late final Future<Widget> page = _load();
  Future<Widget> _load() async {
    final stage = await RoundDoorStage.load(rootBundle.loadString);
    FileCampaignStorage? storage;
    var progress = CampaignProgress();
    if (!kIsWeb) {
      final support = await getApplicationSupportDirectory();
      storage = FileCampaignStorage(
        Directory('${support.path}/swaybound/round-door-production-preview'),
      );
      progress = (await storage.read()).progress;
    }
    Future<bool> save(checkpoint) async {
      progress = progress.checkpointSaved(stage.id, checkpoint);
      if (storage != null) await storage.write(progress);
      return true;
    }

    String? resumeNotice;
    var resume = progress.resumes[stage.id];
    if (resume != null) {
      try {
        RoundDoorRun.validateSaved(stage, resume);
      } on FormatException {
        // Keep the old slot on disk; changed layouts start a fresh preview.
        resume = null;
        resumeNotice = 'This inspection build changed the route. Start a fresh 5-4 run; your Chapter 5 journey is unchanged.';
      }
    }
    final controller = RoundDoorController(
      stage: stage,
      checkpoint: resume,
      resumeNotice: resumeNotice,
      saveCheckpoint: save,
      onCompleted: (_) {},
    );
    if (kIsWeb) {
      final index =
          int.tryParse(Uri.base.queryParameters['section'] ?? '') ?? 0;
      if (index > 0 && index < stage.sections.length) {
        controller.run.inspectSection(index);
      }
    }
    return RoundDoorPage(diagnostics: true, controller: controller);
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<Widget>(
    future: page,
    builder: (context, snapshot) => snapshot.hasData
        ? snapshot.requireData
        : Scaffold(
            body: Center(
              child: snapshot.hasError
                  ? Text('Could not open preview: ${snapshot.error}')
                  : const CircularProgressIndicator(),
            ),
          ),
  );
}

class _SessionPreferences implements PreferencesStorage {
  PlayerPreferences value = const PlayerPreferences();
  @override
  Future<PlayerPreferences> read() async => value;
  @override
  Future<void> write(PlayerPreferences next) async => value = next;
  @override
  Future<void> preserveUnreadable() async {}
}
