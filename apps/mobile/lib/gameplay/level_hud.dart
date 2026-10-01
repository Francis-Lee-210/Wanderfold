import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';

/// Shared top controls for ordinary maps and the official cavern stage.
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
    this.textBackgroundColor,
  });
  final String title;
  final int attempts;
  final bool paused;
  final VoidCallback? onExit, onRestart, onTogglePause;
  final Color textColor;
  final Color? textBackgroundColor;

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
        child: Text(
          title,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: textColor,
            backgroundColor: textBackgroundColor,
            fontSize: 18,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      Text(
        'Attempt $attempts',
        style: TextStyle(
          color: textColor,
          backgroundColor: textBackgroundColor,
        ),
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
