import 'package:flutter/material.dart';

import '../campaign/campaign_controller.dart';
import 'story_player_page.dart';

class StoryReplayStrip extends StatelessWidget {
  const StoryReplayStrip({
    super.key,
    required this.controller,
    required this.chapter,
  });
  final CampaignController controller;
  final int chapter;
  static const labels = [
    'Before 1-1 · Campus Days',
    'Before 5-1 · The Open Book',
    '5-1 → 5-2 · A Small Light',
    '5-2 → 5-3 · Snow White',
    '5-3 · Sky Tower story',
    'After 5-4 · Your Own Story',
  ];
  static const thumbnails = [
    'cg01/s01-01-campus.png',
    'cg02/s02-01-bookshop.png',
    'cg03/s04-cyan-01-shore.png',
    'cg04/s04-white-01-summit.png',
    'cg05/s05-01-tower.png',
    'cg06/s06-01-wake.png',
  ];
  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: controller.stories,
    builder: (context, _) {
      final stories = controller.stories;
      final indices = chapter == 1
          ? [0]
          : chapter == 4
          ? [1]
          : chapter == 5
          ? [1, 2, 3, 4, 5]
          : <int>[];
      if (indices.isEmpty) return const SizedBox.shrink();
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 52,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: indices.length,
              separatorBuilder: (_, index) => const SizedBox(width: 8),
              itemBuilder: (context, i) {
                final index = indices[i],
                    unlocked = stories.unlocked(indices[i]);
                return OutlinedButton.icon(
                  key: ValueKey('story-replay-$index'),
                  onPressed: unlocked
                      ? () =>
                            presentStory(context, stories, index, replay: true)
                      : null,
                  icon: unlocked
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: Image.asset(
                            'assets/art/story-cg/${thumbnails[index]}',
                            width: 48,
                            height: 28,
                            fit: BoxFit.cover,
                            cacheWidth: 144,
                            excludeFromSemantics: true,
                            errorBuilder: (_, error, stack) => const Icon(
                              Icons.auto_stories_outlined,
                              size: 20,
                            ),
                          ),
                        )
                      : const Icon(Icons.lock_outline, size: 20),
                  label: Text(
                    unlocked ? labels[index] : '${labels[index]} · Locked',
                    maxLines: 1,
                  ),
                );
              },
            ),
          ),
          if (stories.error != null)
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Story progress unavailable · session only',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                TextButton(
                  onPressed: stories.retry,
                  child: const Text('Retry stories'),
                ),
              ],
            ),
        ],
      );
    },
  );
}
