import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../gameplay/input/world_input_frame.dart';
import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'sensor_features.dart';
import 'media_sensor_device.dart';
import 'sensor_session.dart';
import 'synthetic_sensor_device.dart';

/// Safe stationary diagnostics. Native collection starts only after Start.
class SensorLabPage extends StatefulWidget {
  const SensorLabPage({super.key, this.motionSensitivity = 100});
  final int motionSensitivity;
  @override
  State<SensorLabPage> createState() => _SensorLabPageState();
}

class _SensorLabPageState extends State<SensorLabPage>
    with WidgetsBindingObserver {
  late SensorSession _session;
  SyntheticSensorDevice? _synthetic;
  late final Timer _refresh;
  ChannelSource _source = ChannelSource.tiltX;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _session = SensorSession(
      device: MediaSensorDevice(),
      origin: WorldInputOrigin.native,
      motionSensitivity: widget.motionSensitivity,
    );
    _session.addListener(_changed);
    unawaited(_session.probe());
    _refresh = Timer.periodic(const Duration(milliseconds: 100), (_) {
      if (mounted && _session.running) setState(() {});
    });
  }

  Future<void> _switch(bool synthetic) async {
    setState(() => _busy = true);
    await _session.close();
    if (!mounted) return;
    _synthetic = synthetic ? SyntheticSensorDevice() : null;
    _session = SensorSession(
      device: _synthetic ?? MediaSensorDevice(),
      origin: synthetic ? WorldInputOrigin.synthetic : WorldInputOrigin.native,
      motionSensitivity: widget.motionSensitivity,
    );
    _session.addListener(_changed);
    await _session.probe();
    if (mounted) setState(() => _busy = false);
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) unawaited(_session.stop());
  }

  @override
  void dispose() {
    _refresh.cancel();
    WidgetsBinding.instance.removeObserver(this);
    _session.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: PaperPalette.paper,
    appBar: AppBar(title: const Text('Sensor studio · stationary test')),
    body: SafeArea(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final wide = constraints.maxWidth >= 650;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (wide)
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(child: _controls()),
                      const SizedBox(width: 18),
                      Expanded(child: _reading()),
                    ],
                  )
                else ...[
                  _controls(),
                  const SizedBox(height: 14),
                  _reading(),
                ],
                const SizedBox(height: 12),
                if (_session.device case final MediaSensorDevice device)
                  ValueListenableBuilder<CameraController?>(
                    valueListenable: device.preview,
                    builder: (context, camera, _) => camera == null
                        ? const SizedBox.shrink()
                        : SizedBox(
                            height: 160,
                            child: Center(
                              child: AspectRatio(
                                aspectRatio: camera.value.aspectRatio,
                                child: CameraPreview(
                                  camera,
                                  child: Center(
                                    child: FractionallySizedBox(
                                      widthFactor: 0.5,
                                      heightFactor: 0.5,
                                      child: DecoratedBox(
                                        decoration: BoxDecoration(
                                          border: Border.all(
                                            color: Colors.white,
                                            width: 2,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                  ),
                const Text(
                  'Native API availability does not prove a physical sensor test. Synthetic scenarios use the same calibration code. Raw readings remain in memory.',
                  style: TextStyle(fontSize: 12),
                ),
                ExpansionTile(
                  title: const Text('All nine hardware families'),
                  children: [
                    for (final family in SensorFamily.values)
                      ListTile(
                        dense: true,
                        title: Text(
                          '${family.name}: ${_session.capabilities[family]?.support.name ?? 'checking'}',
                        ),
                        subtitle: Text(
                          '${_session.capabilities[family]?.permission.name ?? ''} · ${_session.capabilities[family]?.reason ?? ''}',
                        ),
                      ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    ),
  );

  Widget _controls() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      SegmentedButton<bool>(
        segments: const [
          ButtonSegment(value: false, label: Text('Native API')),
          ButtonSegment(value: true, label: Text('Synthetic fixture')),
        ],
        selected: {_synthetic != null},
        onSelectionChanged: _busy ? null : (value) => _switch(value.single),
      ),
      const SizedBox(height: 8),
      DropdownButtonFormField<ChannelSource>(
        initialValue: _source,
        isExpanded: true,
        decoration: const InputDecoration(
          labelText: 'Mechanism signal',
          isDense: true,
        ),
        items: ChannelSource.values
            .map(
              (source) => DropdownMenuItem(
                value: source,
                child: Text(
                  ComponentCatalogue.standard.channels[source]!['label']!
                      as String,
                ),
              ),
            )
            .toList(),
        onChanged: _busy
            ? null
            : (value) async {
                if (value == null) return;
                await _session.stop();
                if (mounted) setState(() => _source = value);
              },
      ),
      if (_synthetic != null)
        Padding(
          padding: const EdgeInsets.only(top: 8),
          child: DropdownButtonFormField<SyntheticScene>(
            initialValue: _synthetic!.scene,
            isExpanded: true,
            decoration: const InputDecoration(
              labelText: 'Synthetic scenario',
              isDense: true,
            ),
            items: SyntheticScene.values
                .map(
                  (scene) =>
                      DropdownMenuItem(value: scene, child: Text(scene.name)),
                )
                .toList(),
            onChanged: (value) {
              if (value != null) {
                setState(() => _synthetic!.scene = value);
              }
            },
          ),
        ),
      const SizedBox(height: 10),
      if (_synthetic == null)
        for (final family in familiesFor([_source]).where(
          (f) =>
              f == SensorFamily.microphone ||
              f == SensorFamily.camera ||
              f == SensorFamily.location,
        )) ...[
          Text(
            family == SensorFamily.microphone
                ? 'Use a quiet sound or hum. Brief audio stays in memory; nothing is recorded to a file or uploaded.'
                : family == SensorFamily.location
                ? 'Stay seated for one coarse region seed. Coordinates stay inside the native adapter and are discarded. No travel is needed; a manual seed works too.'
                : 'Aim at one colour or cover the camera after calibration. The centre frame is processed in memory, without saving images.',
            style: const TextStyle(fontSize: 12),
          ),
          if (_session.capabilities[family]?.support ==
                  SensorSupport.available &&
              _session.capabilities[family]?.permission !=
                  SensorPermission.granted)
            OutlinedButton(
              onPressed: _busy
                  ? null
                  : () async {
                      setState(() => _busy = true);
                      await _session.requestAccess(family);
                      if (mounted) setState(() => _busy = false);
                    },
              child: Text('Request ${family.name} access'),
            ),
        ],
      Wrap(
        spacing: 8,
        runSpacing: 4,
        children: [
          FilledButton(
            onPressed: _busy ? null : () => _session.start([_source]),
            child: Text(
              _session.running ? 'Recenter / restart' : 'Start selected source',
            ),
          ),
          OutlinedButton(
            onPressed: _busy ? null : () => _session.stop(),
            child: const Text('Stop'),
          ),
        ],
      ),
      const SizedBox(height: 8),
      Text(
        _session.message,
        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
      ),
      if (_source == ChannelSource.proximityRelease)
        const Text(
          'Stay stationary. iOS may darken the screen while near; uncover to finish. No hazard or game timer runs here.',
          style: TextStyle(fontSize: 12),
        ),
    ],
  );

  Widget _reading() {
    final signal = _session.signal(_source);
    final definition = ComponentCatalogue.standard.channels[_source]!;
    final min = definition['min']! as int;
    final max = definition['max']! as int;
    final ready = signal.state == SensorSignalState.ready;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: PaperPalette.mist,
        border: Border.all(color: PaperPalette.ink),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${definition['label']} · ${signal.state.name}',
            key: const ValueKey('sensor-signal-state'),
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Text(
            ready
                ? 'Normalized value ${signal.value} · quality ${signal.quality}/1000'
                : 'No usable value · quality ${signal.quality}/1000',
            key: const ValueKey('sensor-signal-value'),
          ),
          const SizedBox(height: 12),
          LinearProgressIndicator(
            value: ready ? (signal.value - min) / (max - min) : 0,
            minHeight: 14,
            color: PaperPalette.moss,
          ),
          const SizedBox(height: 12),
          Text(
            signal.reason.isEmpty
                ? (ready
                      ? 'Input is available to the world-input adapter.'
                      : 'No usable input is available from this source.')
                : signal.reason,
          ),
          const SizedBox(height: 8),
          Text(
            'Required hardware: ${familiesFor([_source]).map((f) => f.name).join(', ')}',
            style: const TextStyle(fontSize: 12),
          ),
        ],
      ),
    );
  }
}
