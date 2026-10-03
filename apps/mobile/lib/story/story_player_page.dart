import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

import '../gameplay/audio/audioplayers_game_audio.dart';
import '../preferences/player_preferences.dart';
import '../preferences/preferences_scope.dart';
import 'campaign_story_coordinator.dart';
import 'story_catalogue.dart';
import 'story_page_painter.dart';
import 'story_playback_controller.dart';
import 'story_progress.dart';

Future<bool> presentStory(
  BuildContext context,
  CampaignStoryCoordinator stories,
  int index, {
  bool replay = false,
}) async {
  if (stories.sessionActive || !stories.unlocked(index)) return false;
  final id = storyIds[index];
  if (!replay && stories.progress.pending?.id != id) return false;
  if (!replay && stories.progress.pending!.handoff) return true;
  stories.sessionActive = true;
  try {
    final catalogue = await StoryCatalogue.bundled();
    if (!context.mounted) return false;
    final sequence = catalogue.byId(id);
    final saved = replay ? null : stories.progress.records[id];
    final step = saved?.revision == sequence.revision ? saved!.step : 0;
    final c = StoryPlaybackController(
      sequence,
      step: step,
      paused: !replay && (saved?.started ?? false),
      audio: AudioplayersGameAudio(),
      onBookmark: replay
          ? null
          : (step) => stories.bookmark(id, step, sequence.revision),
    );
    await c.configure(
      PreferencesScope.maybeOf(context)?.value ?? const PlayerPreferences(),
      systemReducedMotion: MediaQuery.disableAnimationsOf(context),
    );
    await c.initialize();
    final lifecycle = WidgetsBinding.instance.lifecycleState;
    if (lifecycle != null && lifecycle != AppLifecycleState.resumed) {
      await c.pause();
    }
    if (!context.mounted) {
      c.dispose();
      return false;
    }
    final result = await Navigator.of(context).push<StoryOutcome>(
      MaterialPageRoute(
        builder: (_) =>
            StoryPlayerPage(controller: c, replay: replay, stories: stories),
      ),
    );
    if (result == null) return false;
    return true;
  } catch (_) {
    if (!context.mounted) return false;
    final skip = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Story unavailable'),
        content: const Text(
          'The story could not be opened. Return and try again, or skip it to continue. Your stage progress is kept.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const Text('Return'),
          ),
          if (!replay)
            FilledButton(
              onPressed: () => Navigator.pop(dialog, true),
              child: const Text('Skip story'),
            ),
        ],
      ),
    );
    if (skip == true && !replay) {
      await stories.outcome(id, StoryOutcome.skipped);
      return true;
    }
    return false;
  } finally {
    stories.sessionActive = false;
  }
}

class StoryPlayerPage extends StatefulWidget {
  const StoryPlayerPage({
    super.key,
    required this.controller,
    this.replay = false,
    this.stories,
  });
  final StoryPlaybackController controller;
  final CampaignStoryCoordinator? stories;
  final bool replay;
  @override
  State<StoryPlayerPage> createState() => _StoryPlayerPageState();
}

