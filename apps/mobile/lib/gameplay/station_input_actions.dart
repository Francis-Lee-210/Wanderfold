import 'package:flutter/material.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import '../sensors/sensor_features.dart';
import 'station_controller.dart';

/// The action needed next and the current device state stay outside the
/// scrolling help panel. Granting access never starts collection.
class StationInputActions extends StatelessWidget {
  const StationInputActions({
    super.key,
    required this.controller,
    required this.source,
    required this.enabled,
    required this.compass,
  });

  final StationController controller;
  final ChannelSource source;
  final bool enabled, compass;

  SensorFamily? get _permissionNeeded {
    if (controller.mode != StationInputMode.native) return null;
    for (final family in familiesFor([source])) {
      final capability = controller.sensor?.capabilities[family];
      if ((family == SensorFamily.microphone ||
              family == SensorFamily.camera ||
              family == SensorFamily.location) &&
          capability?.support == SensorSupport.available &&
          capability?.permission == SensorPermission.required) {
        return family;
      }
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final permission = _permissionNeeded;
    final signal = c.sensor?.signal(source);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: FilledButton(
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  textStyle: Theme.of(context).textTheme.labelLarge
                      ?.copyWith(fontSize: 12),
                ),
                onPressed: !enabled || c.busy
                    ? null
                    : permission != null
                    ? () => c.requestAccess(permission)
                    : c.start,
                child: Text(
                  permission != null
                      ? 'Allow ${permission.name}'
                      : c.pressureEnvironment != null
                      ? 'Sample again'
                      : c.running
                      ? compass
                            ? 'Restart'
                            : 'Recenter / restart'
                      : 'Start input',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
            IconButton(
              tooltip: 'Stop input',
              onPressed: enabled ? c.stop : null,
              icon: const Icon(Icons.stop_circle_outlined),
            ),
          ],
        ),
        if (c.mode == StationInputMode.native && signal != null)
          Semantics(
            liveRegion: true,
            child: InkWell(
              key: const ValueKey('station-native-status'),
              borderRadius: BorderRadius.circular(10),
              onTap: () => _details(context, signal),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 7),
                child: Row(
                  children: [
                    Icon(
                      signal.state == SensorSignalState.ready
                          ? Icons.sensors
                          : signal.state ==
                                    SensorSignalState.permissionRequired ||
                                signal.state == SensorSignalState.denied
                          ? Icons.lock_outline
                          : Icons.sensors_off,
                      size: 19,
                      color: signal.state == SensorSignalState.ready
                          ? PaperPalette.ink
                          : PaperPalette.danger,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        c.busy ? 'Connecting…' : _status(signal),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 4),
                    const Icon(Icons.info_outline, size: 17),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }

  String _status(SensorSignal signal) => switch (signal.state) {
    SensorSignalState.permissionRequired => 'Access needed before Start',
    SensorSignalState.denied => 'Access blocked — check Settings',
    SensorSignalState.unsupported => 'Sensor unavailable — use touch',
    SensorSignalState.stale => 'No fresh input — restart',
    SensorSignalState.interrupted => 'Input interrupted — restart',
    SensorSignalState.degraded =>
      source == ChannelSource.heading
          ? 'Compass needs calibration'
          : 'Input unclear — tap for help',
    SensorSignalState.calibrating =>
      signal.reason.startsWith('Waiting for')
          ? 'Waiting for phone input'
          : source == ChannelSource.tiltX ||
                source == ChannelSource.tiltY ||
                source == ChannelSource.relativeRotation
          ? 'Hold still to centre'
          : 'Calibrating — tap for help',
    SensorSignalState.ready => 'Phone input active',
    SensorSignalState.idle => 'Ready — tap Start input',
  };

  void _details(BuildContext context, SensorSignal signal) {
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(_status(signal)),
        scrollable: true,
        content: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (signal.reason.isNotEmpty) Text(signal.reason),
            if (signal.state == SensorSignalState.denied)
              const Text(
                'Allow access for Swaybound in iPhone Settings, then return and start again. Touch input is also available.',
              ),
            const SizedBox(height: 12),
            Text(controller.sensor!.message),
            const SizedBox(height: 12),
            Text(
              '${source.name} · ${signal.state.name}\nValue ${signal.value} · quality ${signal.quality}/1000',
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }
}
