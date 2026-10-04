import 'dart:async';
import 'dart:math' as math;

import 'package:flame/components.dart';
import 'package:flame/game.dart';
import 'package:flutter/widgets.dart';

import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../input/world_input_frame.dart';
import '../input/run_replay.dart';
import '../../presentation/paper_palette.dart';
import '../movement/player_input_frame.dart';
import '../world/level_geometry.dart';
import '../world/level_simulation.dart';
import '../world/level_checkpoint.dart';
import 'level_paper_scene.dart';
import '../campus/campus_appearance.dart';
import '../campus/campus_scene.dart';
import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_scene.dart';
import '../alpine/alpine_scene.dart';
import '../alpine/alpine_module_cache.dart';
import '../round_door/round_door_map_scene.dart';

class LevelGame extends FlameGame {
  LevelGame({
    required LevelDocumentV1 document,
    required this.inputProvider,
    required this.onInputClear,
    this.onCompleted,
    this.onEvents,
  }) : document = document,
       documentV2 = null,
       campusAppearance = null,
       worldInputProvider = null,
       climbInputProvider = null,
       runReplay = null,
       onReplayInput = null,
       simulation = LevelSimulation(geometry: LevelGeometry.fromV1(document)),
       super(camera: CameraComponent()) {
    _followCamera(snap: true);
  }

  LevelGame.v2({
    required LevelDocumentV2 document,
    LevelCheckpoint? checkpoint,
    this.campusAppearance,
    required this.inputProvider,
    required this.onInputClear,
    required this.worldInputProvider,
    this.climbInputProvider,
    this.runReplay,
    this.onReplayInput,
    this.onCompleted,
    this.onEvents,
  }) : document = null,
       documentV2 = document,
       simulation = LevelSimulation.fromV2(document),
       super(camera: CameraComponent()) {
    _followCamera(snap: true);
    if (checkpoint != null) {
      if (runReplay != null) {
        throw ArgumentError('A replay cannot resume a checkpoint.');
      }
      simulation.restoreSavedCheckpoint(checkpoint);
      _followCamera(snap: true);
    }
    if (runReplay != null && runReplay!.contentHash != document.contentHash) {
      throw ArgumentError('Replay and map snapshot must match.');
    }
  }

  static const viewWidth = 768.0;
  static const viewHeight = 432.0;

  /// Preserve the reference field of view, extending the world into spare
  /// screen space instead of adding bars or stretching the paper artwork.
  double get worldViewWidth =>
      hasLayout ? canvasSize.x / camera.viewfinder.zoom : viewWidth;
  double get worldViewHeight =>
      hasLayout ? canvasSize.y / camera.viewfinder.zoom : viewHeight;
  final CampusAppearance? campusAppearance;
  final LevelDocumentV1? document;
  final LevelDocumentV2? documentV2;
  final WorldInputFrame Function(int tick)? worldInputProvider;
  final RunReplay? runReplay;
  final double Function()? climbInputProvider;
  final ValueChanged<RunReplayFrame>? onReplayInput;
  bool get replayEnded =>
      runReplay != null &&
      simulation.ticks >= runReplay!.totalTicks &&
      !simulation.awaitingGoalLanding;
  String get contentHash => documentV2?.contentHash ?? document!.contentHash;
  final PlayerInputFrame Function() inputProvider;
  final VoidCallback onInputClear;
  final VoidCallback? onCompleted;
  final ValueChanged<List<LevelEvent>>? onEvents;
  final LevelSimulation simulation;
  final ValueNotifier<int> hudRevision = ValueNotifier(0);

  /// Physical Flutter pixels occupied by the bottom input surface and safe area.
  double bottomOverlayPixels = 0;

  /// Flutter logical pixels; applied only to the campus background panel.
  EdgeInsets campusBackdropSafeInsets = EdgeInsets.zero;
  bool reducedMotion = false;

  /// Presentation of the explicitly chosen nearby sensor mechanism.
  String? controlTargetId;
  double _accumulator = 0;
  PlayerInputFrame _pending = PlayerInputFrame.idle;
  bool _removed = false;
  GouacheAssets? _gouache;
  GouacheAssets? _campus;
  AlpineModuleCache? _mountainModules;

  @override
  Color backgroundColor() => PaperPalette.mist;

