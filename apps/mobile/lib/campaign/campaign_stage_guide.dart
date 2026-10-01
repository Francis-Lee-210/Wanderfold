import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../gameplay/level_menu.dart';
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
  barrierColor: LevelMenuPanel.barrierColor,
  builder: (context) => _StageGuide(controller: controller, level: level),
);

class _StageGuide extends StatelessWidget {
  const _StageGuide({required this.controller, required this.level});
  final CampaignController controller;
  final OfficialLevel level;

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
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) => LevelMenuDialog(
        key: const ValueKey('campaign-stage-guide'),
        title: level.title,
        width: 520,
        scrollKey: const ValueKey('campaign-guide-scroll'),
        footer: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FilledButton.icon(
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
            ),
            const SizedBox(height: 4),
            Tooltip(
              message: 'Close stage guide',
              child: OutlinedButton.icon(
                onPressed: () => Navigator.pop(context, false),
                icon: const Icon(Icons.arrow_back),
                label: const Text('Back to journey'),
              ),
            ),
          ],
        ),
        children: [
          Text(
            level.summary,
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          ),
          _StageRecord(controller: controller, level: level),
          Text(
            level.roundDoor != null
                ? 'Move and jump with the shared touch controls. Tilt at the watermill and bridge cranks; rotate at the mirror. Echo stones require a short sound or clap, with no touch substitute. Microphone and motion access may be needed; follow the in-game hint.'
                : signals.isEmpty
                ? 'Movement and jump · No sensor permission needed.'
                : 'World inputs: $signals. Touch alternatives are always available; native capture starts only when you choose it.',
          ),
          for (var i = 0; i < level.briefing.length; i++)
            LevelGuideStep(number: i + 1, text: level.briefing[i]),
        ],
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
