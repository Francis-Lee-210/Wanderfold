import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/audio/audioplayers_game_audio.dart';
import 'package:journalocracy_mobile/gameplay/audio/game_audio.dart';
import 'package:journalocracy_mobile/gameplay/audio/background_music.dart';
import 'package:journalocracy_mobile/preferences/player_preferences.dart';

class PlayerProbe extends Fake implements AudioPlayer {
  void Function(PlayerProbe)? onPlay;
  final plays = <String>[];
  final volumes = <double>[];
  final positions = <Duration?>[];
  final enteredPlay = Completer<void>();
  Completer<void>? playGate;
  bool audible = false, disposed = false, failStop = false;
  int stops = 0;
  AudioContext? context;
  ReleaseMode? configuredRelease;
  @override
  Future<void> setAudioContext(AudioContext ctx) async {
    context = ctx;
  }

  @override
  Future<void> setReleaseMode(ReleaseMode mode) async {
    configuredRelease = mode;
  }

  @override
  Future<void> setVolume(double value) async {
    volumes.add(value);
  }

  @override
  Future<void> play(
    Source source, {
    double? volume,
    double? balance,
    AudioContext? ctx,
    Duration? position,
    PlayerMode? mode,
  }) async {
    if (!enteredPlay.isCompleted) enteredPlay.complete();
    await playGate?.future;
    plays.add((source as AssetSource).path);
    positions.add(position);
    volumes.add(volume!);
    context = ctx;
    audible = true;
    onPlay?.call(this);
  }

  @override
  Future<void> stop() async {
    stops++;
    if (failStop) throw StateError('fixture stop failed');
    audible = false;
  }

  @override
  Future<void> dispose() async {
    disposed = true;
    audible = false;
  }
}

