import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import '../gameplay/audio/game_audio.dart';
import '../preferences/player_preferences.dart';
import 'story_catalogue.dart';

typedef StoryImageLoader = Future<ui.Image> Function(String path);

/// Owns at most the current page, current shot and incoming page/shot pair.
/// Decoded images are private to this session, outside Flutter's global cache.
class StoryPlaybackController extends ChangeNotifier {
  StoryPlaybackController(
    this.sequence, {
    int step = 0,
    this.paused = false,
    StoryImageLoader? loadImage,
    this.audio,
    this.onBookmark,
  }) : step = step.clamp(0, sequence.steps - 1),
       _load = loadImage ?? decode;
  final StorySequence sequence;
  final StoryImageLoader _load;
  final GameAudio? audio;
  final Future<void> Function(int step)? onBookmark;
  final Map<String, ui.Image> _images = {};
  int step;
  bool paused, loading = false, finished = false, _closed = false;
  String? error;
  double elapsed = 0;
  int _generation = 0;
  PlayerPreferences preferences = const PlayerPreferences();
  bool reducedMotion = false;
  ({int page, int panel}) get position => sequence.at(step);
  StoryPage get page => sequence.pages[position.page];
  StoryPanel? get panel =>
      position.panel < 0 ? null : page.panels[position.panel];
  ui.Image? get pageImage => _images[page.image];
  ui.Image? get panelImage => _images[panel?.image];
  int get decodedBytes =>
      _images.values.fold(0, (n, image) => n + image.width * image.height * 4);
  double get transition => reducedMotion ? 1 : (elapsed / .9).clamp(0, 1);
  double get holdSeconds =>
      panel == null ? 2.6 : panel!.hold.inMilliseconds / 1000;
  String get description =>
      panel?.transcript ??
      '${sequence.title}. Page ${position.page + 1} of ${sequence.pages.length}. Full page.';
  static Future<ui.Image> decode(String path) async {
    final data = await rootBundle.load(path);
    final codec = await ui.instantiateImageCodec(
      data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
      targetWidth: 1920,
      allowUpscaling: false,
    );
    try {
      return (await codec.getNextFrame()).image;
    } finally {
      codec.dispose();
    }
  }

  void _notify() {
    if (!_closed) notifyListeners();
  }

  Future<void> initialize() async {
    if (pageImage != null) return;
    await go(step, initial: true);
  }

  Future<void> go(int next, {bool initial = false}) async {
    if (_closed || loading || next < 0 || next >= sequence.steps) return;
    final token = ++_generation;
    final p = sequence.at(next);
    final target = sequence.pages[p.page];
    final needed = {
      target.image,
      if (p.panel >= 0) target.panels[p.panel].image,
      if (initial && p.panel < 0) target.panels.first.image,
    };
    loading = true;
    error = null;
    _notify();
    final added = <String, ui.Image>{};
    try {
      for (final path in needed) {
        if (!_images.containsKey(path)) added[path] = await _load(path);
        if (_closed || token != _generation) {
          for (final i in added.values) {
            i.dispose();
          }
          return;
        }
      }
      _images.addAll(added);
      for (final key in _images.keys.toList()) {
        if (!needed.contains(key)) _images.remove(key)!.dispose();
      }
      step = next;
      elapsed = paused ? .9 : 0;
      finished = false;
      await onBookmark?.call(step);
      if (initial && !paused) await _sound(true);
    } catch (_) {
      for (final entry in added.entries) {
        if (!_images.containsKey(entry.key)) entry.value.dispose();
      }
      error = 'This story page could not be loaded. Retry, or skip the story to continue your journey.';
      paused = true;
      await _sound(false);
    } finally {
      loading = false;
      _notify();
    }
  }

  void tick(Duration delta) {
    if (_closed ||
        paused ||
        loading ||
        error != null ||
        pageImage == null ||
        finished) {
      return;
    }
    elapsed += (delta.inMicroseconds / 1000000).clamp(0, .1);
    if (elapsed >= holdSeconds + (panel == null || reducedMotion ? 0 : .9)) {
      if (step == sequence.steps - 1) {
        finished = true;
        pause();
      } else {
        unawaited(go(step + 1));
      }
    }
    _notify();
  }

  Future<void> manual(int direction) async {
    await pause();
    await go(step + direction);
  }

  Future<void> pause() async {
    paused = true;
    _notify();
    await _sound(false);
    await onBookmark?.call(step);
  }

  Future<void> play() async {
    if (_closed || loading || error != null || finished) return;
    paused = false;
    _notify();
    await _sound(true);
  }

  Future<void> configure(
    PlayerPreferences value, {
    required bool systemReducedMotion,
  }) async {
    preferences = value;
    reducedMotion = value.reducedMotion || systemReducedMotion;
    try {
      await audio?.configure(value);
    } catch (_) {
      /* Silent playback remains readable. */
    }
    _notify();
  }

  Future<void> _sound(bool active) async {
    try {
      if (active && !_closed && !paused) {
        await audio?.configure(preferences);
        if (!_closed && !paused) {
          await audio?.setScene(active: true, music: true);
        }
      } else {
        await audio?.stop();
      }
    } catch (_) {
      /* Audio failure cannot block a readable local story. */
    }
  }

  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    _generation++;
    for (final image in _images.values) {
      image.dispose();
    }
    _images.clear();
    try {
      await audio?.dispose();
    } catch (_) {
      /* Route disposal is best effort. */
    }
  }

  @override
  void dispose() {
    unawaited(close());
    super.dispose();
  }
}
