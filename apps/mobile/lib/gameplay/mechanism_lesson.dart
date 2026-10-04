import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../levels/level_document_v2.dart';
import 'compass_direction.dart';
import 'world/mechanism_simulation.dart';

/// Player-facing action and visible consequence, shared by the approach hint
/// and the station. Authoring values stay in the optional input details.
class MechanismLesson {
  const MechanismLesson(
    this.action,
    this.effect,
    this.ready,
    this.icon, {
    this.clockBridge = false,
  });
  final bool clockBridge;
  final String action, effect, ready;
  final IconData icon;

  static MechanismLesson forEntity(
    LevelEntity e, {
    MechanismSimulation? world,
    bool clockBridge = false,
  }) => switch (e.kind) {
    ComponentKind.headlamp => const MechanismLesson(
      'Make one short sound to light the lamp',
      'The lamp lights while you cross its authored region.',
      'Lamp lit',
      Icons.flashlight_on_outlined,
    ),
    ComponentKind.lightSwarm => const MechanismLesson(
      'Make one short sound to guide the lights',
      'The guiding lights reveal the route temporarily.',
      'Lights guiding the route',
      Icons.auto_awesome_outlined,
    ),
    ComponentKind.slideZone => MechanismLesson(
      e.definitionVersion == 1
          ? 'Centre the phone, then tilt right to slide'
          : 'Centre, then tilt ${e.choice('direction') == 'both' ? 'left or right' : e.choice('direction')} to slide',
      e.definitionVersion == 1
          ? 'Hold the tilt through the low passage, then centre to stand when clear.'
          : 'Hold to slide. Centre to slow down; centre again before reversing. Stay crouched under a low ceiling until clear.',
      'Slide through the passage',
      Icons.screen_rotation,
    ),
    ComponentKind.fallZone => const MechanismLesson(
      'Keep the drop within the safe distance',
      'A long downward fall inside this reach can be fatal before landing. Climbing and confirmed rope protection reset the fall.',
      'Find a safe landing',
      Icons.height,
    ),
    ComponentKind.blizzard => const MechanismLesson(
      'Make a steady sound on the slope',
      'Your voice resists the wind while standing on the authored slope.',
      'Resisting the wind',
      Icons.air,
    ),
    ComponentKind.piton => const MechanismLesson(
      'Climb to the anchor and make one short sound',
      'A secured anchor catches a downward fall. Checkpoints save confirmed protection.',
      'Anchor secured',
      Icons.anchor,
    ),
    ComponentKind.ferryPlatform => const MechanismLesson(
      'Board the ferry, then tilt left or right',
      'Centre the phone briefly, then tilt towards the other shore. The two mooring posts catch the ferry. Step off and board again to make a return trip.',
      'Ferry moored — step ashore',
      Icons.sailing_outlined,
    ),
    ComponentKind.tiltElevator => const MechanismLesson(
      'Board the lift: tilt forward to rise',
      'Centre the phone briefly. Tilt forward to rise, back to descend; centre to stop. Each floor catches the cabin. Centre again before leaving a floor.',
      'Lift docked — step onto the landing',
      Icons.elevator_outlined,
    ),
    ComponentKind.prismBridge => const MechanismLesson(
      'Turn the prism to aim the light',
      'Rotate the phone slightly. Guide the reflected beam into the gold receiver and hold it there. The receiver unfolds a bridge that stays open.',
      'Bridge unfolded — safe to cross',
      Icons.flare,
    ),
    ComponentKind.railPlatform => const MechanismLesson(
      'Tilt to move the platform',
      'Slide it along the rail to meet the next shore. Return to centre to stop.',
      'Platform positioned',
      Icons.screen_rotation,
    ),
    ComponentKind.windField => _windLesson(e, world),
    ComponentKind.stabilityBridge => const MechanismLesson(
      'Hold still to unfold the bridge',
      'The paper sections unfold as you steady the phone. Cross before the lit sections run out.',
      'Bridge open — ready to cross',
      Icons.balance,
    ),
    ComponentKind.resonanceSwitch => const MechanismLesson(
      'Shake gently once',
      'The striker taps the switch. Follow its cord to the door it changes.',
      'Switch struck',
      Icons.vibration,
    ),
    ComponentKind.prismWheel => const MechanismLesson(
      'Rotate to line up the prism',
      'Turn the wheel until its pointer meets the gold mark, then hold it there.',
      'Light aligned',
      Icons.screen_rotation,
    ),
    ComponentKind.compassBeacon => _compassLesson(e, world),
    ComponentKind.compassBridge => MechanismLesson(
      clockBridge
          ? 'Point the clock hand to 12 to align the bridge'
          : 'Point ${e.choice('direction')} to align the bridge',
      '${clockBridge ? 'Turn the phone like a compass; 12 (north) is the target.' : 'Turn the phone like a compass.'} Point away from the target briefly to prepare, then aim inside the gold arc and hold for ${(e.integer('dwellMs') / 1000).toStringAsFixed(1)} s until both clasps lock.',
      'Bridge locked — safe to cross',
      Icons.explore_outlined,
      clockBridge: clockBridge,
    ),
    ComponentKind.echoBellows => const MechanismLesson(
      'Make a soft, steady sound',
      'Your sound inflates the bellows. Keep it inflated until the door opens.',
      'Bellows filled',
      Icons.mic_none,
    ),
    ComponentKind.rhythmLock => MechanismLesson(
      'Make evenly spaced beats',
      'Make ${e.integer('beats')} beats, ${(e.integer('intervalMs') / 1000).toStringAsFixed(1)} seconds apart. Each beat lights a tooth; complete the row.',
      'Rhythm complete',
      Icons.music_note_outlined,
    ),
    ComponentKind.pitchBloom => const MechanismLesson(
      'Hum a steady note',
      'Raise or lower your note towards the gold mark. Hold it there to open the petals.',
      'Flower open',
      Icons.graphic_eq,
    ),
    ComponentKind.proximityWard => const MechanismLesson(
      'Cover, then uncover the sensor',
      'Uncovering opens a protective ring. Move through the thorns while the ring lasts.',
      'Ward ready',
      Icons.shield_outlined,
    ),
    ComponentKind.ambientBloom => const MechanismLesson(
      'Turn towards a brighter part of the room',
      'The petals open as the light rises. Hold the light until the flower blooms.',
      'Flower open',
      Icons.wb_sunny_outlined,
    ),
    ComponentKind.pressureLift => const MechanismLesson(
      'Sample, then balance the island',
      'Take one settled reading. Lower Ballast to raise the island; Balance stops it.',
      'Island positioned',
      Icons.unfold_more,
    ),
    ComponentKind.regionStar => const MechanismLesson(
      'Choose a star chart',
      'One local reading or a manual choice forms a constellation and opens its linked route.',
      'Chart selected',
      Icons.auto_awesome_outlined,
    ),
    ComponentKind.quietCrystal => const MechanismLesson(
      'Stay quiet to grow the crystal',
      'The crystal grows while the room stays quiet. Hold the quiet until it is fully lit.',
      'Crystal grown',
      Icons.volume_off_outlined,
    ),
    ComponentKind.foldingBridge => MechanismLesson(
      'Tilt ${e.choice('foldDirection')} to lower the bridge',
      'Keep tilting until the board lies flat. Hold briefly for the gold clasp to close, then release and cross.',
      'Bridge locked — safe to cross',
      Icons.screen_rotation,
    ),
    _ => const MechanismLesson(
      'Control this mechanism',
      'Watch the mechanism respond, then keep the result to continue.',
      'Mechanism ready',
      Icons.tune,
    ),
  };