class _StoryPlayerPageState extends State<StoryPlayerPage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final Ticker _ticker;
  Duration? _last;
  final Set<LogicalKeyboardKey> _pressed = {};
  bool _controls = false, _leaving = false;
  StoryPlaybackController get c => widget.controller;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _ticker = createTicker((elapsed) {
      final previous = _last;
      _last = elapsed;
      if (previous != null) c.tick(elapsed - previous);
    });
    c.addListener(_syncTicker);
    _syncTicker();
    unawaited(c.initialize());
  }

  void _syncTicker() {
    final active = !c.paused && !c.loading && c.error == null && !c.finished;
    if (active && !_ticker.isActive) {
      _last = null;
      _ticker.start();
    } else if (!active && _ticker.isActive) {
      _ticker.stop();
      _last = null;
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    unawaited(
      c.configure(
        PreferencesScope.maybeOf(context)?.value ?? const PlayerPreferences(),
        systemReducedMotion: MediaQuery.disableAnimationsOf(context),
      ),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) {
      unawaited(c.pause());
      _last = null;
      _pressed.clear();
    }
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) {
      unawaited(c.pause());
      _last = null;
      _pressed.clear();
    }
  }

  Future<void> _finish(StoryOutcome result) async {
    if (_leaving) return;
    _leaving = true;
    await c.pause();
    final stories = widget.stories;
    if (!widget.replay && stories != null) {
      await stories.outcome(c.sequence.id, result);
      if (stories.error != null && mounted) {
        var proceed = false;
        while (!proceed && stories.error != null) {
          if (!mounted) return;
          final retry = await showDialog<bool>(
            context: context,
            barrierDismissible: false,
            builder: (dialog) => AlertDialog(
              title: const Text('Story progress not saved'),
              content: Text(stories.error!),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(dialog, false),
                  child: const Text('Continue for this session'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(dialog, true),
                  child: const Text('Retry saving'),
                ),
              ],
            ),
          );
          if (retry == true) {
            await stories.retry();
          } else {
            proceed = true;
          }
        }
      }
    }
    if (mounted) Navigator.pop(context, result);
  }

  Future<void> _skip() async {
    await c.pause();
    if (!mounted) return;
    final yes = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Skip this story?'),
        content: const Text('You can watch it again from Your journey.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const Text('Keep reading'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: const Text('Skip story'),
          ),
        ],
      ),
    );
    if (yes == true) await _finish(StoryOutcome.skipped);
  }

  Future<void> _transcript() async {
    await c.pause();
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(c.sequence.title),
        content: SingleChildScrollView(
          child: SelectableText(c.sequence.transcript),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: const Text('Close transcript'),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    c.removeListener(_syncTicker);
    _ticker.dispose();
    c.dispose();
    super.dispose();
  }

  Widget _button(String label, IconData icon, VoidCallback? action) =>
      IconButton(
        tooltip: label,
        onPressed: action,
        constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
        icon: Icon(icon),
        style: IconButton.styleFrom(
          backgroundColor: const Color(0xeef7efd9),
          foregroundColor: const Color(0xff25313c),
        ),
      );
  @override
  Widget build(BuildContext context) => PopScope(
    onPopInvokedWithResult: (didPop, result) {
      if (didPop) unawaited(c.pause());
    },
    child: Scaffold(
      backgroundColor: const Color(0xffeee4cf),
      body: Focus(
        autofocus: true,
        onKeyEvent: (_, event) {
          const readingKeys = [
            LogicalKeyboardKey.arrowRight,
            LogicalKeyboardKey.arrowLeft,
            LogicalKeyboardKey.space,
          ];
          if (!readingKeys.contains(event.logicalKey)) {
            return KeyEventResult.ignored;
          }
          if (event is KeyDownEvent) {
            _pressed.add(event.logicalKey);
            return KeyEventResult.handled;
          }
          if (event is! KeyUpEvent || !_pressed.remove(event.logicalKey)) {
            return KeyEventResult.handled;
          }
          if (event.logicalKey == LogicalKeyboardKey.arrowRight) {
            unawaited(c.manual(1));
            return KeyEventResult.handled;
          }
          if (event.logicalKey == LogicalKeyboardKey.arrowLeft) {
            unawaited(c.manual(-1));
            return KeyEventResult.handled;
          }
          if (event.logicalKey == LogicalKeyboardKey.space) {
            unawaited(c.paused ? c.play() : c.pause());
            return KeyEventResult.handled;
          }
          return KeyEventResult.ignored;
        },
        child: AnimatedBuilder(
          animation: c,
          builder: (context, _) {
            final controls =
                _controls ||
                (c.step == 0 && c.elapsed < 2) ||
                c.paused ||
                c.error != null ||
                c.finished;
            return Stack(
              fit: StackFit.expand,
              children: [
                GestureDetector(
                  onTap: () => setState(() => _controls = !_controls),
                  child: Semantics(
                    label: c.description,
                    image: true,
                    child: CustomPaint(
                      key: const ValueKey('story-artwork'),
                      painter: StoryPagePainter(c),
                    ),
                  ),
                ),
                if (c.loading) const Center(child: CircularProgressIndicator()),
                if (c.error != null)
                  Center(
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Text('Story page unavailable'),
                            FilledButton(
                              onPressed: () => c.go(c.step),
                              child: const Text('Retry page'),
                            ),
                            TextButton(
                              onPressed: widget.replay
                                  ? () => Navigator.pop(context)
                                  : _skip,
                              child: Text(
                                widget.replay ? 'Close replay' : 'Skip story',
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                if (controls)
                  SafeArea(
                    child: Padding(
                      padding: const EdgeInsets.all(6),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              _button(
                                widget.replay
                                    ? 'Close replay'
                                    : 'Return · keep bookmark',
                                Icons.close,
                                () => Navigator.pop(context),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: DecoratedBox(
                                    decoration: BoxDecoration(
                                      color: const Color(0xeef7efd9),
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 8,
                                      ),
                                      child: Text(
                                        '${c.sequence.title} · ${c.step + 1}/${c.sequence.steps}',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              _button(
                                'Read transcript',
                                Icons.subject,
                                _transcript,
                              ),
                              if (!widget.replay)
                                _button('Skip story', Icons.skip_next, _skip),
                            ],
                          ),
                          const Spacer(),
                          if (widget.stories?.error != null)
                            Text(
                              'Story progress is session-only · retry from Your journey',
                              style: TextStyle(
                                backgroundColor: const Color(0xeef7efd9),
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              _button(
                                'Previous panel',
                                Icons.chevron_left,
                                c.step > 0 && !c.loading
                                    ? () => c.manual(-1)
                                    : null,
                              ),
                              const SizedBox(width: 8),
                              _button(
                                c.paused ? 'Continue autoplay' : 'Pause story',
                                c.paused ? Icons.play_arrow : Icons.pause,
                                c.loading || c.error != null || c.finished
                                    ? null
                                    : () {
                                        _controls = false;
                                        unawaited(
                                          c.paused ? c.play() : c.pause(),
                                        );
                                      },
                              ),
                              const SizedBox(width: 8),
                              if (c.step == c.sequence.steps - 1)
                                FilledButton(
                                  onPressed: c.loading
                                      ? null
                                      : () => _finish(StoryOutcome.watched),
                                  style: FilledButton.styleFrom(
                                    minimumSize: const Size(80, 48),
                                  ),
                                  child: Text(
                                    widget.replay
                                        ? 'Close replay'
                                        : 'Finish story',
                                  ),
                                )
                              else
                                _button(
                                  'Next panel',
                                  Icons.chevron_right,
                                  c.loading ? null : () => c.manual(1),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    ),
  );
}
