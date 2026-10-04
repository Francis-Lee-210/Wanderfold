import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../gameplay/level_screen.dart';
import '../gameplay/run_completion.dart';
import '../gameplay/glowworm/glowworm_controller.dart';
import '../gameplay/glowworm/gouache_assets.dart';
import '../story/story_catalogue.dart';
import '../story/story_player_page.dart';
import '../story/story_gallery_page.dart';
import '../story/story_replay_strip.dart';
import '../presentation/platform_layout.dart';
import '../gameplay/campus/campus_appearance.dart';
import '../gameplay/level_menu.dart';
import '../gameplay/world/level_checkpoint.dart';
import '../gameplay/glowworm/glowworm_page.dart';
import '../gameplay/alpine/alpine_controller.dart';
import '../gameplay/alpine/alpine_page.dart';
import '../gameplay/round_door/round_door_page.dart';
import '../gameplay/scenic/scenic_page.dart';
import '../gameplay/scenic/scenic_controller.dart';
import '../gameplay/round_door/round_door_controller.dart';
import '../presentation/paper_palette.dart';
import 'campaign_controller.dart';
import 'campaign_audio_notice.dart';
import 'campaign_library.dart';
import 'campaign_stage_card.dart';
import 'campaign_stage_guide.dart';

class CampaignPage extends StatefulWidget {
  const CampaignPage({super.key, required this.controller});
  final CampaignController controller;
  @override
  State<CampaignPage> createState() => _CampaignPageState();
}

class _CampaignPageState extends State<CampaignPage> {
  final _stagesScroll = ScrollController(keepScrollOffset: false);
  bool _opening = false;
  bool _alignSelection = true;
  int? _chapter;
  String? _selectedId;
  String? _lastSuggestion;

  @override
  void initState() {
    super.initState();
    unawaited(widget.controller.stories.initialize());
  }

  @override
  void dispose() {
    _stagesScroll.dispose();
    super.dispose();
  }

  Future<void> _open(OfficialLevel level) async {
    if (_opening || !widget.controller.canPlay(level)) return;
    setState(() {
      _opening = true;
      _chapter = level.chapter;
      _selectedId = level.id;
    });
    try {
      await openOfficialLevel(context, widget.controller, level);
    } finally {
      if (mounted) {
        setState(() {
          _opening = false;
          // Next replaces this route, so its future can end before the
          // subsequent run. Keep following progress instead of pinning an ID.
          _chapter = null;
          _selectedId = null;
          _alignSelection = true;
        });
      }
    }
  }