  @override
  FutureOr<void> onLoad() async {
    await super.onLoad();
    if (campusAppearance case final appearance?) {
      final assets = await GouacheAssets.load(
        root: 'assets/art/campus-comic',
        assetIds: appearance.assetIds,
      );
      if (_removed) {
        assets.dispose();
        return;
      }
      _campus = assets;
      world.add(
        CampusScene(
          document: documentV2!,
          simulation: simulation,
          appearance: appearance,
          assets: assets,
          controlTargetId: () => controlTargetId,
          backdropSafeInsets: () =>
              campusBackdropSafeInsets / camera.viewfinder.zoom,
          visibleBounds: () => Rect.fromLTWH(
            camera.viewfinder.position.x,
            camera.viewfinder.position.y,
            worldViewWidth,
            worldViewHeight,
          ),
        ),
      );
      return;
    }
    if (documentV2?.assetPackId == 'glowworm-gouache-v1' ||
        documentV2?.assetPackId == 'alpine-gouache-v1' ||
        documentV2?.assetPackId == 'round-door-gouache-v1') {
      final assets = await GouacheAssets.load(
        assetIds: documentV2!.assetPackId == 'round-door-gouache-v1'
            ? roundDoorMapAssetIds
            : null,
        chapterCues: true,
        root: documentV2!.assetPackId == 'alpine-gouache-v1'
            ? 'assets/art/alpine'
            : documentV2!.assetPackId == 'round-door-gouache-v1'
            ? 'assets/art/round-door'
            : 'assets/art/glowworm',
        extraRoot: documentV2!.alpineBackground == null
            ? null
            : 'assets/art/alpine-mountain-modules',
      );
      if (_removed) {
        assets.dispose();
      } else {
        _gouache = assets;
        if (documentV2!.alpineBackground != null) {
          final modules = AlpineModuleCache(assets, documentV2!);
          _mountainModules = modules;
          await modules.prepare(
            Rect.fromLTWH(0, math.max(0, simulation.player.y - 500), 1024, 768),
          );
        }
      }
      return;
    }
    world.add(
      LevelPaperScene(
        terrain: documentV2?.terrain ?? document!.terrain,
        columns: documentV2?.width ?? 32,
        documentV2: documentV2,
        simulation: simulation,
        controlTargetId: () => controlTargetId,
        hazardDirections: documentV2 != null
            ? documentV2!.entities
                  .where((e) => e.kind.name.startsWith('spike'))
                  .map((e) => e.kind.name)
                  .toList(growable: false)
            : document!.objects
                  .where((e) => e.kind.name.startsWith('spike'))
                  .map((e) => e.kind.name)
                  .toList(growable: false),
        visibleBounds: () => Rect.fromLTWH(
          camera.viewfinder.position.x,
          camera.viewfinder.position.y,
          worldViewWidth,
          worldViewHeight,
        ),
      ),
    );
  }

  @override
  void render(Canvas canvas) {
    if (_gouache case final assets?) {
      if (documentV2!.assetPackId == 'alpine-gouache-v1') {
        AlpineScene(
          assets: assets,
          world: simulation,
          reducedMotion: reducedMotion,
          modules: _mountainModules,
        ).paint(canvas, Size(canvasSize.x, canvasSize.y));
        return;
      }
      if (documentV2!.assetPackId == 'round-door-gouache-v1') {
        RoundDoorMapScene(
          assets: assets,
          world: simulation,
          reducedMotion: reducedMotion,
        ).paint(canvas, Size(canvasSize.x, canvasSize.y));
        return;
      }
      GouacheScene(
        assets: assets,
        world: simulation,
        reducedMotion: reducedMotion,
        outdoor: ordinaryCaveOutdoors(documentV2!),
        time: simulation.elapsedSeconds,
      ).paint(canvas, Size(canvasSize.x, canvasSize.y));
    } else {
      super.render(canvas);
    }
  }

  @override
  void onGameResize(Vector2 size) {
    final viewportChanged = !hasLayout || size != canvasSize;
    super.onGameResize(size);
    // GameWidget also calls this on same-size rebuilds (including thumb input).
    // Those must preserve the follow position instead of resetting its easing.
    if (!viewportChanged || size.x <= 0 || size.y <= 0) return;
    camera.viewfinder.anchor = Anchor.topLeft;
    camera.viewfinder.zoom = math.min(size.x / viewWidth, size.y / viewHeight);
    _followCamera(snap: true);
  }

