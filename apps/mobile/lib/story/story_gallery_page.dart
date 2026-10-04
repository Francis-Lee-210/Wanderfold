import 'package:flutter/material.dart';

import '../campaign/campaign_controller.dart';
import 'story_player_page.dart';

class StoryGalleryPage extends StatelessWidget {
  const StoryGalleryPage({super.key, required this.controller});
  final CampaignController controller;
  static const labels = [
    'Before 1-1 · Campus Days',
    'Before 5-1 · The Open Book',
    'After 5-1 · A Small Light',
    'After 5-2 · Snow White',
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
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Story gallery')),
    body: SafeArea(
      child: ListenableBuilder(
        listenable: controller.stories,
        builder: (context, _) {
          final stories = controller.stories;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final scale =
                        MediaQuery.textScalerOf(context).scale(14) / 14;
                    return GridView.builder(
                      padding: const EdgeInsets.all(12),
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: constraints.maxWidth >= 520 * scale
                            ? 2
                            : 1,
                        mainAxisExtent: 60 + (scale - 1).clamp(0, 2) * 48,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                      ),
                      itemCount: labels.length,
                      itemBuilder: (context, i) {
                        final index = i, unlocked = stories.unlocked(i);
                        return OutlinedButton.icon(
                          key: ValueKey('story-replay-$index'),
                          onPressed: unlocked
                              ? () => presentStory(
                                  context,
                                  stories,
                                  index,
                                  replay: true,
                                )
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
                                    errorBuilder: (_, error, stack) =>
                                        const Icon(
                                          Icons.auto_stories_outlined,
                                          size: 20,
                                        ),
                                  ),
                                )
                              : const Icon(Icons.lock_outline, size: 20),
                          label: Text(
                            unlocked
                                ? labels[index]
                                : '${labels[index]} · Locked',
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        );
                      },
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
      ),
    ),
  );
}
