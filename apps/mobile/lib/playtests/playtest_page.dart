import 'dart:async';

import 'package:flutter/material.dart';

import '../gameplay/level_screen.dart';
import '../gameplay/run_completion.dart';
import '../gameplay/input/run_replay.dart';
import 'run_replay_page.dart';
import '../levels/level_document_v1.dart';
import '../levels/level_document_v2.dart';
import 'api.dart';
import 'protocol.dart';
import 'qr_scanner_page.dart';
import 'result_queue.dart';
import 'result_storage.dart';
import 'services.dart';

String _errorMessage(Object error) => switch (error) {
  PlaytestFormatException() => error.message,
  PlaytestRequestException() => error.message,
  _ => 'Local playtest storage is unavailable. Your existing files have been preserved. Retry opening the workshop.',
};

class PlaytestPage extends StatefulWidget {
  const PlaytestPage({
    super.key,
    required this.services,
    this.initialCredential,
  });
  final PlaytestServices services;

  /// Prefills a validated system link; loading and playing still require taps.
  final String? initialCredential;
  @override
  State<PlaytestPage> createState() => _PlaytestPageState();
}

class _PlaytestPageState extends State<PlaytestPage> {
  late final _credential = TextEditingController(
    text: widget.initialCredential,
  );
  late Future<ResultQueue> _ready = widget.services.queue();
  bool _loading = false, _scanning = false;
  String? _error;
  ResolvedPlaytest? _resolved;

  @override
  void dispose() {
    _credential.dispose();
    super.dispose();
  }

  Future<void> _resolve() async {
    if (_loading || _scanning) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _loading = true;
      _error = null;
      _resolved = null;
    });
    try {
      final resolved = await widget.services.api.resolve(_credential.text);
      if (!mounted) return;
      _credential.clear();
      setState(() => _resolved = resolved);
    } on Object catch (error) {
      if (mounted) setState(() => _error = _errorMessage(error));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _scan() async {
    if (_loading || _scanning) return;
    FocusScope.of(context).unfocus();
    setState(() => _scanning = true);
    final credential = await Navigator.of(context)
        .push<String>(MaterialPageRoute(builder: (_) => const QrScannerPage()));
    if (!mounted) return;
    setState(() {
      _scanning = false;
      if (credential != null) {
        _credential.text = credential;
        _resolved = null;
        _error = null;
      }
    });
  }

  Future<void> _replay(ResolvedPlaytest resolved, ResultQueue queue) async {
    final level = resolved.snapshot.document;
    if (level is! LevelDocumentV2) return;
    final replay = await Navigator.of(context).push<RunReplay>(
      MaterialPageRoute(builder: (_) => RunReplayPage(level: level)),
    );
    if (mounted && replay != null) _play(resolved, queue, replay: replay);
  }

  void _play(
    ResolvedPlaytest resolved,
    ResultQueue queue, {
    RunReplay? replay,
  }) {
    if (!resolved.expiresAt.isAfter(widget.services.api.clock())) {
      setState(
        () =>
            _error = 'This playtest has expired. Ask the author for a new one.',
      );
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PlaytestLevelPage(
          playtest: resolved,
          queue: queue,
          runReplay: replay,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Local playtest')),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 700),
            child: FutureBuilder<ResultQueue>(
              future: _ready,
              builder: (context, state) {
                if (state.hasError) {
                  return Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(_errorMessage(state.error!)),
                      TextButton(
                        onPressed: () =>
                            setState(() => _ready = widget.services.queue()),
                        child: const Text('Retry opening workshop'),
                      ),
                    ],
                  );
                }
                if (!state.hasData) return const CircularProgressIndicator();
                final queue = state.requireData;
                final resolved = _resolved;
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'From the workshop to your hands',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Create a playtest in the local map editor, then scan its QR, enter its PIN or paste its Swaybound link.',
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _credential,
                      enabled: !_loading && !_scanning,
                      maxLength: 256,
                      autocorrect: false,
                      enableSuggestions: false,
                      decoration: const InputDecoration(
                        labelText: 'Six-digit PIN or playtest link',
                        border: OutlineInputBorder(),
                        counterText: '',
                      ),
                      textInputAction: TextInputAction.go,
                      onSubmitted: (_) => unawaited(_resolve()),
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _loading || _scanning ? null : _scan,
                      icon: const Icon(Icons.qr_code_scanner),
                      label: const Text('Scan workshop QR'),
                    ),
                    FilledButton.icon(
                      onPressed: _loading || _scanning ? null : _resolve,
                      icon: const Icon(Icons.download),
                      label: Text(
                        _loading ? 'Checking snapshot…' : 'Load playtest',
                      ),
                    ),
                    if (_error != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(_error!, semanticsLabel: _error),
                      ),
                    if (resolved != null)
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(18),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                resolved.snapshot.title,
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              Text(
                                'Draft revision ${resolved.snapshot.revision} · verified snapshot',
                              ),
                              SelectableText(
                                resolved.snapshot.contentHash,
                                style: const TextStyle(fontSize: 11),
                              ),
                              Text('Expires ${resolved.expiresAt.toLocal()}'),
                              const SizedBox(height: 12),
                              FilledButton.icon(
                                onPressed: () => _play(resolved, queue),
                                icon: const Icon(Icons.play_arrow),
                                label: const Text('Play verified snapshot'),
                              ),
                              if (resolved.snapshot.document is LevelDocumentV2)
                                TextButton.icon(
                                  onPressed: () => _replay(resolved, queue),
                                  icon: const Icon(Icons.slow_motion_video),
                                  label: const Text('Replay this snapshot'),
                                ),
                            ],
                          ),
                        ),
                      ),
                    const SizedBox(height: 24),
                    ListenableBuilder(
                      listenable: queue,
                      builder: (context, child) => Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Results on this device',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          Text('${queue.pendingCount} waiting to send'),
                          if (queue.lastError != null) Text(queue.lastError!),
                          OutlinedButton(
                            onPressed: queue.sending || queue.pendingCount == 0
                                ? null
                                : queue.sendPending,
                            child: Text(
                              queue.sending
                                  ? 'Sending results…'
                                  : 'Retry pending results',
                            ),
                          ),
                          for (final entry in queue.history.take(8))
                            ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(
                                '${entry.report.contentHash.substring(0, 12)} · ${entry.report.json['attempts']} attempts',
                              ),
                              subtitle: Text(entry.message),
                            ),
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    ),
  );
}