  @override
  void update(double dt) {
    if (_removed) return;
    if (!simulation.paused && simulation.phase != LevelPhase.completed) {
      final input = runReplay == null ? inputProvider() : PlayerInputFrame.idle;
      _pending = PlayerInputFrame(
        horizontal: input.horizontal,
        jumpHeld: input.jumpHeld,
        jumpPressed: _pending.jumpPressed || input.jumpPressed,
        jumpReleased: _pending.jumpReleased || input.jumpReleased,
      );
      _accumulator += math.max(0, dt);
      var steps = 0;
      final previousSecond = simulation.elapsedSeconds.floor();
      while (_accumulator + 1e-12 >= simulation.tuning.fixedStep && steps < 8) {
        if (replayEnded) {
          setUserPaused(true);
          break;
        }
        final replay = runReplay?.frame(simulation.ticks + 1);
        if (replay != null && simulation.phase == LevelPhase.playing) {
          onReplayInput?.call(replay);
        }
        final rideCue = _rideCue;
        final stationCue = simulation.nearbyStations.join('\u0000');
        final events = simulation.step(
          replay?.movement ?? _pending,
          climbIntent: climbInputProvider?.call() ?? 0,
          worldInput:
              replay?.world ?? worldInputProvider?.call(simulation.ticks + 1),
        );
        _pending = PlayerInputFrame(
          horizontal: _pending.horizontal,
          jumpHeld: _pending.jumpHeld,
        );
        if (rideCue != _rideCue ||
            stationCue != simulation.nearbyStations.join('\u0000')) {
          hudRevision.value++;
        }
        _accumulator -= simulation.tuning.fixedStep;
        steps++;
        if (events.isNotEmpty) {
          onEvents?.call(List.unmodifiable(events));
          if (events.contains(LevelEvent.died) ||
              events.contains(LevelEvent.respawned) ||
              events.contains(LevelEvent.completed)) {
            clearInput();
          }
          hudRevision.value++;
          if (events.contains(LevelEvent.completed)) onCompleted?.call();
        }
        if (simulation.phase == LevelPhase.completed) break;
      }
      if (steps == 8 && _accumulator >= simulation.tuning.fixedStep) {
        _accumulator = 0;
      }
      if (previousSecond != simulation.elapsedSeconds.floor()) {
        hudRevision.value++;
      }
      _followCamera(delta: dt);
    }
    super.update(dt);
  }

  void _followCamera({bool snap = false, double delta = 0}) {
    final player = simulation.player;
    final current = camera.viewfinder.position;
    final lookAhead = reducedMotion
        ? 0.0
        : player.velocityX / simulation.tuning.moveSpeed * 50;
    final width = worldViewWidth;
    final height = worldViewHeight;
    final desiredX = player.x + lookAhead - width * 0.45;
    final desiredY = player.y - height * 0.55;
    // A dead zone suppresses tiny shifts; bounds keep the authored room visible.
    double follow(double current, double desired, double zone) {
      if (snap) return desired;
      final difference = desired - current;
      final excess = math.max(0, difference.abs() - zone) * difference.sign;
      return current + excess * (1 - math.exp(-8 * delta.clamp(0, 0.1)));
    }

    final x = follow(current.x, desiredX, reducedMotion ? 100 : 45);
    final y = follow(current.y, desiredY, reducedMotion ? 80 : 35);
    final scale = camera.viewfinder.zoom;
    final bottomPadding = scale > 0
        ? math.max(0.0, bottomOverlayPixels / scale)
        : 0.0;
    // Layout settings and reduced following must never put the traveller under
    // the touch surface. Necessary tracking takes priority over the dead zone.
    final unobscuredY =
        player.y +
        simulation.tuning.playerHalfHeight +
        12 -
        height +
        bottomPadding;
    // Viewfinder.position returns a copy; use its setter to update transforms.
    camera.viewfinder.position = Vector2(
      x.clamp(0, math.max(0, simulation.geometry.width - width)),
      math
          .max(y, unobscuredY)
          .clamp(
            0,
            math.max(0, simulation.geometry.height - height + bottomPadding),
          ),
    );
  }

  void clearInput() {
    if (_removed) return;
    _accumulator = 0;
    _pending = PlayerInputFrame.idle;
    simulation.clearInput();
    onInputClear();
  }

  Object? get _rideCue {
    final ride = simulation.riddenTransport;
    return ride == null
        ? null
        : (
            ride.entity.id,
            ride.docked,
            ride.departureReady,
            ride.reboardRequired,
            ride.blocked,
          );
  }

  void setUserPaused(bool paused) {
    if (_removed) return;
    if (!paused && replayEnded) return;
    clearInput();
    simulation.setPaused(paused);
    hudRevision.value++;
  }

  void restart() {
    if (_removed || runReplay != null) return;
    clearInput();
    simulation.restart();
    _followCamera(snap: true);
    hudRevision.value++;
  }

  bool returnToCheckpoint() {
    if (_removed ||
        runReplay != null ||
        !simulation.hasCheckpoint ||
        simulation.phase == LevelPhase.completed) {
      return false;
    }
    clearInput();
    if (!simulation.returnToCheckpoint()) return false;
    _followCamera(snap: true);
    hudRevision.value++;
    return true;
  }

  @override
  void lifecycleStateChange(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) setUserPaused(true);
    super.lifecycleStateChange(state);
  }

  @override
  void onRemove() {
    if (_removed) return;
    clearInput();
    _removed = true;
    hudRevision.dispose();
    _mountainModules?.dispose();
    _gouache?.dispose();
    _campus?.dispose();
    super.onRemove();
  }
}
