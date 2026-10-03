import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../gameplay/input/run_replay.dart';
import '../levels/level_document_v2.dart';

class RunReplayPage extends StatefulWidget {
  const RunReplayPage({super.key, required this.level});
  final LevelDocumentV2 level;
  @override
  State<RunReplayPage> createState() => _RunReplayPageState();
}

class _RunReplayPageState extends State<RunReplayPage> {
  final _text = TextEditingController();
  RunReplay? _replay;
  String? _error;
  String? _example;

  @override
  void initState() {
    super.initState();
    _loadExample();
  }

  Future<void> _loadExample() async {
    // Optional debug route examples. The codec verifies the exact snapshot;
    // a changed map must never silently receive a route for an older version.
    for (final id in [
      'firstlight-quay',
      'firstlight-quay-legacy',
      'sway-channel',
      'prism-crossing',
      'prism-crossing-v2',
      'prism-crossing-folding',
      'prism-crossing-folding-shore',
      'prism-crossing-folding-cleanup',
    ]) {
      try {
        final text = await rootBundle.loadString('assets/replays/$id.json');
        RunReplay.parse(text, level: widget.level);
        if (mounted) setState(() => _example = text);
        return;
      } on Object {
        // No compatible example leaves ordinary JSON import available.
      }
    }
  }

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _validate() {
    FocusScope.of(context).unfocus();
    setState(() {
      _replay = null;
      _error = null;
      try {
        _replay = RunReplay.parse(_text.text, level: widget.level);
      } on FormatException catch (error) {
        _error = error.message;
      } on Object {
        _error = 'Invalid run replay. Check the JSON format.';
      }
    });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Replay this snapshot')),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              widget.level.title,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            const Text(
              'Play recorded movement and derived world inputs from the start. '
              'The game keeps its normal collision rules and reports replay input. '
              'This format does not replay paused sensor-station transactions.',
            ),
            const SizedBox(height: 16),
            if (_example case final String example)
              OutlinedButton.icon(
                onPressed: () {
                  _text.text = example;
                  _validate();
                },
                icon: const Icon(Icons.route),
                label: const Text('Load matching example'),
              ),
            TextField(
              controller: _text,
              autocorrect: false,
              enableSuggestions: false,
              smartDashesType: SmartDashesType.disabled,
              smartQuotesType: SmartQuotesType.disabled,
              decoration: const InputDecoration(
                labelText: 'Run replay JSON',
                border: OutlineInputBorder(),
              ),
              minLines: 4,
              maxLines: 8,
              maxLength: RunReplay.maxBytes,
              onChanged: (_) => setState(() {
                _replay = null;
                _error = null;
              }),
            ),
            if (_error != null)
              Text(
                _error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            OutlinedButton(
              onPressed: _validate,
              child: const Text('Validate run replay'),
            ),
            if (_replay case final RunReplay replay) ...[
              Text(
                '${replay.totalTicks} ticks · ${(replay.totalTicks / RunReplay.tickHz).toStringAsFixed(1)} seconds · snapshot matches',
              ),
              FilledButton(
                onPressed: () => Navigator.of(context).pop(replay),
                child: const Text('Play replay from start'),
              ),
            ],
          ],
        ),
      ),
    ),
  );
}