void main() {
  late List<PlayerProbe> players;
  late AudioplayersGameAudio audio;
  setUp(() {
    players = [];
    audio = AudioplayersGameAudio(
      createPlayer: () {
        final player = PlayerProbe()
          ..onPlay = (owner) {
            if (owner.context!.android.audioFocus == AndroidAudioFocus.gain) {
              for (final other in players.where((p) => p != owner)) {
                other.audible = false;
              }
            }
          };
        players.add(player);
        return player;
      },
      preparePlatform: (_) async {},
    );
  });
  tearDown(() async {
    for (final player in players) {
      player.failStop = false;
    }
    await audio.dispose();
  });

  test('Android death effects do not permanently take focus from the music loop', () async {
    await audio.setScene(active: true, music: true);
    // audioplayers_android pauses the previous player on permanent focus loss;
    // ending the new effect does not restart that previous player.
    for (final player in players) {
      player.onPlay = (owner) {
        if (owner.context!.android.audioFocus == AndroidAudioFocus.gain) {
          for (final other in players.where((p) => p != owner)) {
            other.audible = false;
          }
        }
      };
    }
    for (final cue in [
      ...List.filled(4, SoundCue.death),
      SoundCue.checkpoint,
      SoundCue.mechanismSuccess,
      SoundCue.gate,
      SoundCue.completion,
    ]) {
      await audio.play(cue);
      for (final effect in players.skip(1)) {
        await effect.stop();
      }
      await audio.setScene(active: true, music: true); // Respawn into play.
      expect(players.first.audible, isTrue);
      expect(players.first.plays, [
        'audio/ambient.wav',
      ], reason: 'Keep the loop continuous, without restarting on each cue.');
    }
    expect(players.first.context!.android.audioFocus, AndroidAudioFocus.gain);
    expect(
      players
          .skip(1)
          .every((player) => player.context!.iOS == players.first.context!.iOS),
      isTrue,
      reason:
          'iOS retains the same ambient audio session for music and effects.',
    );
    await audio.stop();
    expect(players.every((p) => !p.audible), isTrue);
    await audio.setScene(active: true, music: true);
    expect(players.first.audible, isTrue);
  });

  test('fixed pool plays original cues; music, effects and haptics are independent', () async {
    await audio.configure(const PlayerPreferences(volume: 35, haptics: false));
    await audio.setScene(active: true, music: true);
    for (final cue in SoundCue.values) {
      await audio.play(cue);
    }
    expect(players, hasLength(4));
    expect(players.first.plays, ['audio/ambient.wav']);
    expect(players.first.configuredRelease, ReleaseMode.loop);
    expect(players.skip(1).expand((p) => p.plays).toSet(), {
      'audio/jump.wav',
      'audio/landing.wav',
      'audio/checkpoint.wav',
      'audio/death.wav',
      'audio/gate.wav',
      'audio/mechanism-success.wav',
      'audio/completion.wav',
    });
    expect(players.first.volumes, [
      backgroundMusicVolume('audio/ambient.wav', 35),
    ]);
    expect(players.skip(1).expand((p) => p.volumes), everyElement(.35));
    expect(players.first.context!.iOS.category, AVAudioSessionCategory.ambient);
    expect(players.first.context!.android.isSpeakerphoneOn, isFalse);
    await audio.configure(
      const PlayerPreferences(volume: 35, music: false, haptics: false),
    );
    expect(players.first.audible, isFalse);
    await audio.play(SoundCue.jump);
    expect(players.skip(1).any((p) => p.audible), isTrue);
    await audio.configure(
      const PlayerPreferences(volume: 35, soundEffects: false),
    );
    expect(players.first.audible, isTrue);
    final count = players.expand((p) => p.plays).length;
    await audio.play(SoundCue.death);
    expect(players.expand((p) => p.plays).length, count);
    await audio.configure(const PlayerPreferences(volume: 0));
    expect(players.every((p) => !p.audible), isTrue);
  });

  test(
    'stop waits for an in-flight native play and cancels queued/late cues',
    () async {
      await audio.setScene(active: true, music: true);
      players[1].playGate = Completer<void>();
      final playing = audio.play(SoundCue.jump);
      await players[1].enteredPlay.future;
      final queued = audio.play(SoundCue.checkpoint);
      var stopped = false;
      final barrier = audio.stop().then((_) => stopped = true);
      await audio.play(SoundCue.death); // Arrival after the synchronous block.
      expect(stopped, isFalse);
      players[1].playGate!.complete();
      await Future.wait([playing, queued, barrier]);
      expect(stopped, isTrue);
      expect(players.every((p) => !p.audible), isTrue);
      expect(players.skip(1).expand((p) => p.plays), ['audio/jump.wav']);
      await audio.setScene(active: true, music: true);
      expect(players.first.plays, hasLength(2));
    },
  );

  test(
    'regional crossfade uses one extra player; stop cancels the overlap',
    () async {
      await audio.setAmbience('audio/chapter5-birds.wav');
      await audio.setScene(active: true, music: true);
      expect(players.first.plays, ['audio/chapter5-birds.wav']);
      await audio.setAmbience('audio/scenic-dunes-sea.wav');
      expect(players, hasLength(5));
      expect(players[4].plays, ['audio/scenic-dunes-sea.wav']);
      expect(players.first.audible, false);
      expect(players[4].audible, true);
      final birds = backgroundMusicVolume('audio/chapter5-birds.wav', 70);
      final sea = backgroundMusicVolume('audio/scenic-dunes-sea.wav', 70);
      expect(players.first.volumes[10], closeTo(birds * .5, 1e-9));
      expect(players[4].volumes[10], closeTo(sea * .5, 1e-9));
      expect(players[4].volumes.last, sea);
      await audio.configure(const PlayerPreferences(volume: 35));
      expect(players[4].volumes.last, sea / 2);
      final switching = audio.setAmbience('audio/scenic-sea.wav');
      await Future<void>.delayed(const Duration(milliseconds: 30));
      final stopped = audio.stop();
      await Future.wait([switching, stopped]);
      expect(players.every((p) => !p.audible), true);
      await audio.setScene(active: true, music: true);
      expect(players.expand((p) => p.plays).last, isNotEmpty);
      expect(players.where((p) => p.audible), hasLength(1));
      await audio.playAmbientCue('audio/scenic-row.wav');
      expect(players[1].plays.last, 'audio/scenic-row.wav');
    },
  );

  test('scenic duet seeks on resume, never loops, and obeys stop and music settings', () async {
    await audio.setScene(active: true, music: false);
    await audio.playPerformance(
      'audio/scenic-duet.wav',
      position: const Duration(milliseconds: 2750),
    );
    final duet = players.last;
    expect(players, hasLength(5));
    expect(duet.configuredRelease, ReleaseMode.stop);
    expect(duet.positions, [const Duration(milliseconds: 2750)]);
    expect(duet.audible, true);
    expect(
      duet.volumes.last,
      backgroundMusicVolume('audio/scenic-duet.wav', 70),
    );
    await audio.stop();
    expect(players.every((p) => !p.audible), true);
    await audio.setScene(active: true, music: false);
    await audio.playPerformance(
      'audio/scenic-duet.wav',
      position: const Duration(seconds: 4),
    );
    expect(duet.positions.last, const Duration(seconds: 4));
    expect(players, hasLength(5), reason: 'Reuse one performance player');
    await audio.stopPerformance();
    expect(duet.audible, false);
    final queued = audio.playPerformance(
      'audio/scenic-duet.wav',
      position: Duration.zero,
    );
    final stopped = audio.stop();
    await Future.wait([queued, stopped]);
    expect(duet.plays, hasLength(2), reason: 'Stop cancels pending restart');
    await audio.configure(const PlayerPreferences(music: false));
    await audio.setScene(active: true, music: false);
    await audio.playPerformance(
      'audio/scenic-duet.wav',
      position: Duration.zero,
    );
    expect(duet.plays, hasLength(2));
    expect(duet.audible, false);
  });

  test(
    'scenic performance and interaction cues preserve the background loop',
    () async {
      await audio.setAmbience('audio/scenic-sea.wav');
      await audio.setScene(active: true, music: true);
      final background = players.first;
      await audio.playPerformance(
        'audio/scenic-duet.wav',
        position: Duration.zero,
      );
      await audio.playAmbientCue('audio/scenic-row.wav');
      await audio.stopPerformance();
      expect(background.audible, isTrue);
      expect(background.plays, ['audio/scenic-sea.wav']);
      expect(players.last.context!.android.audioFocus, AndroidAudioFocus.none);
      expect(players.last.context!.iOS, background.context!.iOS);
    },
  );

  test('a stop error propagates after all players are stopped', () async {
    await audio.setScene(active: true, music: true);
    players[1].failStop = true;
    await expectLater(audio.stop(), throwsStateError);
    expect(players.map((p) => p.stops), everyElement(greaterThan(0)));
    final count = players.expand((p) => p.plays).length;
    await audio.play(SoundCue.jump);
    expect(players.expand((p) => p.plays).length, count);
  });

  test('disposal during initialization never starts sound and releases every player', () async {
    final gate = Completer<void>();
    final entered = Completer<void>();
    final pending = AudioplayersGameAudio(
      createPlayer: () {
        final player = PlayerProbe();
        players.add(player);
        return player;
      },
      preparePlatform: (_) {
        entered.complete();
        return gate.future;
      },
    );
    final start = pending.setScene(active: true, music: true);
    await entered.future;
    var disposed = false;
    final closed = pending.dispose().then((_) => disposed = true);
    await Future<void>.delayed(Duration.zero);
    expect(
      disposed,
      isFalse,
    ); // Global context work must finish before disposal.
    gate.complete();
    await Future.wait([start, closed]);
    expect(players, isEmpty);
    await pending.setScene(active: true, music: true);
    await pending.play(SoundCue.jump);
    expect(players.every((p) => p.plays.isEmpty), isTrue);
  });

  test('stop waits for pending global audio session preparation before microphone entry', () async {
    final gate = Completer<void>(), entered = Completer<void>();
    final order = <String>[];
    final pending = AudioplayersGameAudio(
      createPlayer: () {
        final player = PlayerProbe();
        players.add(player);
        return player;
      },
      preparePlatform: (_) async {
        entered.complete();
        await gate.future;
        order.add('ambient session prepared');
      },
    );
    final start = pending.setScene(active: true, music: true);
    await entered.future;
    final stopped = pending.stop().then(
      (_) => order.add('microphone may start'),
    );
    await Future<void>.delayed(Duration.zero);
    expect(order, isEmpty);
    await pending.play(SoundCue.jump);
    gate.complete();
    await Future.wait([start, stopped]);
    expect(order, ['ambient session prepared', 'microphone may start']);
    expect(players, isEmpty);
    await pending.dispose();
  });
}