  Future<void> _startOver(OfficialLevel level) async {
    if (_opening) return;
    final confirmed = await showDialog<bool>(
      context: context,
      barrierColor: LevelMenuPanel.barrierColor,
      builder: (context) => LevelMenuDialog(
        title: 'Start this stage again?',
        footer: OutlinedButton.icon(
          onPressed: () => Navigator.pop(context, false),
          icon: const Icon(Icons.arrow_back),
          label: const Text('Cancel'),
        ),
        children: [
          const Text(
            'Clears this stage’s saved checkpoint. Completed stages and best results stay saved.',
          ),
          OutlinedButton.icon(
            style: LevelMenuPanel.warningStyle,
            onPressed: () => Navigator.pop(context, true),
            icon: const Icon(Icons.restart_alt),
            label: const Text('Start from beginning'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => _opening = true);
    final saved = await widget.controller.saveCheckpoint(level, null);
    if (!mounted) return;
    setState(() => _opening = false);
    if (saved) await _open(level);
  }

  Future<void> _guide(OfficialLevel level) async {
    final start = await showCampaignStageGuide(
      context,
      widget.controller,
      level,
    );
    if (start == true && mounted) await _open(level);
  }

  Future<void> _information() async {
    final reset = await showDialog<bool>(
      context: context,
      barrierColor: LevelMenuPanel.barrierColor,
      builder: (context) => LevelMenuDialog(
        title: 'Journey information',
        footer: OutlinedButton.icon(
          onPressed: () => Navigator.pop(context, false),
          icon: const Icon(Icons.arrow_back),
          label: const Text('Close'),
        ),
        children: [
          const Text(
            'Play offline. Touch alternatives earn the same progress. Use a stage’s info button whenever you want its guide.',
          ),
          ListenableBuilder(
            listenable: widget.controller,
            builder: (context, _) =>
                CampaignSaveStatus(controller: widget.controller),
          ),
          OutlinedButton.icon(
            style: LevelMenuPanel.warningStyle,
            onPressed: widget.controller.loading || widget.controller.saving
                ? null
                : () => Navigator.pop(context, true),
            icon: const Icon(Icons.restart_alt),
            label: const Text('Reset journey progress'),
          ),
        ],
      ),
    );
    if (reset == true && mounted) await _reset();
  }

  Future<void> _reset() async {
    final confirm = await showDialog<bool>(
      context: context,
      barrierColor: LevelMenuPanel.barrierColor,
      builder: (context) => LevelMenuDialog(
        title: 'Start a new journey?',
        footer: OutlinedButton.icon(
          onPressed: () => Navigator.pop(context, false),
          icon: const Icon(Icons.arrow_back),
          label: const Text('Keep progress'),
        ),
        children: [
          const Text(
            'Reset cleared stages, saved checkpoints, story unlocks and best results on this device. Your settings, workshop maps and playtest reports are kept.',
          ),
          OutlinedButton.icon(
            style: LevelMenuPanel.warningStyle,
            onPressed: () => Navigator.pop(context, true),
            icon: const Icon(Icons.restart_alt),
            label: const Text('Reset progress'),
          ),
        ],
      ),
    );
    if (confirm == true) {
      await widget.controller.stories.reset();
      if (mounted && widget.controller.error == null) {
        setState(() {
          _chapter = null;
          _selectedId = null;
          _alignSelection = true;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: PaperPalette.mist,
    body: SafeArea(
      child: ListenableBuilder(
        listenable: widget.controller,
        builder: (context, _) {
          final controller = widget.controller;
          final library = controller.library;
          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1040),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _header(library),
                  if (library == null)
                    Expanded(
                      child: Center(
                        child: controller.loading
                            ? const CircularProgressIndicator()
                            : Padding(
                                padding: const EdgeInsets.all(24),
                                child: CampaignSaveStatus(
                                  controller: controller,
                                ),
                              ),
                      ),
                    )
                  else
                    Expanded(child: _journey(library)),
                ],
              ),
            ),
          );
        },
      ),
    ),
  );

  Widget _header(CampaignLibrary? library) {
    final cleared = library?.story
        .where((e) => widget.controller.progress.cleared.containsKey(e.id))
        .length;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6),
      child: Row(
        children: [
          IconButton(
            tooltip: 'Back to home',
            onPressed: Navigator.canPop(context)
                ? () => Navigator.pop(context)
                : null,
            icon: const Icon(Icons.arrow_back_rounded),
          ),
          const SizedBox(width: 4),
          const Expanded(
            child: Text(
              'Your journey',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: 'Georgia',
                fontSize: 23,
                fontWeight: FontWeight.w700,
                color: PaperPalette.ink,
              ),
            ),
          ),
          if (library != null)
            Semantics(
              label: '$cleared of ${library.story.length} story stages cleared',
              child: ExcludeSemantics(
                child: Text(
                  '$cleared / ${library.story.length}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: PaperPalette.ink,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
          if (!adaptiveAndroidMenus) const SizedBox(width: 8),
          if (adaptiveAndroidMenus)
            IconButton(
              tooltip: 'Story gallery',
              onPressed: () => Navigator.push<void>(
                context,
                MaterialPageRoute(
                  builder: (_) =>
                      StoryGalleryPage(controller: widget.controller),
                ),
              ),
              icon: const Icon(Icons.auto_stories_outlined),
            ),
          IconButton(
            tooltip: 'Journey information',
            onPressed: _information,
            icon: const Icon(Icons.info_outline_rounded),
          ),
        ],
      ),
    );
  }

  Widget _journey(CampaignLibrary library) {
    final controller = widget.controller;
    final next = controller.progress.suggested(library);
    if (_chapter == null && _selectedId == null && _lastSuggestion != next.id) {
      _lastSuggestion = next.id;
      _alignSelection = true;
    }
    final chapters = library.chapters.entries
        .where((chapter) => library.story.any((e) => e.chapter == chapter.key))
        .toList();
    final chapter = _chapter ?? next.chapter;
    final rows = library.levels.where((e) => e.chapter == chapter).toList();
    final selected = rows.firstWhere(
      (e) => e.id == _selectedId,
      orElse: () =>
          rows.firstWhere((e) => e.id == next.id, orElse: () => rows.first),
    );
    final grid = LayoutBuilder(
      builder: (context, constraints) {
        final scale = MediaQuery.textScalerOf(context).scale(16) / 16;
        final columns =
            constraints.maxWidth >= (adaptiveAndroidMenus ? 420 : 450) * scale
            ? 2
            : 1;
        final extent = columns == 1
            ? 74.0 + math.max(0, scale - 1) * 52
            : (constraints.maxHeight < (adaptiveAndroidMenus ? 204 : 180)
                      ? 74.0
                      : 94.0) +
                  math.max(0, scale - 1) * 64;
        if (_alignSelection) {
          _alignSelection = false;
          final row = rows.indexOf(selected) ~/ columns;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted || !_stagesScroll.hasClients) return;
            final position = _stagesScroll.position;
            _stagesScroll.jumpTo(
              (row * (extent + 8)).clamp(0.0, position.maxScrollExtent),
            );
          });
        }
        return Scrollbar(
          controller: _stagesScroll,
          thumbVisibility: true,
          child: GridView.builder(
            key: ValueKey('campaign-stages-$chapter'),
            controller: _stagesScroll,
            padding: const EdgeInsets.only(right: 6, bottom: 4),
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: columns,
              mainAxisExtent: extent,
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
            ),
            itemCount: rows.length,
            itemBuilder: (context, index) {
              final level = rows[index];
              final record = controller.progress.cleared[level.id];
              return CampaignStageCard(
                key: ValueKey('campaign-card-${level.id}'),
                level: level,
                selected: selected.id == level.id,
                unlocked: controller.canPlay(level),
                cleared: record != null,
                updated:
                    record != null && record.contentHash != level.contentHash,
                onSelect: () => setState(() => _selectedId = level.id),
                onGuide: () => _guide(level),
              );
            },
          ),
        );
      },
    );
    if (!adaptiveAndroidMenus) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _chapters(library, chapters, chapter),
            const SizedBox(height: 8),
            Expanded(child: grid),
            if (controller.error != null) _saveWarning(),
            StoryReplayStrip(controller: controller, chapter: chapter),
            _launch(selected),
          ],
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final scale = MediaQuery.textScalerOf(context).scale(16) / 16;
          final rail =
              constraints.maxWidth >= 560 * scale &&
              constraints.maxHeight < 340;
          final stages = Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: grid),
              if (controller.error != null) _saveWarning(),
              _launch(selected),
            ],
          );
          if (rail) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  width: constraints.maxWidth < 720 ? 116 : 156,
                  child: SingleChildScrollView(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 8),
                        Text(
                          '$chapter · ${library.chapters[chapter]}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Wrap(
                          children: [
                            for (final entry in chapters)
                              _chapterButton(
                                tooltip: '${entry.key} · ${entry.value}',
                                selected: chapter == entry.key,
                                child: Text('${entry.key}'),
                                onPressed: () => setState(() {
                                  _chapter = entry.key;
                                  _selectedId = null;
                                  _alignSelection = true;
                                }),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(child: stages),
              ],
            );
          }
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _chapters(library, chapters, chapter),
              const SizedBox(height: 8),
              Expanded(child: stages),
            ],
          );
        },
      ),
    );
  }

  Widget _chapters(
    CampaignLibrary library,
    List<MapEntry<int, String>> chapters,
    int selected,
  ) => Container(
    padding: const EdgeInsets.only(left: 12, right: 4),
    decoration: BoxDecoration(
      color: PaperPalette.paper.withValues(alpha: .7),
      border: const Border(
        bottom: BorderSide(color: PaperPalette.ink, width: 1),
      ),
    ),
    child: Row(
      children: [
        Expanded(
          child: Text(
            '$selected · ${library.chapters[selected]}',
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 16,
              height: 1.15,
              fontWeight: FontWeight.w700,
              color: PaperPalette.ink,
            ),
          ),
        ),
        const SizedBox(width: 8),
        for (final chapter in chapters)
          _chapterButton(
            tooltip: '${chapter.key} · ${chapter.value}',
            selected: selected == chapter.key,
            child: Text('${chapter.key}'),
            onPressed: () => setState(() {
              _chapter = chapter.key;
              _selectedId = null;
              _alignSelection = true;
            }),
          ),
      ],
    ),
  );

  Widget _chapterButton({
    required String tooltip,
    required bool selected,
    required Widget child,
    required VoidCallback onPressed,
  }) => Semantics(
    selected: selected,
    child: Tooltip(
      message: tooltip,
      child: TextButton(
        onPressed: onPressed,
        style: TextButton.styleFrom(
          minimumSize: const Size(48, 48),
          maximumSize: const Size(48, double.infinity),
          padding: EdgeInsets.zero,
          foregroundColor: selected ? PaperPalette.paper : PaperPalette.ink,
          backgroundColor: selected ? PaperPalette.ink : Colors.transparent,
          shape: const RoundedRectangleBorder(),
          textStyle: Theme.of(context).textTheme.labelLarge
              ?.copyWith(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        child: child,
      ),
    ),
  );

  Widget _saveWarning() {
    final controller = widget.controller;
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Row(
        children: [
          const Icon(Icons.warning_amber_rounded, color: PaperPalette.danger),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              controller.readFailed
                  ? 'Saved progress unavailable'
                  : 'Progress not saved',
              style: const TextStyle(fontSize: 12, color: PaperPalette.ink),
            ),
          ),
          TextButton(
            onPressed: controller.loading || controller.saving
                ? null
                : controller.readFailed
                ? controller.load
                : controller.retrySave,
            child: Text(
              controller.readFailed ? 'Retry loading' : 'Retry saving',
            ),
          ),
        ],
      ),
    );
  }

  Widget _launch(OfficialLevel selected) {
    final unlocked = widget.controller.canPlay(selected);
    final cleared = widget.controller.progress.cleared.containsKey(selected.id);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: Text(
              selected.title,
              key: const ValueKey('campaign-selected-stage'),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: PaperPalette.ink,
                fontSize: 14,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (widget.controller.resumeFor(selected) != null)
            IconButton(
              tooltip: 'Start from beginning',
              onPressed: unlocked && !_opening
                  ? () => _startOver(selected)
                  : null,
              icon: const Icon(Icons.restart_alt),
            ),
          const SizedBox(width: 12),
          FilledButton.icon(
            key: const ValueKey('campaign-start'),
            onPressed: unlocked && !_opening ? () => _open(selected) : null,
            style: FilledButton.styleFrom(
              minimumSize: const Size(144, 48),
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              backgroundColor: PaperPalette.light,
              foregroundColor: PaperPalette.ink,
            ),
            icon: Icon(
              unlocked ? Icons.play_arrow_rounded : Icons.lock_outline_rounded,
            ),
            label: Text(
              !unlocked
                  ? 'Stage locked'
                  : widget.controller.resumeFor(selected) != null
                  ? 'Continue stage'
                  : cleared
                  ? 'Play again'
                  : 'Start stage',
            ),
          ),
        ],
      ),
    );
  }
}

