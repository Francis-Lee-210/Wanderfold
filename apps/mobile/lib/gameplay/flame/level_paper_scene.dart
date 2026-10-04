import '../world/slide_cue.dart';

import 'dart:math' as math;

import '../alpine/alpine_fallback.dart';
import '../world/flame_painter.dart';

import 'dart:ui';

import 'package:flame/components.dart';

import '../../levels/level_document_v1.dart';
import '../../levels/level_document_v2.dart';
import '../../presentation/paper_atlas.dart';
import '../../presentation/paper_pack.generated.dart';
import '../../presentation/paper_palette.dart';
import '../world/level_simulation.dart';
import '../world/mechanism_simulation.dart';
import 'paper_decorations.dart';
import 'paper_hazards.dart';
import 'paper_mechanisms.dart';
import 'paper_terrain.dart';

/// Shared Paper Theatre artwork. Presentation never owns movement/collision.
class LevelPaperScene extends Component {
  LevelPaperScene({
    required this.terrain,
    required this.columns,
    required this.simulation,
    required this.visibleBounds,
    required this.hazardDirections,
    this.documentV2,
    this.mechanismPreview,
    this.controlTargetId,
    PaperAtlas? atlas,
    this.backdropPainter,
    this.deviceBasePainter,
    this.paintDecorations = true,
  }) : atlas = atlas ?? PaperAtlas();
  final List<TerrainKind> terrain;
  final int columns;
  final LevelDocumentV2? documentV2;
  final MechanismSimulation Function()? mechanismPreview;
  final String? Function()? controlTargetId;
  final Rect Function() visibleBounds;
  final List<String> hazardDirections;
  final LevelSimulation simulation;
  final PaperAtlas atlas;
  final void Function(Canvas, Rect)? backdropPainter;
  final void Function(Canvas, MechanismView, Rect)? deviceBasePainter;
  final bool paintDecorations;
  late final PaperDecorations? _decorations = documentV2 == null
      ? null
      : PaperDecorations(documentV2!);
  double _animationTime = 0;
  double _landingTime = 1;
  double _phaseTime = 0;
  bool _grounded = false;
  bool _left = false;
  LevelPhase? _previousPhase;

  @override
  void update(double dt) {
    super.update(dt);
    if (simulation.paused) return;
    final step = dt.clamp(0.0, .1);
    _animationTime += step;
    if (simulation.phase != _previousPhase) {
      _phaseTime = 0;
    } else {
      _phaseTime += step;
    }
    _previousPhase = simulation.phase;
    final player = simulation.player;
    _landingTime = player.grounded && !_grounded ? 0 : _landingTime + step;
    _grounded = player.grounded;
    if (player.velocityX.abs() > 1) _left = player.velocityX < 0;
  }

  String get travellerSprite {
    final player = simulation.player;
    final state = simulation.phase == LevelPhase.completed
        ? 'finish'
        : simulation.phase == LevelPhase.respawning
        ? 'death'
        : !player.grounded
        ? (player.velocityY < 0 ? 'jump' : 'fall')
        : _landingTime < .14
        ? 'landing'
        : player.velocityX.abs() > 10
        ? 'run'
        : 'idle';
    final count = (paperPackData['animationFrames']! as Map)[state] as int;
    final clock = state == 'finish' || state == 'death'
        ? _phaseTime
        : state == 'landing'
        ? _landingTime
        : _animationTime;
    final speed = state == 'idle'
        ? 1.6
        : state == 'finish'
        ? 5
        : 12;
    final frame = state == 'idle' || state == 'run'
        ? (clock * speed).floor() % count
        : math.min(count - 1, (clock * speed).floor());
    return 'traveller-$state-$frame';
  }

  Rect get travellerBounds {
    final sliding = simulation.cavern?.sliding ?? false;
    final feet =
        simulation.player.y +
        (sliding ? 8 : simulation.tuning.playerHalfHeight);
    final left =
        simulation.cavern?.facing == -1 || (simulation.cavern == null && _left);
    return Rect.fromLTWH(
      simulation.player.x - (left ? 24 : 16),
      feet - (sliding ? 20 : 38),
      40,
      sliding ? 22 : 40,
    );
  }