  static MechanismLesson _windLesson(
    LevelEntity entity,
    MechanismSimulation? world,
  ) {
    if (!entity.fieldWindControl) {
      return MechanismLesson(
        entity.choice('axis') == 'vertical'
            ? 'Tilt to lift the wind'
            : 'Tilt to steer the wind',
        'Watch the ribbons change direction and strength. Keep the wind, then jump with it.',
        'Wind ready',
        Icons.air,
      );
    }
    final audio =
        world?.level.channels.any(
          (channel) =>
              channel.id == entity.binding &&
              channel.source == ChannelSource.audioLevel,
        ) ??
        false;
    final vertical = entity.choice('axis') == 'vertical';
    return MechanismLesson(
      audio
          ? 'Make a steady sound to blow ${vertical ? 'up' : 'right'}'
          : vertical
          ? 'Tilt forward for up, back for down'
          : 'Tilt left or right to steer the wind',
      'Move and jump inside the field while controlling the wind. '
          '${audio ? 'Quiet' : 'Centre the phone'} stops it; leaving the field releases control.',
      'Wind responding',
      Icons.air,
    );
  }

  static MechanismLesson _compassLesson(
    LevelEntity e,
    MechanismSimulation? world,
  ) {
    final gates = world == null
        ? <MechanismView>[]
        : [
            for (final link in world.level.links)
              if (link.from == e.id &&
                  link.output == 'active' &&
                  link.input == 'open' &&
                  world.view(link.to).entity.kind == ComponentKind.gate)
                world.view(link.to),
          ];
    final bearing = compassDirection(e.integer('target'));
    return MechanismLesson(
      'Point $bearing to ${gates.isEmpty ? 'light the beacon' : 'open the gate'}',
      'Match the gold arc. Hold the direction until the ring fills and the beacon lights.',
      gates.isNotEmpty && gates.every((gate) => gate.active)
          ? 'Beacon lit — gate open'
          : 'Beacon lit',
      Icons.explore_outlined,
    );
  }

  String status(MechanismView view, {required bool running}) {
    if (view.entity.fieldWindControl) {
      if (!view.enabled) return 'Wind is disabled';
      if (!running || view.inputValue == null) return action;
      if (view.windStrength == 0) return 'Wind centred · no force';
      final positive = view.windStrength > 0;
      final direction = view.entity.choice('axis') == 'vertical'
          ? positive
                ? 'up'
                : 'down'
          : positive
          ? 'right'
          : 'left';
      return 'Wind $direction · ${(view.windStrength.abs() * 100).round()}%';
    }
    if (view.entity.kind == ComponentKind.compassBridge) {
      if (view.blocked) return 'Step clear of the bridge to lock it';
      if (view.active) return ready;
      if (running && view.progress > 0) {
        return 'Hold ${clockBridge ? '12 (north)' : view.entity.choice('direction')} — ${(view.progress * 100).round()}%';
      }
    }
    if (view.blocked) return 'Path blocked — move it back';
    if (view.active) return ready;
    if (!running) return 'Start input to try the action';
    if (view.entity.kind == ComponentKind.compassBeacon && view.progress > 0) {
      return 'Hold ${compassDirection(view.entity.integer('target'))} — lighting beacon';
    }
    if (view.progress > 0 && view.progress < 1) {
      return 'Keep going — watch the mechanism';
    }
    return action;
  }
}
