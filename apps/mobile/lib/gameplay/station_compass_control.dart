import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import 'compass_dial.dart';
import 'compass_direction.dart';
import 'station_controller.dart';
import 'world/compass_bridge.dart';

class StationCompassControl extends StatelessWidget {
  const StationCompassControl({super.key, required this.controller});
  final StationController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final view = c.view;
    final target = compassTarget(view.entity);
    final bridge = view.entity.kind == ComponentKind.compassBridge;
    final touch = c.mode == StationInputMode.equivalent;
    final enabled =
        touch &&
        c.running &&
        !c.busy &&
        c.equivalent.enabled(ChannelSource.heading);
    final value = touch && c.running
        ? c.equivalent.value(ChannelSource.heading)
        : view.inputValue;
    final height = MediaQuery.sizeOf(context).height;
    final diameter = height < 350
        ? 116.0
        : height < 390
        ? 132.0
        : 152.0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: SizedBox.square(
            dimension: diameter,
            child: CompassDial(
              key: const ValueKey('station-compass-dial'),
              value: value ?? (touch ? (target + 500) % 1000 : null),
              target: target,
              tolerance: compassTolerance(view.entity),
              progress: view.progress,
              active: view.active,
              onChanged: enabled
                  ? (value) =>
                        c.equivalent.setValue(ChannelSource.heading, value)
                  : null,
            ),
          ),
        ),
        Text(
          view.active
              ? bridge
                    ? 'Bridge locked — safe to cross'
                    : 'Direction held — beacon lit'
              : 'Aim for ${compassDirection(target)}',
          textAlign: TextAlign.center,
          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        ),
        const SizedBox(height: 4),
        Text(switch (c.mode) {
          StationInputMode.equivalent =>
            bridge
                ? 'Drag into the gold arc. Let the board settle, then hold for ${(view.entity.integer('dwellMs') / 1000).toStringAsFixed(1)} s to lock both ends.'
                : 'Drag the needle into the gold arc, then let go and wait for the ring to fill.',
          StationInputMode.native => 'Hold the phone flat and turn it like a compass. Match the gold arc and hold steady.',
          StationInputMode.synthetic =>
            'The needle follows the selected synthetic heading fixture.',
          StationInputMode.replay =>
            'The needle follows the recorded heading in this input replay.',
        }, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}
