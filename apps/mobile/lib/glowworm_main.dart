import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

import 'campaign/campaign_library.dart';
import 'preferences/preferences_controller.dart';
import 'preferences/preferences_scope.dart';
import 'preferences/preferences_storage.dart';
import 'preferences/player_preferences.dart';
import 'campaign/campaign_progress.dart';
import 'campaign/campaign_storage.dart';
import 'gameplay/glowworm/glowworm_page.dart';
import 'gameplay/glowworm/glowworm_controller.dart';
import 'gameplay/glowworm/sectioned_run.dart';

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
        theme: ThemeData(useMaterial3: true),
        home: kReleaseMode
            ? const Scaffold(
                body: Center(
                  child: Text('Use the campaign in release builds.'),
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
    final library = await CampaignLibrary.bundled(),
        level = library.byId('glowworm-cavern');
    FileCampaignStorage? storage;
    var progress = CampaignProgress();
    if (!kIsWeb) {
      final support = await getApplicationSupportDirectory();
      storage = FileCampaignStorage(
        Directory('${support.path}/swaybound/glowworm-production-preview'),
      );
      progress = (await storage.read()).progress;
    }
    Future<bool> save(checkpoint) async {
      progress = progress.checkpointSaved(level.id, checkpoint);
      if (storage != null) await storage.write(progress);
      return true;
    }

    var resume = progress.resumes[level.id];
    if (resume != null) {
      try {
        SectionedRun.validateSaved(level.sectioned!, resume);
      } on FormatException {
        // Keep the old slot on disk; changed layouts start a fresh preview.
        resume = null;
      }
    }
    final controller = GlowwormController(
      stage: level.sectioned!,
      checkpoint: resume,
      saveCheckpoint: save,
      onCompleted: (run) {
        progress = progress.completed(level, run);
      },
    );
    if (kIsWeb) {
      final index =
          int.tryParse(Uri.base.queryParameters['section'] ?? '') ?? 0;
      if (index > 0 && index < level.sectioned!.sections.length) {
        controller.run.inspectSection(index);
      }
    }
    return GlowwormPage(
      diagnostics: true,
      stage: level.sectioned!,
      controller: controller,
      saveCheckpoint: save,
      onCompleted: (_) {},
    );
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
