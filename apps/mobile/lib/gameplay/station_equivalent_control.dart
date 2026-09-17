import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../levels/level_document_v2.dart';
import '../presentation/paper_palette.dart';
import 'station_controller.dart';

/// One directly visible control for the selected device; no second enable/menu
/// step after the station's explicit Start input action.
class StationEquivalentControl extends StatelessWidget {
  const StationEquivalentControl({super.key, required this.controller});
  final StationController controller;

  @override
  Widget build(BuildContext context) {
    final input = controller.equivalent;
    final source = input.sources.single;
    final definition = ComponentCatalogue.standard.channels[source]!;
    final enabled =
        controller.running && !controller.busy && input.enabled(source);
    if (input.isPulse(source)) {
      return FilledButton.tonalIcon(
        key: const ValueKey('station-touch-pulse'),
        onPressed: enabled ? () => input.pulse(source) : null,
        icon: const Icon(Icons.touch_app_outlined),
        label: Text(switch (source) {
          ChannelSource.motionPulse => 'Tap once to shake',
          ChannelSource.audioPulse => 'Tap a beat',
          _ => 'Tap to cover and uncover',
        }),
      );
    }
    final min = (definition['min']! as int).toDouble();
    final max = (definition['max']! as int).toDouble();
    final captions = switch (source) {
      ChannelSource.tiltX => ('Tilt left', 'Tilt right'),
      ChannelSource.tiltY => ('Tilt back', 'Tilt forward'),
      ChannelSource.relativeRotation => ('Rotate left', 'Rotate right'),
      ChannelSource.stability => ('Moving', 'Still'),
      ChannelSource.audioLevel => ('Quiet', 'Louder'),
      ChannelSource.pitch => ('Lower note', 'Higher note'),
      ChannelSource.cameraLuminance => ('Shade', 'Light'),
      ChannelSource.ambientLux => ('Dimmer', 'Brighter'),
      ChannelSource.cameraHue => ('Change colour', 'Change colour'),
      ChannelSource.pressure => ('Lower reading', 'Higher reading'),
      _ => ('Previous chart', 'Next chart'),
    };
    final zones = stationTargetZones(controller.view.entity, min, max);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Touch control',
          style: TextStyle(fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 4),
        if (zones.isNotEmpty)
          const Text(
            'Hold the handle in the gold area.',
            style: TextStyle(fontSize: 12),
          ),
        Stack(
          alignment: Alignment.center,
          children: [
            Positioned.fill(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: CustomPaint(painter: _TargetTrack(zones)),
              ),
            ),
            SliderTheme(
              data: SliderTheme.of(context).copyWith(
                activeTrackColor: PaperPalette.ink.withValues(alpha: .30),
                inactiveTrackColor: PaperPalette.ink.withValues(alpha: .14),
                thumbColor: PaperPalette.ink,
                trackHeight: 3,
              ),
              child: Slider(
                key: const ValueKey('station-touch-value'),
                value: input.value(source).toDouble(),
                min: min,
                max: max,
                semanticFormatterCallback: (v) =>
                    '${definition['label']} ${v.round()}',
                onChanged: enabled
                    ? (v) => input.setValue(source, v.round())
                    : null,
              ),
            ),
          ],
        ),
        Row(
          children: [
            Expanded(
              child: Text(captions.$1, style: const TextStyle(fontSize: 12)),
            ),
            Expanded(
              child: Text(
                captions.$2,
                textAlign: TextAlign.right,
                style: const TextStyle(fontSize: 12),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

/// Normalized visible goal areas including wraparound compass/colour targets.
/// These are hints only; the deterministic mechanism owns its acceptance rule.
List<(double, double)> stationTargetZones(
  LevelEntity e,
  double min,
  double max,
) {
  double unit(num value) => ((value - min) / (max - min)).clamp(0, 1);
  final target = e.parameters['target'];
  final tolerance = e.parameters['tolerance'];
  if (target is int && tolerance is int) {
    if (e.kind == ComponentKind.foldingBridge) {
      final minimumTilt = target - tolerance;
      return [
        e.choice('foldDirection') == 'left'
            ? (0, unit(-minimumTilt))
            : (unit(minimumTilt), 1),
      ];
    }
    final low = target - tolerance;
    final high = target + tolerance;
    final circular =
        e.kind == ComponentKind.compassBeacon ||
        e.kind == ComponentKind.colourLens;
    final span = max - min;
    return [
      if (circular && low < min) (unit(low + span), 1),
      (unit(low), unit(high)),
      if (circular && high > max) (0, unit(high - span)),
    ];
  }
  final threshold = e.parameters['threshold'];
  if (threshold is int) {
    final lower =
        e.kind == ComponentKind.shadowGate ||
        e.kind == ComponentKind.quietCrystal;
    return [lower ? (0, unit(threshold)) : (unit(threshold), 1)];
  }
  return const [];
}

class _TargetTrack extends CustomPainter {
  const _TargetTrack(this.zones);
  final List<(double, double)> zones;
  @override
  void paint(Canvas canvas, Size size) {
    for (final zone in zones) {
      final rect = Rect.fromLTRB(
        zone.$1 * size.width,
        size.height / 2 - 14,
        zone.$2 * size.width,
        size.height / 2 + 14,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(3)),
        Paint()..color = PaperPalette.light,
      );
      canvas.drawLine(
        rect.topLeft,
        rect.bottomLeft,
        Paint()
          ..color = PaperPalette.ink
          ..strokeWidth = 1.5,
      );
      canvas.drawLine(
        rect.topRight,
        rect.bottomRight,
        Paint()
          ..color = PaperPalette.ink
          ..strokeWidth = 1.5,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _TargetTrack oldDelegate) => true;
}