  @override
  void render(Canvas canvas) {
    final viewport = visibleBounds();
    final visible = viewport.inflate(64);
    if (backdropPainter case final paint?) {
      paint(canvas, viewport);
    } else {
      canvas.drawRect(visible, Paint()..color = const Color(0xffac9dc5));
      final mapHeight = terrain.length ~/ columns * 32.0;
      for (
        var i = (visible.left / 512).floor();
        i <= (visible.right / 512).floor();
        i++
      ) {
        atlas.draw(
          canvas,
          'backdrop',
          Rect.fromLTWH(i * 512.0, mapHeight - 256, 512, 256),
        );
      }
    }
    if (paintDecorations) _decorations?.paint(canvas, 'back', visible, atlas);
    paintPaperTerrain(canvas, atlas, terrain, columns, visible);
    // Foreground paper never hides the traveller, hazards or active devices.
    if (paintDecorations) _decorations?.paint(canvas, 'front', visible, atlas);
    paintAlpineFallback(canvas, simulation);
    paintFlameFallback(canvas, simulation);
    if (documentV2 != null) {
      paintPaperMechanisms(
        canvas,
        mechanismPreview?.call() ?? simulation.mechanisms!,
        visible,
        atlas,
        beamVisibleBounds: viewport,
        activeTargetId: controlTargetId?.call(),
        deviceBasePainter: deviceBasePainter,
        slideOwnerId: activeSlideCueId(simulation),
        slideDriveDirection: simulation.cavern?.sliding == true ? 1 : 0,
        sliding: simulation.cavern?.sliding ?? false,
        nearbyTargetIds: {
          ...simulation.nearbyStations,
          ...simulation.eligibleMovingIds,
          if (simulation.riddenTransport case final transport?)
            transport.entity.id,
        },
      );
      _paintControlTarget(canvas);
    }
    for (var i = 0; i < simulation.geometry.checkpoints.length; i++) {
      final box = simulation.geometry.checkpoints[i];
      atlas.draw(
        canvas,
        simulation.isCheckpointVisited(i)
            ? 'checkpoint-lit'
            : 'checkpoint-unlit',
        Rect.fromLTRB(box.left, box.top, box.right, box.bottom),
      );
    }
    for (var i = 0; i < simulation.geometry.hazards.length; i++) {
      final box = simulation.geometry.hazards[i];
      final direction = hazardDirections[i];
      final sideways = direction == 'spikeLeft' || direction == 'spikeRight';
      final width = box.right - box.left, height = box.bottom - box.top;
      canvas.save();
      canvas.translate((box.left + box.right) / 2, (box.top + box.bottom) / 2);
      canvas.rotate(switch (direction) {
        'spikeDown' => math.pi,
        'spikeLeft' => -math.pi / 2,
        'spikeRight' => math.pi / 2,
        _ => 0,
      });
      paintPaperSpikeBacking(
        canvas,
        atlas,
        sideways ? height : width,
        (sideways ? width : height) / 2,
        paperSpikeBackingDepth(
          terrain,
          columns,
          Rect.fromLTRB(box.left, box.top, box.right, box.bottom),
          direction,
        ),
      );
      atlas.draw(
        canvas,
        'spike',
        Rect.fromCenter(
          center: Offset.zero,
          width: sideways ? height : width,
          height: sideways ? width : height,
        ),
      );
      canvas.restore();
    }
    final goal = simulation.geometry.goal;
    atlas.draw(
      canvas,
      'goal',
      Rect.fromLTWH(
        (goal.left + goal.right) / 2 - 24,
        goal.bottom - 64,
        48,
        64,
      ),
    );
    atlas.draw(
      canvas,
      travellerSprite,
      travellerBounds,
      mirror:
          simulation.cavern?.facing == -1 ||
          (simulation.cavern == null && _left),
    );
  }

  void _paintControlTarget(Canvas canvas) {
    final id = controlTargetId?.call();
    if (id == null || documentV2 == null) return;
    final world = simulation.mechanisms!;
    final selected = world.view(id);
    final peers = documentV2!.entities
        .where((entity) => entity.kind == selected.entity.kind)
        .toList();
    if (peers
            .where((entity) => simulation.nearbyStations.contains(entity.id))
            .length <
        2) {
      return;
    }
    for (var index = 0; index < peers.length; index++) {
      final view = world.view(peers[index].id);
      if (!simulation.nearbyStations.contains(view.entity.id)) continue;
      final chosen = view.entity.id == id;
      final center = Offset(view.x + 12, view.y - 16);
      if (chosen) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(
              view.x,
              view.y,
              view.entity.width * 32.0,
              view.entity.height * 32.0,
            ).inflate(4),
            const Radius.circular(6),
          ),
          Paint()
            ..color = PaperPalette.light
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2,
        );
      }
      canvas.drawCircle(
        center,
        11,
        Paint()..color = chosen ? PaperPalette.light : PaperPalette.paper,
      );
      canvas.drawCircle(
        center,
        11,
        Paint()
          ..color = PaperPalette.ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5,
      );
      final text =
          (ParagraphBuilder(ParagraphStyle(textAlign: TextAlign.center))
                ..pushStyle(
                  TextStyle(
                    color: PaperPalette.ink,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                )
                ..addText('${index + 1}'))
              .build()
            ..layout(const ParagraphConstraints(width: 22));
      canvas.drawParagraph(text, center - const Offset(11, 8));
    }
  }

  @override
  void onRemove() {
    atlas.dispose();
    super.onRemove();
  }
}
