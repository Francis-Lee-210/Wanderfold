import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';
import 'scene_readability.dart';

/// Shared top controls for ordinary maps and every official campaign chapter.
class LevelHud extends StatelessWidget {
  const LevelHud({
    super.key,
    required this.title,
    required this.attempts,
    required this.paused,
    this.onExit,
    this.onRestart,
    this.onTogglePause,
    this.textColor = PaperPalette.ink,
    this.attemptTextColor,
  });
  final String title;
  final int attempts;
  final bool paused;
  final VoidCallback? onExit, onRestart, onTogglePause;
  final Color textColor;
  final Color? attemptTextColor;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      IconButton.filledTonal(
        tooltip: 'Exit level',
        onPressed: onExit,
        icon: const Icon(Icons.arrow_back),
      ),
      const SizedBox(width: 12),
      Expanded(
        child: Align(
          alignment: Alignment.centerLeft,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: SceneText(title, color: textColor),
          ),
        ),
      ),
      SceneText(
        'Attempt $attempts',
        color: attemptTextColor ?? textColor,
        size: 13,
      ),
      const SizedBox(width: 8),
      IconButton.filledTonal(
        tooltip: 'Restart options',
        onPressed: onRestart,
        icon: const Icon(Icons.replay),
      ),
      IconButton.filledTonal(
        tooltip: paused ? 'Resume level' : 'Pause level',
        onPressed: onTogglePause,
        icon: Icon(paused ? Icons.play_arrow : Icons.pause),
      ),
    ],
  );
}
