import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';

import '../gameplay/input/run_replay.dart';
import '../levels/component_catalogue.dart';
import '../levels/level_document_v2.dart';
import '../levels/level_json.dart';
import '../playtests/run_replay_page.dart';
import 'api.dart';
import 'controller.dart';
import 'protocol.dart';
import 'public_level_page.dart';
import 'result_queue.dart';
import 'services.dart';

class PublicPlayPage extends StatefulWidget {
  const PublicPlayPage({super.key, required this.services});
  final PublicPlayServices services;
  @override
  State<PublicPlayPage> createState() => _PublicPlayPageState();
}

class _PublicPlayPageState extends State<PublicPlayPage>
    with WidgetsBindingObserver {
  late final _browse = PublicBrowseController(widget.services.api)..load();
  late Future<PublicResultQueue> _ready = widget.services.queue();
  final _search = TextEditingController(), _link = TextEditingController();
  String? _difficulty, _linkError;
  ChannelSource? _source;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _browse.setForeground(state == AppLifecycleState.resumed);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _browse.dispose();
    _search.dispose();
    _link.dispose();
    super.dispose();
  }

  void _open(PublicAddress address, {PublicPublication? expected}) {
    FocusScope.of(context).unfocus();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PublicDetailPage(
          services: widget.services,
          address: address,
          expected: expected,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Published stages')),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 850),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Reviewed stages from this local workshop. Each version keeps its fixed map. This build uses the local server; internet deployment is not configured.',
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _link,
                        maxLength: 256,
                        decoration: const InputDecoration(
                          labelText: 'Fixed public version link',
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    FilledButton(
                      onPressed: () {
                        try {
                          final address = PublicAddress.parse(_link.text);
                          setState(() => _linkError = null);
                          _open(address);
                        } on Object catch (error) {
                          setState(() => _linkError = publicError(error));
                        }
                      },
                      child: const Text('Open fixed version'),
                    ),
                  ],
                ),
                if (_linkError != null)
                  Text(
                    _linkError!,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  ),
                FutureBuilder<PublicResultQueue>(
                  future: _ready,
                  builder: (context, snapshot) {
                    if (snapshot.hasError) {
                      return Column(
                        children: [
                          Text(publicError(snapshot.error!)),
                          TextButton(
                            onPressed: () => setState(
                              () => _ready = widget.services.queue(),
                            ),
                            child: const Text('Retry opening saved results'),
                          ),
                        ],
                      );
                    }
                    if (!snapshot.hasData) {
                      return const LinearProgressIndicator();
                    }
                    return PublicQueueView(queue: snapshot.requireData);
                  },
                ),
                const Divider(height: 28),
                TextField(
                  controller: _search,
                  maxLength: 80,
                  decoration: const InputDecoration(
                    labelText: 'Search published stages',
                  ),
                ),
                Wrap(
                  spacing: 16,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    SizedBox(
                      width: 180,
                      child: DropdownButtonFormField<String>(
                        isExpanded: true,
                        initialValue: _difficulty,
                        decoration: const InputDecoration(
                          labelText: 'Difficulty',
                        ),
                        items: [
                          const DropdownMenuItem(
                            value: null,
                            child: Text('All difficulties'),
                          ),
                          for (final value in publicDifficulties)
                            DropdownMenuItem(value: value, child: Text(value)),
                        ],
                        onChanged: (value) =>
                            setState(() => _difficulty = value),
                      ),
                    ),
                    SizedBox(
                      width: 230,
                      child: DropdownButtonFormField<ChannelSource>(
                        isExpanded: true,
                        initialValue: _source,
                        decoration: const InputDecoration(
                          labelText: 'Input channel',
                        ),
                        items: [
                          const DropdownMenuItem(
                            value: null,
                            child: Text('All inputs'),
                          ),
                          for (final value in ChannelSource.values)
                            DropdownMenuItem(
                              value: value,
                              child: Text(
                                ComponentCatalogue
                                        .standard
                                        .channels[value]!['label']!
                                    as String,
                              ),
                            ),
                        ],
                        onChanged: (value) => setState(() => _source = value),
                      ),
                    ),
                    FilledButton(
                      onPressed: () => _browse.load(
                        filter: PublicFilter(
                          search: _search.text,
                          difficulty: _difficulty,
                          source: _source,
                        ),
                      ),
                      child: const Text('Apply filters'),
                    ),
                  ],
                ),
                ListenableBuilder(
                  listenable: _browse,
                  builder: (context, _) => Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextButton(
                        onPressed: _browse.busy ? null : () => _browse.load(),
                        child: const Text('Refresh stages'),
                      ),
                      if (_browse.busy) const LinearProgressIndicator(),
                      if (_browse.error != null)
                        Text(
                          _browse.error!,
                          style: TextStyle(
                            color: Theme.of(context).colorScheme.error,
                          ),
                        ),
                      if (_browse.loaded && _browse.items.isEmpty)
                        const Padding(
                          padding: EdgeInsets.all(20),
                          child: Text(
                            'No reviewed stages match these filters.',
                          ),
                        ),
                      for (final item in _browse.items)
                        Card(
                          child: ListTile(
                            title: Text(item.version.title),
                            subtitle: Text(
                              'Version ${item.version.number} · ${item.version.difficulty} · ${item.author['displayName']}\n${item.version.description}',
                            ),
                            isThreeLine: true,
                            trailing: const Icon(Icons.chevron_right),
                            onTap: () => _open(item.address, expected: item),
                          ),
                        ),
                      if (_browse.cursor != null)
                        TextButton(
                          onPressed: _browse.busy
                              ? null
                              : () => _browse.load(more: true),
                          child: const Text('More published stages'),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class PublicQueueView extends StatelessWidget {
  const PublicQueueView({super.key, required this.queue});
  final PublicResultQueue queue;
  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: queue,
    builder: (context, _) => ExpansionTile(
      title: Text('Public results · ${queue.pendingCount} waiting'),
      children: [
        const ListTile(
          subtitle: Text(
            'Completion and input modes are client claims. Received means the workshop acknowledged this exact fixed-version result.',
          ),
        ),
        if (queue.pendingCount > 0)
          TextButton(
            onPressed: queue.sending ? null : queue.sendPending,
            child: const Text('Retry public results'),
          ),
        if (queue.pending.isEmpty && queue.history.isEmpty)
          const ListTile(title: Text('No public completions saved yet.')),
        for (final entry in queue.pending)
          ListTile(
            title: Text(
              'Version ${entry.report.versionNumber} · ${entry.report.completion.contentHash.substring(0, 12)}',
            ),
            subtitle: Text(queue.message(entry.report.id)),
          ),
        for (final entry in queue.history)
          ListTile(
            title: Text(
              'Version ${entry.report.versionNumber} · ${entry.report.completion.contentHash.substring(0, 12)}',
            ),
            subtitle: Text(
              '${entry.message}${entry.receipt == null ? '' : '\nReceived ${entry.receipt!.receivedAt.toLocal()}'}',
            ),
          ),
      ],
    ),
  );
}

class PublicDetailPage extends StatefulWidget {
  const PublicDetailPage({
    super.key,
    required this.services,
    required this.address,
    this.expected,
  });
  final PublicPlayServices services;
  final PublicAddress address;
  final PublicPublication? expected;
  @override
  State<PublicDetailPage> createState() => _PublicDetailPageState();
}

class _PublicDetailPageState extends State<PublicDetailPage>
    with WidgetsBindingObserver {
  PublicStage? _stage;
  bool _busy = false, _foreground = true;
  int _generation = 0;
  String? _error;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_load());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _foreground = state == AppLifecycleState.resumed;
    if (!_foreground) {
      ++_generation;
      _busy = false;
    } else if (mounted) {
      setState(() {});
    }
  }

  @override
  void dispose() {
    ++_generation;
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  Future<void> _load() async {
    if (!_foreground) return;
    final generation = ++_generation;
    setState(() {
      _busy = true;
      _error = null;
      _stage = null;
    });
    try {
      final stage = await widget.services.api.detail(widget.address);
      final expected = widget.expected;
      if (expected != null &&
          canonicalLevelJson(expected.version.json) !=
              canonicalLevelJson(stage.version.json)) {
        publicInvalid(
          'The download does not match the selected fixed version. Refresh the stage list.',
        );
      }
      if (mounted && generation == _generation) setState(() => _stage = stage);
    } on Object catch (error) {
      if (mounted && generation == _generation) {
        setState(() => _error = publicError(error));
      }
    } finally {
      if (mounted && generation == _generation) setState(() => _busy = false);
    }
  }

  Future<void> _start({RunReplay? replay}) async {
    final stage = _stage;
    if (_busy || !_foreground || stage == null) return;
    final generation = ++_generation;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final queue = await widget.services.queue();
      if (!mounted || generation != _generation) return;
      if (!queue.canRecord) {
        publicInvalid(
          'Send pending public results before starting another run.',
        );
      }
      final entry = await widget.services.api.start(stage);
      if (!mounted ||
          generation != _generation ||
          !_foreground ||
          ModalRoute.of(context)?.isCurrent != true) {
        return;
      }
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) =>
              PublicLevelPage(entry: entry, queue: queue, runReplay: replay),
        ),
      );
    } on Object catch (error) {
      if (mounted && generation == _generation) {
        setState(() => _error = publicError(error));
      }
    } finally {
      if (mounted && generation == _generation) setState(() => _busy = false);
    }
  }

  Future<void> _replay() async {
    final document = _stage?.document;
    if (_busy || !_foreground || document is! LevelDocumentV2) return;
    final replay = await Navigator.of(context).push<RunReplay>(
      MaterialPageRoute(builder: (_) => RunReplayPage(level: document)),
    );
    if (mounted && replay != null && _foreground) await _start(replay: replay);
  }

  @override
  Widget build(BuildContext context) {
    final stage = _stage;
    return Scaffold(
      appBar: AppBar(title: Text('Public version ${widget.address.number}')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 800),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_busy) const LinearProgressIndicator(),
                  if (_error != null)
                    Text(
                      _error!,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  TextButton(
                    onPressed: _busy || !_foreground ? null : _load,
                    child: const Text('Reload fixed version'),
                  ),
                  if (stage != null) ...[
                    Text(
                      stage.version.title,
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    Text(
                      'Version ${stage.version.number} · ${stage.version.difficulty} · ${stage.author['displayName']}',
                    ),
                    const SizedBox(height: 12),
                    Text(stage.version.description),
                    Text(
                      stage.version.sources.isEmpty
                          ? 'Movement only'
                          : 'Inputs: ${stage.version.sources.map((source) => ComponentCatalogue.standard.channels[source]!['label']).join(', ')}',
                    ),
                    const Text(
                      'Equivalent controls remain available. Input channels do not prove device availability or physical sensor use.',
                    ),
                    const SizedBox(height: 12),
                    ExpansionTile(
                      title: const Text('Verified version identity'),
                      children: [
                        SelectableText(stage.address.webLink),
                        SelectableText(
                          'Snapshot ${stage.version.snapshotId}\nSHA-256 ${stage.version.contentHash}\n${stage.version.rulesVersion} · ${stage.version.snapshot['assetPackId']}',
                        ),
                      ],
                    ),
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 14),
                      child: Text(
                        'Playing requests a 7-day result entry for this version. You can finish offline after entry is issued. Completed results are saved on this device and retried when the local workshop is available.',
                      ),
                    ),
                    FilledButton.icon(
                      onPressed: _busy || !_foreground ? null : _start,
                      icon: const Icon(Icons.play_arrow),
                      label: const Text('Play this public version'),
                    ),
                    if (kDebugMode && stage.document is LevelDocumentV2)
                      TextButton(
                        onPressed: _busy || !_foreground ? null : _replay,
                        child: const Text('Play an input replay'),
                      ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
