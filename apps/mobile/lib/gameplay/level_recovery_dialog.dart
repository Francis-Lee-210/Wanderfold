import 'package:flutter/material.dart';

enum LevelRecoveryAction { checkpoint, restart }

/// Selecting the explicitly labelled restart action confirms the full reset.
/// The whole choice area scrolls on small screens or at large text sizes.
class LevelRecoveryDialog extends StatefulWidget {
  const LevelRecoveryDialog({super.key, required this.hasCheckpoint});
  final bool hasCheckpoint;

  @override
  State<LevelRecoveryDialog> createState() => _LevelRecoveryDialogState();
}

class _LevelRecoveryDialogState extends State<LevelRecoveryDialog> {
  final _scrollController = ScrollController();

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Restart options'),
    insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
    titlePadding: const EdgeInsets.fromLTRB(24, 16, 24, 0),
    contentPadding: const EdgeInsets.fromLTRB(24, 12, 24, 8),
    actionsPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
    content: SizedBox(
      width: 360,
      child: Scrollbar(
        controller: _scrollController,
        thumbVisibility: true,
        child: SingleChildScrollView(
          controller: _scrollController,
          child: Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  widget.hasCheckpoint
                      ? 'Restore your position and mechanisms to the last checkpoint.'
                      : 'No checkpoint reached yet.',
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: widget.hasCheckpoint
                      ? () => Navigator.pop(
                          context,
                          LevelRecoveryAction.checkpoint,
                        )
                      : null,
                  icon: const Icon(Icons.flag_outlined),
                  label: const Text('Return to checkpoint'),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Clears this run’s checkpoints and mechanisms. Completed stages stay saved.',
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: () =>
                      Navigator.pop(context, LevelRecoveryAction.restart),
                  icon: const Icon(Icons.restart_alt),
                  label: const Text('Restart entire level'),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
    actions: [
      TextButton(
        autofocus: true,
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
    ],
  );
}

class LeaveLevelDialog extends StatelessWidget {
  const LeaveLevelDialog({
    super.key,
    this.checkpointPersistence = false,
    this.hasCheckpoint = false,
  });
  final bool checkpointPersistence, hasCheckpoint;

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Leave this level?'),
    scrollable: true,
    content: Text(
      checkpointPersistence
          ? hasCheckpoint
                ? 'Continue later from your last checkpoint. Changes after that checkpoint will be rolled back.'
                : 'No checkpoint reached yet. Next time this stage starts from the beginning. Completed stages stay saved.'
          : 'This run’s checkpoints and mechanism progress will be lost. Completed stages stay saved.',
    ),
    actions: [
      TextButton(
        autofocus: true,
        onPressed: () => Navigator.pop(context, false),
        child: const Text('Keep playing'),
      ),
      TextButton(
        onPressed: () => Navigator.pop(context, true),
        child: Text(
          checkpointPersistence && hasCheckpoint
              ? 'Save and leave'
              : 'Leave level',
        ),
      ),
    ],
  );
}
