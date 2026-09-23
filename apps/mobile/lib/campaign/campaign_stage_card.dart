import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';
import 'campaign_library.dart';

/// A selectable paper ticket. Reading its guide is a separate action from play.
class CampaignStageCard extends StatelessWidget {
  const CampaignStageCard({
    super.key,
    required this.level,
    required this.selected,
    required this.unlocked,
    required this.cleared,
    required this.updated,
    required this.onSelect,
    required this.onGuide,
  });

  final OfficialLevel level;
  final bool selected, unlocked, cleared, updated;
  final VoidCallback onSelect, onGuide;

  @override
  Widget build(BuildContext context) {
    final foreground = selected ? PaperPalette.paper : PaperPalette.ink;
    final status = updated
        ? 'Cleared · Updated'
        : cleared
        ? 'Cleared'
        : unlocked
        ? 'Ready'
        : 'Locked';
    final statusIcon = cleared
        ? Icons.check_circle_outline_rounded
        : unlocked
        ? Icons.play_circle_outline_rounded
        : Icons.lock_outline_rounded;
    return Semantics(
      container: true,
      selected: selected,
      child: Material(
        color: selected ? PaperPalette.ink : PaperPalette.paper,
        shape: BeveledRectangleBorder(
          borderRadius: const BorderRadius.only(topRight: Radius.circular(16)),
          side: BorderSide(
            color: selected
                ? PaperPalette.light
                : PaperPalette.ink.withValues(alpha: .25),
            width: selected ? 2 : 1,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: Row(
          children: [
            Expanded(
              child: InkWell(
                key: ValueKey('campaign-select-${level.id}'),
                onTap: onSelect,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 8, 4, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        level.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: foreground,
                          fontSize: 16,
                          height: 1.15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Row(
                        children: [
                          Icon(
                            statusIcon,
                            size: 16,
                            color: selected
                                ? PaperPalette.light
                                : PaperPalette.moss,
                          ),
                          const SizedBox(width: 5),
                          Expanded(
                            child: Text(
                              status,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: foreground,
                                fontSize: 12,
                                height: 1.15,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
            IconButton(
              key: ValueKey('campaign-guide-${level.id}'),
              tooltip: 'Stage guide · ${level.title}',
              onPressed: onGuide,
              color: foreground,
              constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
              icon: const Icon(Icons.info_outline_rounded, size: 22),
            ),
            const SizedBox(width: 6),
          ],
        ),
      ),
    );
  }
}