class CampaignSaveStatus extends StatelessWidget {
  const CampaignSaveStatus({super.key, required this.controller});
  final CampaignController controller;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(
        controller.loading
            ? 'Opening your journey…'
            : controller.saving
            ? 'Saving progress…'
            : controller.dirty
            ? 'Progress is active for this session.'
            : controller.progress.generation > 0
            ? 'Progress saved on this device.'
            : 'Your journey is ready.',
      ),
      if (controller.recovered)
        const Text('Recovered the previous valid progress copy.'),
      if (controller.error case final String error) ...[
        Text(
          error,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
        OutlinedButton(
          onPressed: controller.loading || controller.saving
              ? null
              : controller.library == null || controller.readFailed
              ? controller.load
              : controller.retrySave,
          child: Text(
            controller.library == null || controller.readFailed
                ? 'Retry loading progress'
                : 'Retry saving progress',
          ),
        ),
      ],
    ],
  );
}

Future<void> openOfficialJourney(
  BuildContext context,
  CampaignController campaign,
) async {
  final stories = campaign.stories;
  if (stories.openingJourney || stories.sessionActive) return;
  stories.openingJourney = true;
  try {
    final ready = await Navigator.of(context).push<bool>(
      PageRouteBuilder<bool>(
        pageBuilder: (_, _, _) => const CampaignAudioNotice(),
        transitionDuration: Duration.zero,
        reverseTransitionDuration: Duration.zero,
      ),
    );
    if (ready != true || !context.mounted) return;
    await stories.initialize();
    if (!context.mounted) return;
    var pending = stories.progress.pending;
    if (pending == null) {
      for (final index in [2, 3, 5]) {
        if (stories.unlocked(index) &&
            !stories.handled(index) &&
            await stories.queue(index)) {
          break;
        }
      }
      pending = stories.progress.pending;
    }
    if (pending != null && pending.id != storyIds[4]) {
      final index = storyIds.indexOf(pending.id);
      if (!context.mounted || !await presentStory(context, stories, index)) {
        return;
      }
      if (index != 1) await stories.handedOff(pending.id);
    } else if (pending == null && await stories.queue(0)) {
      if (!context.mounted || !await presentStory(context, stories, 0)) return;
      await stories.handedOff(storyIds[0]);
    }
    if (!context.mounted) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => CampaignPage(controller: campaign),
      ),
    );
  } finally {
    stories.openingJourney = false;
  }
}

