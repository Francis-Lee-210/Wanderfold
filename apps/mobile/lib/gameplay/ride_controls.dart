import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'input/equivalent_world_input.dart';
import 'input/gameplay_sensor_input.dart';
import 'world/mechanism_simulation.dart';

/// An onboard control surface; using it never pauses or moves the traveller.
class RideControls extends StatefulWidget {
  const RideControls({
    super.key,
    required this.view,
    required this.source,
    required this.equivalent,
    required this.sensor,
    required this.onNative,
  });
  final MechanismView view;
  final ChannelSource source;
  final EquivalentWorldInput equivalent;
  final GameplaySensorInput sensor;
  final VoidCallback onNative;
  @override
  State<RideControls> createState() => _RideControlsState();
}

class _RideControlsState extends State<RideControls> {
  void _touch(int value) {
    widget.sensor.stop();
    setState(() {
      widget.equivalent.setEnabled(widget.source, true);
      widget.equivalent.setValue(widget.source, value);
    });
  }

  @override
  Widget build(BuildContext context) {
    final v = widget.view;
    final ferry = v.entity.kind == ComponentKind.ferryPlatform;
    final enabled =
        widget.equivalent.enabled(widget.source) && !widget.sensor.selected;
    final value = enabled ? widget.equivalent.value(widget.source) : 0;
    final instruction = v.reboardRequired
        ? 'Moored. Step ashore; board again to return.'
        : !v.departureReady
        ? 'Centre briefly, then choose a direction.'
        : v.blocked
        ? 'Path blocked. Reverse or step clear.'
        : ferry
        ? 'Tilt left / right · centre to stop'
        : 'Forward = up · back = down · centre = stop';
    return SizedBox(
      width: 304,
      child: Material(
        color: PaperPalette.paper.withValues(alpha: .96),
        borderRadius: BorderRadius.circular(14),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${ferry ? 'Ferry' : 'Lift'} · ${v.docked ? 'docked' : 'on board'}',
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
              Text(instruction, style: const TextStyle(fontSize: 11)),
              const SizedBox(height: 6),
              Row(
                children: [
                  for (final (amount, label) in [
                    (-700, ferry ? '← Left' : '↓ Back'),
                    (0, 'Centre'),
                    (700, ferry ? 'Right →' : 'Forward ↑'),
                  ])
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 2),
                        child: Semantics(
                          selected: enabled && value == amount,
                          child: FilledButton.tonal(
                            style: FilledButton.styleFrom(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 2,
                              ),
                              minimumSize: const Size(0, 36),
                              backgroundColor: enabled && value == amount
                                  ? PaperPalette.light
                                  : null,
                            ),
                            onPressed: () => _touch(amount),
                            child: Text(
                              label,
                              style: const TextStyle(fontSize: 11),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              if (!kIsWeb)
                TextButton.icon(
                  onPressed: widget.sensor.busy ? null : widget.onNative,
                  icon: const Icon(Icons.screen_rotation, size: 16),
                  label: Text(
                    widget.sensor.selected
                        ? 'Recenter phone tilt'
                        : 'Use phone tilt',
                    style: const TextStyle(fontSize: 11),
                  ),
                  style: TextButton.styleFrom(
                    minimumSize: const Size(0, 28),
                    padding: EdgeInsets.zero,
                  ),
                ),
              Text(
                widget.sensor.selected
                    ? widget.sensor.status
                    : enabled
                    ? 'Touch tilt active'
                    : 'Touch Centre to begin',
                style: const TextStyle(fontSize: 10),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
