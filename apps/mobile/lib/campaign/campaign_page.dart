import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../gameplay/level_screen.dart';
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
  bool? _labs;

  @override
  void initState() {
    super.initState();
    if (!widget.controller.initialized) widget.controller.load();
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
      _labs = level.laboratory;
      _selectedId = level.id;
    });
    try {
      await openOfficialLevel(context, widget.controller, level);
    } finally {
      if (mounted) {
        setState(() {
          _opening = false;
          // Return to the next story step after play. Independent experiments
          // keep their own selection; choosing a card never writes progress.
          if (!level.laboratory) {
            // Next replaces this route, so its future can end before the
            // subsequent run. Keep following progress instead of pinning an ID.
            _chapter = null;
            _labs = null;
            _selectedId = null;
          }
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
            'Reset cleared stages, saved checkpoints and best results on this device. Your settings, workshop maps and playtest reports are kept.',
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
      await widget.controller.reset();
      if (mounted && widget.controller.error == null) {
        setState(() {
          _chapter = null;
          _selectedId = null;
          _labs = null;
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
          const SizedBox(width: 8),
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
    if (_chapter == null &&
        _labs == null &&
        _selectedId == null &&
        _lastSuggestion != next.id) {
      _lastSuggestion = next.id;
      _alignSelection = true;
    }
    final chapters = library.chapters.entries
        .where((chapter) => library.story.any((e) => e.chapter == chapter.key))
        .toList();
    final chapter = _chapter ?? next.chapter;
    final labs = _labs ?? next.laboratory;
    final rows = library.levels
        .where((e) => e.laboratory == labs && (labs || e.chapter == chapter))
        .toList();
    final selected = rows.firstWhere(
      (e) => e.id == _selectedId,
      orElse: () =>
          rows.firstWhere((e) => e.id == next.id, orElse: () => rows.first),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _chapters(library, chapters, chapter, labs),
          const SizedBox(height: 8),
          Expanded(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final scale = MediaQuery.textScalerOf(context).scale(16) / 16;
                final columns = constraints.maxWidth >= 450 * scale ? 2 : 1;
                final extent = columns == 1
                    ? 74.0 + math.max(0, scale - 1) * 52
                    : (constraints.maxHeight < 180 ? 74.0 : 94.0) +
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
                    key: ValueKey('campaign-stages-$labs-$chapter'),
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
                            record != null &&
                            record.contentHash != level.contentHash,
                        onSelect: () => setState(() => _selectedId = level.id),
                        onGuide: () => _guide(level),
                      );
                    },
                  ),
                );
              },
            ),
          ),
          if (controller.error != null) _saveWarning(),
          _launch(selected),
        ],
      ),
    );
  }

  Widget _chapters(
    CampaignLibrary library,
    List<MapEntry<int, String>> chapters,
    int selected,
    bool labs,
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
            labs
                ? 'Device experiments'
                : '$selected · ${library.chapters[selected]}',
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
            selected: !labs && selected == chapter.key,
            child: Text('${chapter.key}'),
            onPressed: () => setState(() {
              _labs = false;
              _chapter = chapter.key;
              _selectedId = null;
              _alignSelection = true;
            }),
          ),
        if (library.levels.any((e) => e.laboratory))
          _chapterButton(
            tooltip: 'Device experiments',
            selected: labs,
            child: const Icon(Icons.science_outlined, size: 22),
            onPressed: () => setState(() {
              _labs = true;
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

Future<void> openOfficialLevel(
  BuildContext context,
  CampaignController controller,
  OfficialLevel level, {
  bool replace = false,
}) async {
  if (!controller.canPlay(level)) return;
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
    if (!context.mounted) return;
  }
  controller.enter(level);
  final route = MaterialPageRoute<void>(
    builder: (_) => _CampaignPlayPage(
      level: level,
      controller: controller,
      checkpoint: checkpoint,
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
  });
  final LevelCheckpoint? checkpoint;
  final OfficialLevel level;
  final CampaignController controller;
  @override
  State<_CampaignPlayPage> createState() => _CampaignPlayPageState();
}

class _CampaignPlayPageState extends State<_CampaignPlayPage> {
  bool _opening = false;
  AlpineController? _alpine;
  RoundDoorController? _roundDoor;
  ScenicController? _scenic;

  @override
  void initState() {
    super.initState();
    if (widget.level.scenic case final stage?) {
      _scenic = ScenicController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: (run) => widget.controller.complete(widget.level, run),
      );
    }
    if (widget.level.roundDoor case final stage?) {
      _roundDoor = RoundDoorController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: (run) => widget.controller.complete(widget.level, run),
      );
    }
    if (widget.level.alpine case final stage?) {
      _alpine = AlpineController(
        stage: stage,
        checkpoint: widget.checkpoint,
        saveCheckpoint: (checkpoint) =>
            widget.controller.saveCheckpoint(widget.level, checkpoint),
        onCompleted: (run) => widget.controller.complete(widget.level, run),
      );
    }
  }

  Widget _completionDetails(BuildContext context) {
    final next = widget.controller.library!.next(widget.level);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CampaignSaveStatus(controller: widget.controller),
        if (next != null)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: FilledButton(
              onPressed: _opening || !widget.controller.canPlay(next)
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
          stage: stage,
          checkpoint: widget.checkpoint,
          saveCheckpoint: (checkpoint) =>
              widget.controller.saveCheckpoint(widget.level, checkpoint),
          onCompleted: (run) => widget.controller.complete(widget.level, run),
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
        onCompleted: (run) => widget.controller.complete(widget.level, run),
        completionDetails: _completionDetails(context),
      );
    },
  );
}