Future<void> openOfficialLevel(
  BuildContext context,
  CampaignController controller,
  OfficialLevel level, {
  bool replace = false,
}) async {
  if (!controller.canPlay(level)) return;
  GouacheAssets? preparedEntrance;
  await controller.stories.initialize();
  if (!context.mounted || !controller.canPlay(level)) return;
  final pending = controller.stories.progress.pending;
  if (pending != null && ![storyIds[1], storyIds[4]].contains(pending.id)) {
    final index = storyIds.indexOf(pending.id);
    if (!await presentStory(context, controller.stories, index)) return;
    await controller.stories.handedOff(pending.id);
    if (!context.mounted) return;
  }
  if (level.id == 'glowworm-cavern') {
    final queued = await controller.stories.queue(1);
    if (!context.mounted) return;
    if (queued) {
      // Prepare the actual stage artwork while its input/timeline do not yet
      // exist. The stage adopts these same images after the painted last shot.
      try {
        preparedEntrance = await GouacheAssets.load(chapterCues: true);
      } catch (_) {
        // The normal stage loader retains its visible error/retry behaviour.
      }
      if (!context.mounted ||
          !await presentStory(context, controller.stories, 1)) {
        preparedEntrance?.dispose();
        return;
      }
    }
    if (!context.mounted) {
      preparedEntrance?.dispose();
      return;
    }
  }
  final checkpoint = controller.resumeFor(level);
  final warning = controller.resumeWarnings[level.id];
  if (warning != null) {
    await showDialog<void>(
      context: context,
      barrierColor: LevelMenuPanel.barrierColor,
      builder: (context) => LevelMenuDialog(
        title: 'Checkpoint unavailable',
        footer: FilledButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('OK'),
        ),
        children: [Text(warning)],
      ),
    );
    if (!context.mounted) {
      preparedEntrance?.dispose();
      return;
    }
  }
  controller.enter(level);
  if (level.id == 'glowworm-cavern' && controller.stories.handled(1)) {
    await controller.stories.handedOff(storyIds[1]);
    if (!context.mounted) {
      preparedEntrance?.dispose();
      return;
    }
  }
  final route = MaterialPageRoute<void>(
    builder: (_) => _CampaignPlayPage(
      level: level,
      controller: controller,
      checkpoint: checkpoint,
      preparedEntrance: preparedEntrance,
    ),
  );
  if (replace) {
    await Navigator.of(context).pushReplacement(route);
  } else {
    await Navigator.of(context).push(route);
  }
}

