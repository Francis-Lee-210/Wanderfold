import 'dart:async';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import '../preferences/player_preferences.dart';
import '../sensors/media_sensor_device.dart';
import '../sensors/synthetic_sensor_device.dart';
import 'mechanism_lesson.dart';
import 'station_compass_control.dart';
import 'station_equivalent_control.dart';
import 'station_input_actions.dart';
import 'station_scene_preview.dart';
import 'input/world_input_replay.dart';
import 'station_controller.dart';
import 'world/level_simulation.dart';

class StationPage extends StatefulWidget {
  const StationPage({
    super.key,
    required this.level,
    required this.ids,
    required this.replays,
    required this.onConfirmed,
    this.preferences = const PlayerPreferences(),
    this.initialInput,
  });
  final LevelSimulation level;
  final List<String> ids;
  final Map<String, WorldInputReplay> replays;
  final ValueChanged<StationController> onConfirmed;
  final PlayerPreferences preferences;

  /// An explicit source action takes precedence over the saved default.
  final StationInputMode? initialInput;
  @override
  State<StationPage> createState() => _StationPageState();
}

class _StationPageState extends State<StationPage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late StationController _controller;
  late final Ticker _ticker;
  Duration _previous = Duration.zero;
  bool _foreground = true;
  bool _saving = false;
  bool _copied = false;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _select(widget.ids.first);
    _ticker = createTicker((elapsed) {
      final delta = elapsed - _previous;
      _previous = elapsed;
      if (_foreground) _controller.advance(delta.inMicroseconds / 1000000);
    })..start();
  }

  void _select(String id) {
    _copied = false;
    _controller = StationController(
      widget.level,
      id,
      replay: widget.replays[id],
      motionSensitivity: widget.preferences.motionSensitivity,
    )..addListener(_changed);
    final input =
        widget.initialInput ??
        (widget.preferences.defaultStationInput == DefaultStationInput.native
            ? StationInputMode.native
            : StationInputMode.equivalent);
    if (input != StationInputMode.equivalent) {
      unawaited(_controller.choose(input));
    }
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  void _saveClip() {
    if (_controller.clip != null) {
      widget.replays[_controller.entityId] = _controller.clip!;
    }
  }

  Future<void> _switchEntity(String id) async {
    if (_saving) return;
    setState(() => _saving = true);
    await _controller.stop();
    if (!mounted) return;
    _saveClip();
    _controller.dispose();
    setState(() {
      _select(id);
      _saving = false;
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _foreground = state == AppLifecycleState.resumed;
    if (!_foreground) {
      _controller.interrupt();
    } else if (mounted) {
      setState(() {});
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    WidgetsBinding.instance.removeObserver(this);
    _controller.dispose();
    _saveClip();
    super.dispose();
  }

  Future<void> _confirm() async {
    if (!_foreground || _saving) return;
    setState(() => _saving = true);
    try {
      await _controller.confirm();
      if (!mounted || !_foreground) return;
      _saveClip();
      widget.onConfirmed(_controller);
      Navigator.of(context).pop(true);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'The station changed. Start again before keeping a result.',
            ),
          ),
        );
      }
    }
    if (mounted) setState(() => _saving = false);
  }

  Future<void> _cancel() async {
    if (_saving) return;
    setState(() => _saving = true);
    await _controller.stop();
    if (mounted) Navigator.of(context).pop(false);
  }

  Future<void> _capturePressure() async {
    if (!_foreground || _saving) return;
    setState(() => _saving = true);
    try {
      await _controller.capturePressure();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Pressure changed. Wait for a ready sample and try again.',
            ),
          ),
        );
      }
    }
    if (mounted) setState(() => _saving = false);
  }

  Future<void> _import() async {
    if (_saving) return;
    setState(() => _saving = true);
    await _controller.stop();
    if (!mounted) return;
    final value = await showDialog<String>(
      context: context,
      builder: (context) => const _ReplayImportDialog(),
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (value == null) return;
    try {
      _controller.importReplay(value);
      _saveClip();
    } catch (_) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'This input replay is invalid or belongs to another map, mechanism or rules version.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _controller;
    final entity = c.view.entity;
    final lesson = MechanismLesson.forEntity(entity, world: c.preview);
    final compass =
        entity.kind == ComponentKind.compassBeacon ||
        entity.kind == ComponentKind.compassBridge;
    final source = widget.level.mechanisms!.level.channels
        .singleWhere((ch) => ch.id == entity.binding)
        .source;
    final signal = c.sensor?.signal(source);
    final label = ComponentCatalogue.standard.components[entity.kind]!.label;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) unawaited(_cancel());
      },
      child: Scaffold(
        backgroundColor: PaperPalette.mist,
        appBar: AppBar(
          toolbarHeight: 44,
          title: Text(
            compass
                ? 'Compass · ${c.mode == StationInputMode.equivalent ? 'touch' : 'heading'}'
                : 'Control · $label',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 17),
          ),
          actions: const [
            Padding(
              padding: EdgeInsets.only(right: 16),
              child: Center(
                child: Text(
                  'Traveller waiting',
                  style: TextStyle(fontSize: 12),
                ),
              ),
            ),
          ],
        ),
        body: SafeArea(
          top: false,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final compact =
                  constraints.maxHeight < 300 ||
                  MediaQuery.textScalerOf(context).scale(14) > 20;
              final panelWidth = (constraints.maxWidth * .37).clamp(
                constraints.maxWidth < 560 ? 212.0 : 260.0,
                380.0,
              );
              return Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (!compact)
                          Padding(
                            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Icon(
                                  lesson.icon,
                                  color: PaperPalette.ink,
                                  size: 25,
                                ),
                                const SizedBox(width: 9),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        lesson.action,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 17,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        Expanded(
                          child: ClipRect(
                            child: StationScenePreview(
                              key: ValueKey('scene-${c.entityId}'),
                              controller: c,
                            ),
                          ),
                        ),
                        Container(
                          color: PaperPalette.paper,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 9,
                          ),
                          child: Row(
                            children: [
                              Icon(
                                c.canConfirm
                                    ? Icons.check_circle_outline
                                    : lesson.icon,
                                color: c.view.blocked
                                    ? PaperPalette.danger
                                    : PaperPalette.ink,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  !c.previewValid
                                      ? 'Input stopped — start again'
                                      : c.canConfirm
                                      ? lesson.ready
                                      : lesson.status(
                                          c.view,
                                          running: c.running,
                                        ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  key: const ValueKey('station-visible-status'),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 14,
                                  ),
                                ),
                              ),
                              if (c.view.progress > 0 && !c.view.active)
                                SizedBox(
                                  width: 34,
                                  height: 34,
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      CircularProgressIndicator(
                                        value: c.view.progress.clamp(0, 1),
                                        strokeWidth: 4,
                                        color: PaperPalette.ink,
                                        backgroundColor: PaperPalette.light,
                                      ),
                                      Text(
                                        '${(c.view.progress * 100).round()}',
                                        style: const TextStyle(fontSize: 10),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(
                    width: panelWidth,
                    child: Material(
                      color: PaperPalette.paper,
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            StationInputActions(
                              controller: c,
                              source: source,
                              enabled: _foreground && !_saving,
                              compass: compass,
                            ),
                            Expanded(
                              child: SingleChildScrollView(
                                key: const ValueKey('station-options-scroll'),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 10,
                                ),
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    if (compact && !compass)
                                      Text(
                                        lesson.action,
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    if (compass)
                                      StationCompassControl(controller: c)
                                    else if (c.mode ==
                                            StationInputMode.equivalent &&
                                        c.pressureEnvironment == null)
                                      StationEquivalentControl(controller: c),
                                    const SizedBox(height: 10),
                                    if (!compass)
                                      Text(
                                        lesson.effect,
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                    if (c.mode == StationInputMode.native &&
                                        signal != null) ...[
                                      Text(
                                        signal.reason.isNotEmpty
                                            ? signal.reason
                                            : c.sensor!.message,
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                      _cameraPreview(c),
                                    ],
                                    if (c.pressureSampling)
                                      _pressureControls(c),
                                    if (entity.kind ==
                                        ComponentKind.pressureLift)
                                      Text(
                                        'Island height ${((entity.y * 32 - c.view.y) / 32).toStringAsFixed(1)} tiles above its starting position.',
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                    const SizedBox(height: 12),
                                    Text(
                                      c.message,
                                      style: const TextStyle(fontSize: 12),
                                    ),
                                    const Divider(height: 24),
                                    DropdownButtonFormField<StationInputMode>(
                                      key: ValueKey(
                                        'mode-${c.entityId}-${c.mode.name}',
                                      ),
                                      initialValue: c.mode,
                                      isExpanded: true,
                                      decoration: const InputDecoration(
                                        labelText: 'Input source',
                                        isDense: true,
                                      ),
                                      items: [
                                        for (final mode
                                            in StationInputMode.values)
                                          DropdownMenuItem(
                                            value: mode,
                                            child: Text(
                                              switch (mode) {
                                                StationInputMode.equivalent =>
                                                  'Equivalent touch',
                                                StationInputMode.native =>
                                                  'Native sensors',
                                                StationInputMode.synthetic =>
                                                  'Synthetic fixture',
                                                StationInputMode.replay =>
                                                  'Input replay',
                                              },
                                              style: const TextStyle(
                                                fontSize: 13,
                                              ),
                                            ),
                                          ),
                                      ],
                                      onChanged: c.busy || _saving
                                          ? null
                                          : (mode) {
                                              if (mode != null) {
                                                unawaited(c.choose(mode));
                                              }
                                            },
                                    ),
                                    if (widget.ids.length > 1) ...[
                                      const SizedBox(height: 12),
                                      DropdownButtonFormField<String>(
                                        key: ValueKey('entity-${c.entityId}'),
                                        initialValue: c.entityId,
                                        isExpanded: true,
                                        decoration: const InputDecoration(
                                          labelText: 'Nearby mechanism',
                                          isDense: true,
                                        ),
                                        items: [
                                          for (final id in widget.ids)
                                            DropdownMenuItem(
                                              value: id,
                                              child: Text(
                                                ComponentCatalogue
                                                    .standard
                                                    .components[widget
                                                        .level
                                                        .mechanisms!
                                                        .view(id)
                                                        .entity
                                                        .kind]!
                                                    .label,
                                                overflow: TextOverflow.ellipsis,
                                                style: const TextStyle(
                                                  fontSize: 13,
                                                ),
                                              ),
                                            ),
                                        ],
                                        onChanged: c.busy || _saving
                                            ? null
                                            : (id) {
                                                if (id != null) {
                                                  unawaited(_switchEntity(id));
                                                }
                                              },
                                      ),
                                    ],
                                    if (c.mode == StationInputMode.native) ...[
                                      const SizedBox(height: 8),
                                      const Text(
                                        'Collection starts only when you press Start input and stops before returning to play.',
                                        style: TextStyle(fontSize: 12),
                                      ),
                                    ],
                                    if (c.mode == StationInputMode.synthetic &&
                                        c.pressureEnvironment == null)
                                      DropdownButtonFormField<SyntheticScene>(
                                        initialValue: c.scene,
                                        decoration: const InputDecoration(
                                          labelText: 'Synthetic scenario',
                                        ),
                                        items: [
                                          for (final scene
                                              in SyntheticScene.values)
                                            DropdownMenuItem(
                                              value: scene,
                                              child: Text(scene.name),
                                            ),
                                        ],
                                        onChanged:
                                            c.running || c.busy || _saving
                                            ? null
                                            : (scene) {
                                                if (scene != null) {
                                                  setState(
                                                    () => c.scene = scene,
                                                  );
                                                }
                                              },
                                      ),
                                    const SizedBox(height: 12),
                                    ExpansionTile(
                                      tilePadding: EdgeInsets.zero,
                                      title: const Text(
                                        'Input details & replay',
                                        style: TextStyle(fontSize: 12),
                                      ),
                                      children: [
                                        if (signal != null)
                                          Text(
                                            '${signal.state.name} · value ${signal.value} · quality ${signal.quality}/1000',
                                            style: const TextStyle(
                                              fontSize: 12,
                                            ),
                                          ),
                                        if (entity.parameters.containsKey(
                                          'target',
                                        ))
                                          Text(
                                            'Target ${entity.parameters['target']} ± ${entity.parameters['tolerance']}',
                                            style: const TextStyle(
                                              fontSize: 12,
                                            ),
                                          ),
                                        if (entity.kind ==
                                            ComponentKind.regionStar)
                                          Text('Seed ${c.view.seed}'),
                                        TextButton(
                                          onPressed:
                                              c.clip == null ||
                                                  c.running ||
                                                  c.busy ||
                                                  _saving
                                              ? null
                                              : () async {
                                                  await Clipboard.setData(
                                                    ClipboardData(
                                                      text: c.clip!.encode(),
                                                    ),
                                                  );
                                                  if (mounted) {
                                                    setState(
                                                      () => _copied = true,
                                                    );
                                                  }
                                                },
                                          child: const Text(
                                            'Copy input replay',
                                          ),
                                        ),
                                        if (_copied)
                                          const Text(
                                            'Input replay copied',
                                            style: TextStyle(fontSize: 12),
                                          ),
                                        TextButton(
                                          onPressed: c.busy || _saving
                                              ? null
                                              : _import,
                                          child: const Text('Import replay'),
                                        ),
                                        Text(
                                          '${(c.capturedTicks / 120).toStringAsFixed(1)} s input clip · up to 60 s',
                                          style: const TextStyle(fontSize: 12),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            FilledButton.tonal(
                              onPressed: c.canConfirm && _foreground && !_saving
                                  ? _confirm
                                  : null,
                              style: FilledButton.styleFrom(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                ),
                                textStyle: Theme.of(context)
                                    .textTheme
                                    .labelLarge
                                    ?.copyWith(fontSize: 12),
                              ),
                              child: const Text(
                                'Keep result & play',
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _pressureControls(StationController c) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const SizedBox(height: 10),
      if (c.pressureEnvironment case final environment?) ...[
        Text(
          'Captured environment ${environment.value} · ${environment.origin.name} · quality ${environment.quality}/1000',
          style: const TextStyle(fontSize: 12),
        ),
        const Text(
          'Collection stopped. Ballast is an equivalent control; the captured environment stays fixed.',
          style: TextStyle(fontSize: 12),
        ),
        Text('Ballast ${c.pressureBallast}'),
        Slider(
          key: const ValueKey('pressure-ballast'),
          value: c.pressureBallast!.toDouble(),
          min: c.minimumPressureBallast!.toDouble(),
          max: c.maximumPressureBallast!.toDouble(),
          label: '${c.pressureBallast}',
          semanticFormatterCallback: (value) => 'Ballast ${value.round()}',
          onChanged: c.canAdjustPressure && !_saving && _foreground
              ? (value) => c.setPressureBallast(value.round())
              : null,
        ),
        OutlinedButton(
          onPressed: c.canAdjustPressure && !_saving && _foreground
              ? c.balancePressure
              : null,
          child: const Text('Balance'),
        ),
      ] else
        FilledButton.tonal(
          onPressed: c.canCapturePressure && !_saving && _foreground
              ? _capturePressure
              : null,
          child: const Text('Use this sample'),
        ),
    ],
  );

  Widget _cameraPreview(StationController c) {
    if (c.sensor?.device case final MediaSensorDevice device) {
      return ValueListenableBuilder<CameraController?>(
        valueListenable: device.preview,
        builder: (context, camera, _) => camera == null
            ? const SizedBox.shrink()
            : SizedBox(
                height: 120,
                child: Center(
                  child: AspectRatio(
                    aspectRatio: camera.value.aspectRatio,
                    child: CameraPreview(
                      camera,
                      child: Center(
                        child: FractionallySizedBox(
                          widthFactor: .5,
                          heightFactor: .5,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              border: Border.all(color: Colors.white, width: 2),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
      );
    }
    return const SizedBox.shrink();
  }
}

/// The editing controller lives through the dialog's exit animation.
/// showDialog's result completes before the route is actually unmounted.
class _ReplayImportDialog extends StatefulWidget {
  const _ReplayImportDialog();
  @override
  State<_ReplayImportDialog> createState() => _ReplayImportDialogState();
}

class _ReplayImportDialogState extends State<_ReplayImportDialog> {
  final _text = TextEditingController();
  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Import input replay'),
    content: SizedBox(
      width: 420,
      child: TextField(
        controller: _text,
        maxLines: 6,
        maxLength: WorldInputReplay.maxBytes,
        decoration: const InputDecoration(labelText: 'Normalized replay JSON'),
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed: () => Navigator.pop(context, _text.text),
        child: const Text('Validate replay'),
      ),
    ],
  );
}
