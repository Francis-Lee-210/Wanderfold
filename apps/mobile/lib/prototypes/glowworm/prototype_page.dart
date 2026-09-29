import 'dart:async';
import 'dart:ui' show ViewFocusEvent, ViewFocusState;
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../../gameplay/movement/player_input_frame.dart';
import '../../levels/component_catalogue.dart';
import '../../sensors/sensor_signal.dart';
import 'prototype_capture.dart';
import 'prototype_painter.dart';
import 'prototype_store.dart';
import 'prototype_world.dart';

class GlowwormPrototypePage extends StatefulWidget {
  const GlowwormPrototypePage({super.key, this.capture, this.initialWorld});
  final PrototypeCapture? capture;
  final PrototypeWorld? initialWorld;
  @override
  State<GlowwormPrototypePage> createState() => _GlowwormPrototypePageState();
}

class _GlowwormPrototypePageState extends State<GlowwormPrototypePage>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final PrototypeCapture capture;
  late final Ticker ticker;
  final store = PrototypeStore();
  PrototypeWorld world = PrototypeWorld();
  Duration? last;
  double accumulator = 0, horizontal = 0, authorTilt = 0;
  bool jump = false, pressed = false, released = false, busy = false;
  int generation = 0;
  String message = 'Experimental rooms · not a finished level';
  String? browserSave;
  final List<double> buildMs = [], rasterMs = [];
  int frameCount = 0, overBudget = 0;
  @override
  void initState() {
    super.initState();
    world = widget.initialWorld ?? PrototypeWorld();
    capture =
        widget.capture ??
        PrototypeCapture(
          author:
              kIsWeb || const bool.fromEnvironment('GLOWWORM_P2_AUTHOR_INPUT'),
        );
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addTimingsCallback(_timings);
    ticker = createTicker(_tick)..start();
  }

  void _timings(List<FrameTiming> frames) {
    if (world.paused) return;
    for (final f in frames) {
      frameCount++;
      if (math.max(
            f.buildDuration.inMicroseconds,
            f.rasterDuration.inMicroseconds,
          ) >
          16667) {
        overBudget++;
      }
      buildMs.add(f.buildDuration.inMicroseconds / 1000);
      rasterMs.add(f.rasterDuration.inMicroseconds / 1000);
      if (buildMs.length > 3600) {
        buildMs.removeAt(0);
        rasterMs.removeAt(0);
      }
    }
  }

  void _tick(Duration now) {
    final elapsed = last == null ? 0.0 : (now - last!).inMicroseconds / 1000000;
    last = now;
    if (world.paused) {
      accumulator = 0;
      return;
    }
    if (!capture.author) {
      final tiltNeeded = !world.scenic || world.ferry == FerryPhase.manual;
      final problem = capture.blockedReason(
        microphone: world.microphoneWanted,
        tilt: tiltNeeded,
      );
      if (problem != null) {
        _pause();
        setState(() => message = problem);
        return;
      }
      final signals = [
        if (tiltNeeded) capture.session.signal(ChannelSource.tiltX),
        if (world.microphoneWanted)
          capture.session.signal(ChannelSource.audioPulse),
      ];
      // Readiness belongs to each source. A calibrating/degraded microphone
      // must not freeze walking/tilt; a calibrating tilt must not discard sound.
      // takeFrame filters invalid samples and consumes each valid onset once.
      final level = capture.session.signal(ChannelSource.audioLevel);
      message = signals
          .map(
            (s) =>
                '${s.source.name}: ${s.state.name}'
                '${s.state == SensorSignalState.ready ? "" : " (${s.reason})"}',
          )
          .join(' | ');
      if (world.microphoneWanted) {
        message +=
            ' | level ${level.value ~/ 10}% (trigger 50%) | accepted ${world.pulseCount}';
      }
    }
    accumulator += elapsed.clamp(0, .1);
    final phase = world.ferry;
    while (accumulator >= PrototypeWorld.dt &&
        !world.paused &&
        !world.complete) {
      final frame = capture.frame(world.ticks);
      final tilt = capture.author
          ? authorTilt
          : (frame.usable(ChannelSource.tiltX, world.ticks)?.value ?? 0) / 1000;
      final pulse =
          (frame.usable(ChannelSource.audioPulse, world.ticks)?.value ?? 0) > 0;
      world.step(
        PlayerInputFrame(
          horizontal: horizontal,
          jumpHeld: jump,
          jumpPressed: pressed,
          jumpReleased: released,
        ),
        tilt: tilt,
        pulse: pulse,
      );
      pressed = false;
      released = false;
      accumulator -= PrototypeWorld.dt;
    }
    if (phase != world.ferry) {
      // Only manual sailing needs tilt. Later phases keep the same ambient
      // playback; a full pause/start here would rewind water at every handoff.
      _clear();
      if (world.complete) {
        _pause();
      } else if (phase == FerryPhase.manual) {
        unawaited(capture.session.stop());
      }
      unawaited(_save());
    } else if (world.paused || world.complete) {
      _pause();
    }
    if (mounted) setState(() {});
  }

  void _clear() {
    horizontal = 0;
    authorTilt = 0;
    jump = false;
    pressed = false;
    released = false;
    accumulator = 0;
  }

  void _pause() {
    generation++;
    world.paused = true;
    _clear();
    unawaited(capture.stop());
    if (mounted) setState(() {});
  }

  Future<void> _start() async {
    if (busy) return;
    final token = ++generation;
    setState(() {
      busy = true;
      message = 'Starting input and ambience…';
    });
    await capture.start(
      microphone: world.microphoneWanted,
      caveAmbience: world.room != PrototypeRoom.slopes,
      tilt: !world.scenic || world.ferry == FerryPhase.manual,
    );
    if (!mounted || token != generation) {
      if (mounted) setState(() => busy = false);
      return;
    }
    final needsSensor = !world.scenic || world.ferry == FerryPhase.manual;
    final allowed =
        capture.error == null &&
        (capture.author || !needsSensor || capture.session.running);
    setState(() {
      busy = false;
      world.paused = !allowed;
      message = capture.status;
      last = null;
    });
  }

  Future<void> _room(PrototypeRoom room) async {
    _pause();
    await capture.stop();
    if (!mounted) return;
    setState(() {
      world = PrototypeWorld(room: room);
      frameCount = 0;
      overBudget = 0;
      buildMs.clear();
      rasterMs.clear();
      message = 'Room ready. Start when safe; permission buttons do not start capture.';
    });
    await _save();
  }

  Future<void> _permission(SensorFamily family) async {
    _pause();
    setState(() => busy = true);
    try {
      await capture.permission(family);
    } finally {
      if (mounted) {
        setState(() {
          busy = false;
          message = capture.status;
        });
      }
    }
  }

  Future<void> _save() async {
    try {
      final text = world.save();
      PrototypeWorld.restore(text);
      if (kIsWeb) {
        browserSave = text;
      } else {
        await store.write(text);
      }
      if (mounted) {
        setState(
          () => message = kIsWeb
              ? 'Saved in this browser session only'
              : 'Saved separate P2 resume file',
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => message = 'Save refused: land safely first. $e');
      }
    }
  }

  Future<void> _restore() async {
    _pause();
    if (busy) return;
    setState(() => busy = true);
    try {
      final restored = kIsWeb
          ? (browserSave == null ? null : PrototypeWorld.restore(browserSave!))
          : await store.read();
      if (mounted) {
        setState(() {
          if (restored != null) world = restored;
          message = restored == null
              ? 'No P2 save'
              : 'Restored paused; press Start to recalibrate input';
        });
      }
    } catch (e) {
      if (mounted) setState(() => message = 'Resume rejected: $e');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  double _p95(List<double> data) {
    if (data.isEmpty) return 0;
    final sorted = [...data]..sort();
    return sorted[((sorted.length - 1) * .95).round()];
  }

  Future<void> _report() async {
    final text =
        'Glowworm P2\n'
        'Input: ${capture.author ? "AUTHOR / NOT DEVICE EVIDENCE" : "NATIVE"}; detector: water-envelope-v2\n'
        'Build: ${kProfileMode
            ? "profile"
            : kReleaseMode
            ? "release"
            : "debug"}\n'
        'Room: ${world.room.name}; phase: ${world.ferry.name}; ticks: ${world.ticks}; pulses: ${world.pulseCount}; deaths: ${world.deaths}\n'
        'Ambience requested: ${capture.audible}; asset: ${capture.ambienceAsset}; capture: ${capture.status}\n'
        'Frames: $frameCount; frames over 16.67ms build/raster budget: $overBudget\n'
        'Last ${buildMs.length} frames: build p95=${_p95(buildMs).toStringAsFixed(2)}ms; raster p95=${_p95(rasterMs).toStringAsFixed(2)}ms\n'
        'Device/model/OS, audible ambience, false pulses, permission/background recovery: MANUAL EVIDENCE REQUIRED\n';
    await Clipboard.setData(ClipboardData(text: text));
    if (mounted) {
      setState(
        () => message = 'Diagnostic report copied; debug/web timings do not qualify as phone performance evidence',
      );
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _pause();
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state == ViewFocusState.unfocused) _pause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    WidgetsBinding.instance.removeTimingsCallback(_timings);
    ticker.dispose();
    unawaited(capture.close());
    super.dispose();
  }

  Widget hold(String label, VoidCallback down, VoidCallback up) => Listener(
    onPointerDown: (_) {
      if (!world.paused) {
        down();
        setState(() {});
      }
    },
    onPointerUp: (_) {
      up();
      setState(() {});
    },
    onPointerCancel: (_) {
      up();
      setState(() {});
    },
    child: Container(
      width: 62,
      height: 42,
      alignment: Alignment.center,
      margin: const EdgeInsets.symmetric(horizontal: 3),
      decoration: BoxDecoration(
        color: Colors.teal.shade900,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(label),
    ),
  );
  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    child: Scaffold(
      backgroundColor: const Color(0xff101b24),
      body: SafeArea(
        child: Column(
          children: [
            SizedBox(
              height: 42,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  for (final r in PrototypeRoom.values)
                    TextButton(
                      onPressed: busy ? null : () => _room(r),
                      child: Text(
                        '${r.index + 1} ${r.name}${r == world.room ? " *" : ""}',
                      ),
                    ),
                  TextButton(
                    onPressed: busy ? null : (world.paused ? _start : _pause),
                    child: Text(world.paused ? 'Start' : 'Pause'),
                  ),
                  TextButton(
                    onPressed: busy
                        ? null
                        : () {
                            _pause();
                            _save();
                          },
                    child: const Text('Save'),
                  ),
                  TextButton(
                    onPressed: busy ? null : _restore,
                    child: const Text('Restore'),
                  ),
                  TextButton(
                    onPressed: _report,
                    child: const Text('Copy report'),
                  ),
                  if (!capture.author) ...[
                    TextButton(
                      onPressed: busy
                          ? null
                          : () => _permission(SensorFamily.accelerometer),
                      child: const Text('Tilt permission'),
                    ),
                    TextButton(
                      onPressed: busy
                          ? null
                          : () => _permission(SensorFamily.microphone),
                      child: const Text('Mic permission'),
                    ),
                  ],
                  TextButton(
                    onPressed: () {
                      _pause();
                      setState(() => capture.audible = !capture.audible);
                    },
                    child: Text(
                      '${world.room == PrototypeRoom.slopes ? "Music" : "Water"} ${capture.audible ? "ON" : "OFF"}',
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  '${capture.author ? "AUTHOR INPUT · " : "NATIVE · "}${world.paused ? "PAUSED" : "RUNNING"} | lamp ${world.lamp.toStringAsFixed(1)}s / swarm ${world.swarm.toStringAsFixed(1)}s | ${world.scenic ? world.ferry.name : "deaths ${world.deaths}"}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12),
                ),
              ),
            ),
            Expanded(
              child: RepaintBoundary(
                key: const ValueKey('prototype-scene'),
                child: CustomPaint(
                  painter: PrototypePainter(world),
                  child: const SizedBox.expand(),
                ),
              ),
            ),
            SizedBox(
              height: 40,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    message,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11),
                  ),
                ),
              ),
            ),
            SizedBox(
              height: 50,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  hold('←', () => horizontal = -1, () => horizontal = 0),
                  hold('→', () => horizontal = 1, () => horizontal = 0),
                  hold(
                    'Jump',
                    () {
                      jump = true;
                      pressed = true;
                    },
                    () {
                      jump = false;
                      released = true;
                    },
                  ),
                  if (capture.author) ...[
                    const Center(child: Text('Test tilt')),
                    SizedBox(
                      width: 160,
                      child: Slider(
                        value: authorTilt,
                        min: -1,
                        max: 1,
                        onChanged: (v) => setState(() => authorTilt = v),
                      ),
                    ),
                    TextButton(
                      onPressed: () => setState(world.sound),
                      child: const Text('Test sound'),
                    ),
                  ],
                  if (world.scenic)
                    TextButton(
                      onPressed: () {
                        _pause();
                        setState(world.skipToDock);
                        _save();
                      },
                      child: const Text('Skip to dock'),
                    ),
                  if (world.complete && !world.scenic)
                    TextButton(
                      onPressed: () =>
                          _room(PrototypeRoom.values[world.room.index + 1]),
                      child: const Text('Next section'),
                    ),
                  if (world.complete && world.scenic)
                    const Center(child: Text('  Prototype route complete')),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
