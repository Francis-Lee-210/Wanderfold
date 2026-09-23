import 'dart:async';

import 'package:flutter/material.dart';

import '../gameplay/input/run_replay.dart';
import '../gameplay/level_screen.dart';
import '../gameplay/run_completion.dart';
import '../levels/level_document_v1.dart';
import '../levels/level_document_v2.dart';
import 'protocol.dart';
import 'result_queue.dart';
import 'result_storage.dart';

/// Delivery state cannot replace the level or invoke its completion callback.
class PublicLevelPage extends StatefulWidget {
  const PublicLevelPage({
    super.key,
    required this.entry,
    required this.queue,
    this.runReplay,
  });
  final PublicPlayEntry entry;
  final PublicResultQueue queue;
  final RunReplay? runReplay;
  @override
  State<PublicLevelPage> createState() => _PublicLevelPageState();
}

class _PublicLevelPageState extends State<PublicLevelPage> {
  PendingPublicResult? _result;
  bool _saving = false, _saved = false, _discarded = false;
  String? _error;
  void _completed(RunCompletion run) {
    try {
      final result = PendingPublicResult(
        widget.entry.grant,
        PublicReport.completed(widget.entry.stage, run),
      );
      _result = result;
      _saved = false;
      _discarded = false;
      unawaited(_save(result));
    } on Object {
      setState(
        () =>
            _error = 'The run completed, but its result could not be recorded.',
      );
    }
  }

  Future<void> _save(PendingPublicResult result) async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.queue.enqueue(result);
      if (mounted && identical(_result, result)) setState(() => _saved = true);
      unawaited(widget.queue.sendPending());
    } on Object {
      if (mounted && identical(_result, result)) {
        setState(
          () => _error = 'The run is complete, but its result could not be saved. Keep this screen open and retry saving.',
        );
      }
    } finally {
      if (mounted && identical(_result, result)) {
        setState(() => _saving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final stage = widget.entry.stage, document = stage.document;
    final canLeave = _result == null || _saved || _discarded;
    final details = ListenableBuilder(
      listenable: widget.queue,
      builder: (context, _) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            'Public version ${stage.version.number} · ${stage.version.contentHash.substring(0, 12)}',
            style: const TextStyle(fontSize: 11),
          ),
          Text(
            _error ??
                (_saving
                    ? 'Saving public completion on this device…'
                    : _result == null
                    ? ''
                    : widget.queue.message(_result!.report.id)),
            textAlign: TextAlign.center,
          ),
          if (_result != null && !_saved && !_saving) ...[
            TextButton(
              onPressed: () => _save(_result!),
              child: const Text('Retry saving public result'),
            ),
            TextButton(
              onPressed: () {
                setState(() => _discarded = true);
                WidgetsBinding.instance.addPostFrameCallback((_) {
                  if (mounted) Navigator.of(context).pop();
                });
              },
              child: const Text('Leave without saving result'),
            ),
          ],
          if (_saved && widget.queue.pendingCount > 0)
            TextButton(
              onPressed: widget.queue.sending ? null : widget.queue.sendPending,
              child: const Text('Retry sending public results'),
            ),
          if (_saved)
            const Text(
              'Completion and input modes are client-reported.',
              style: TextStyle(fontSize: 11),
            ),
          const SizedBox(height: 8),
        ],
      ),
    );
    return PopScope(
      canPop: canLeave,
      child: document is LevelDocumentV2
          ? LevelScreen.v2(
              document: document,
              runReplay: widget.runReplay,
              onCompleted: _completed,
              completionDetails: details,
              restartEnabled: canLeave && widget.runReplay == null,
              exitEnabled: canLeave,
              exitLabel: 'Return to public version',
            )
          : LevelScreen(
              document: document as LevelDocumentV1,
              title: stage.version.title,
              onCompleted: _completed,
              completionDetails: details,
              restartEnabled: canLeave,
              exitEnabled: canLeave,
              exitLabel: 'Return to public version',
            ),
    );
  }
}
