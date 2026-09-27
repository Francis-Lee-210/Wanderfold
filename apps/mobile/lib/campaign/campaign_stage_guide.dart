import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'campaign_controller.dart';
import 'campaign_library.dart';

/// Optional reading: this never records entry or requests sensor access.
Future<bool?> showCampaignStageGuide(
  BuildContext context,
  CampaignController controller,
  OfficialLevel level,
) => showDialog<bool>(
  context: context,
  builder: (context) => _StageGuide(controller: controller, level: level),
);

class _StageGuide extends StatefulWidget {
  const _StageGuide({required this.controller, required this.level});
  final CampaignController controller;
  final OfficialLevel level;

  @override
  State<_StageGuide> createState() => _StageGuideState();
}

class _StageGuideState extends State<_StageGuide> {
  final _scroll = ScrollController();
  CampaignController get controller => widget.controller;
  OfficialLevel get level => widget.level;

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final signals = level.document.channels
        .map(
          (c) =>
              ComponentCatalogue.standard.channels[c.source]!['label']
                  as String,
        )
        .toSet()
        .join(', ');
    return Dialog(
      key: const ValueKey('campaign-stage-guide'),
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
      backgroundColor: PaperPalette.paper,
      clipBehavior: Clip.antiAlias,
      shape: const BeveledRectangleBorder(
        borderRadius: BorderRadius.only(topRight: Radius.circular(18)),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 620),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 8, 8),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      level.title,
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: PaperPalette.ink,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close stage guide',
                    onPressed: () => Navigator.pop(context, false),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Flexible(
              child: Scrollbar(
                controller: _scroll,
                thumbVisibility: true,
                child: SingleChildScrollView(
                  controller: _scroll,
                  key: const ValueKey('campaign-guide-scroll'),
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        level.summary,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: PaperPalette.ink,
                        ),
                      ),
                      const SizedBox(height: 12),
                      _StageRecord(controller: controller, level: level),
                      const SizedBox(height: 14),
                      Text(
                        signals.isEmpty
                            ? 'Movement and jump · No sensor permission needed.'
                            : 'World inputs: $signals. Touch alternatives are always available; native capture starts only when you choose it.',
                      ),
                      const SizedBox(height: 8),
                      for (var i = 0; i < level.briefing.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(top: 16),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${i + 1}.',
                                style: const TextStyle(
                                  color: PaperPalette.moss,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(child: Text(level.briefing[i])),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 10),
              child: ListenableBuilder(
                listenable: controller,
                builder: (context, _) => FilledButton.icon(
                  key: const ValueKey('campaign-guide-start'),
                  onPressed: controller.canPlay(level)
                      ? () => Navigator.pop(context, true)
                      : null,
                  icon: Icon(
                    controller.canPlay(level)
                        ? Icons.play_arrow_rounded
                        : Icons.lock_outline_rounded,
                  ),
                  label: Text(
                    !controller.canPlay(level)
                        ? 'Stage locked'
                        : controller.resumeFor(level) != null
                        ? 'Continue stage'
                        : 'Start stage',
                  ),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(0, 48),
                    backgroundColor: PaperPalette.ink,
                    foregroundColor: PaperPalette.paper,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StageRecord extends StatelessWidget {
  const _StageRecord({required this.controller, required this.level});
  final CampaignController controller;
  final OfficialLevel level;
  @override
  Widget build(BuildContext context) {
    final record = controller.progress.cleared[level.id];
    final current = record?.contentHash == level.contentHash;
    final story = controller.library!.story;
    final index = story.indexWhere((e) => e.id == level.id);
    final preceding = index > 0 ? story[index - 1] : null;
    return Text(
      current
          ? 'Best ${(record!.bestDurationMs / 1000).toStringAsFixed(1)} s · Fewest attempts ${record.fewestAttempts}'
          : record != null
          ? 'Previously cleared · This stage has been updated.'
          : !controller.canPlay(level) && preceding != null
          ? 'Clear ${preceding.title} to unlock this stage.'
          : level.laboratory
          ? 'This experiment is independent of story progress.'
          : 'You can reopen these instructions from Pause → Stage guide.',
      style: const TextStyle(color: PaperPalette.ink),
    );
  }
}