/// Owns delivery state while LevelScreen owns the run. Rebuilding a receipt
/// cannot replace the immutable map or restart its simulation.
class PlaytestLevelPage extends StatefulWidget {
  const PlaytestLevelPage({
    super.key,
    required this.playtest,
    required this.queue,
    this.runReplay,
  });
  final RunReplay? runReplay;
  final ResolvedPlaytest playtest;
  final ResultQueue queue;
  @override
  State<PlaytestLevelPage> createState() => _PlaytestLevelPageState();
}

class _PlaytestLevelPageState extends State<PlaytestLevelPage> {
  PendingCompletion? _entry;
  bool _saving = false, _saved = false;
  bool _discarded = false;
  String? _error;
  void _completed(RunCompletion run) {
    try {
      final test = widget.playtest;
      final report = PlaytestReport.parse({
        'clientResultId': newCompletionId(),
        'snapshotId': test.snapshot.id,
        'contentHash': test.snapshot.contentHash,
        'rulesVersion': test.snapshot.rulesVersion,
        'outcome': 'passed',
        'attempts': run.attempts,
        'durationMs': run.durationMs,
        'inputUsage': {
          'movement': run.movement.map((mode) => mode.name).toList(),
          'world': [
            for (final entry in run.world.entries)
              {
                'source': entry.key.name,
                'origins': entry.value.map((origin) => origin.name).toList(),
              },
          ],
        },
      });
      _entry = PendingCompletion(
        sessionId: test.sessionId,
        token: test.grantToken,
        expiresAt: test.expiresAt,
        report: report,
      );
      _saved = false;
      _discarded = false;
      unawaited(_save(_entry!));
    } on Object catch (error) {
      setState(() {
        _entry = null;
        _error = _errorMessage(error);
      });
    }
  }

  Future<void> _save(PendingCompletion entry) async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.queue.enqueue(entry);
      if (mounted && identical(entry, _entry)) setState(() => _saved = true);
      unawaited(widget.queue.sendPending());
    } on Object {
      if (mounted && identical(entry, _entry)) {
        setState(
          () => _error = 'The run is complete, but its result could not be saved. Keep this screen open and retry saving.',
        );
      }
    } finally {
      if (mounted && identical(entry, _entry)) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final test = widget.playtest;
    final details = ListenableBuilder(
      listenable: widget.queue,
      builder: (context, child) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            'Playtest revision ${test.snapshot.revision} · ${test.snapshot.contentHash.substring(0, 12)}',
            style: const TextStyle(fontSize: 11),
          ),
          Text(
            _error ??
                (_saving
                    ? 'Saving completion on this device…'
                    : _entry == null
                    ? ''
                    : widget.queue.message(_entry!.report.id)),
            textAlign: TextAlign.center,
          ),
          if (_entry != null && !_saving && !_saved)
            TextButton(
              onPressed: () => _save(_entry!),
              child: const Text('Retry saving result'),
            ),
          if (_entry != null && !_saving && !_saved)
            TextButton(
              onPressed: () {
                setState(() => _discarded = true);
                WidgetsBinding.instance.addPostFrameCallback((_) {
                  if (mounted) Navigator.of(context).pop();
                });
              },
              child: const Text('Leave without saving result'),
            ),
          if (_saved && widget.queue.pendingCount > 0)
            TextButton(
              onPressed: widget.queue.sending ? null : widget.queue.sendPending,
              child: const Text('Retry sending results'),
            ),
          const SizedBox(height: 8),
        ],
      ),
    );
    final document = test.snapshot.document;
    final canLeave = _entry == null || _saved || _discarded;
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
            )
          : LevelScreen(
              document: document as LevelDocumentV1,
              title: test.snapshot.title,
              onCompleted: _completed,
              completionDetails: details,
              restartEnabled: canLeave && widget.runReplay == null,
              exitEnabled: canLeave,
            ),
    );
  }
}