class _CampaignPlayPage extends StatefulWidget {
  const _CampaignPlayPage({
    required this.level,
    required this.controller,
    this.checkpoint,
    this.preparedEntrance,
  });
  final GouacheAssets? preparedEntrance;
  final LevelCheckpoint? checkpoint;
  final OfficialLevel level;
  final CampaignController controller;
  @override
  State<_CampaignPlayPage> createState() => _CampaignPlayPageState();
}

class _CampaignPlayPageState extends State<_CampaignPlayPage> {
  bool _opening = false;
  bool _storyBlocking = false;
  GlowwormController? _glowworm;
  AlpineController? _alpine;
  RoundDoorController? _roundDoor;
  ScenicController? _scenic;

  @override
  void initState() {
    super.initState();
    if (widget.level.sectioned case final stage?) {
      _glowworm = GlowwormController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: _completed,
      )..assets = widget.preparedEntrance;
    }
    if (widget.level.scenic case final stage?) {
      _scenic = ScenicController(
        resumeStoryDeparture:
            widget.controller.stories.progress.pending?.id == storyIds[4],
        beforeTowerDeparture: _towerStory,
        onOrchardCommitted: () =>
            widget.controller.stories.handedOff(storyIds[4]),
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: _completed,
      );
    }
    if (widget.level.roundDoor case final stage?) {
      _roundDoor = RoundDoorController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: _completed,
      );
    }
    if (widget.level.alpine case final stage?) {
      _alpine = AlpineController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: _completed,
      );
    }
  }

  int? get _completionStory => switch (widget.level.id) {
    'glowworm-cavern' => 2,
    'alpine-ascent' => 3,
    'round-door-journey' => 5,
    _ => null,
  };

  void _completed(RunCompletion run) {
    if (_storyBlocking) return;
    widget.controller.complete(widget.level, run);
    if (_completionStory != null) {
      setState(() => _storyBlocking = true);
      unawaited(_afterClear());
    }
  }

  Future<void> _afterClear() async {
    try {
      await widget.controller.retrySave();
      await _glowworm?.pause(save: false);
      await _alpine?.pause(save: false);
      await _roundDoor?.pause(save: false);
      final stories = widget.controller.stories;
      await stories.reconcile();
      final index = _completionStory!;
      final queued = await stories.queue(index);
      if (!mounted) return;
      if (queued && await presentStory(context, stories, index)) {
        await stories.handedOff(storyIds[index]);
      }
    } finally {
      if (mounted) setState(() => _storyBlocking = false);
    }
  }

  Future<bool> _towerStory() async {
    final stories = widget.controller.stories;
    if (stories.handled(4)) return true;
    final queued = await stories.queue(4, towerDeparture: true);
    if (!mounted) return false;
    return queued && await presentStory(context, stories, 4);
  }

  Widget _completionDetails(BuildContext context) {
    final next = widget.controller.library!.next(widget.level);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CampaignSaveStatus(controller: widget.controller),
        if (_completionStory != null &&
            !widget.controller.stories.handled(_completionStory!))
          FilledButton(
            onPressed: _storyBlocking
                ? null
                : () {
                    setState(() => _storyBlocking = true);
                    unawaited(_afterClear());
                  },
            child: const Text('Continue story'),
          ),
        if (next != null)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: FilledButton(
              onPressed:
                  _opening ||
                      _storyBlocking ||
                      (_completionStory != null &&
                          !widget.controller.stories.handled(
                            _completionStory!,
                          )) ||
                      !widget.controller.canPlay(next)
                  ? null
                  : () async {
                      setState(() => _opening = true);
                      try {
                        await openOfficialLevel(
                          context,
                          widget.controller,
                          next,
                          replace: true,
                        );
                      } finally {
                        if (mounted) setState(() => _opening = false);
                      }
                    },
              child: Text('Next · ${next.title}'),
            ),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.controller,
    builder: (context, _) {
      if (_scenic case final controller?) {
        return ScenicPage(
          controller: controller,
          title: widget.level.title,
          completionDetails: _completionDetails(context),
        );
      }
      if (_roundDoor case final controller?) {
        return RoundDoorPage(
          controller: controller,
          title: widget.level.title,
          exitLabel: 'Return to journey',
          completionDetails: _completionDetails(context),
        );
      }
      if (_alpine case final controller?) {
        return AlpinePage(
          controller: controller,
          title: widget.level.title,
          exitLabel: 'Return to journey',
          completionDetails: _completionDetails(context),
        );
      }
      if (widget.level.sectioned case final stage?) {
        return GlowwormPage(
          controller: _glowworm,
          stage: stage,
          checkpoint: widget.checkpoint,
          saveCheckpoint: (checkpoint) =>
              widget.controller.saveCheckpoint(widget.level, checkpoint),
          onCompleted: _completed,
          completionDetails: _completionDetails(context),
        );
      }
      return LevelScreen.v2(
        key: ValueKey(widget.level.id),
        campusAppearance: CampusAppearance.forStage(widget.level.id),
        document: widget.level.document,
        initialCheckpoint: widget.checkpoint,
        onSaveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        title: widget.level.title,
        instructions: widget.level.briefing,
        exitLabel: 'Return to journey',
        onCompleted: _completed,
        completionDetails: _completionDetails(context),
      );
    },
  );
}
