import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

import 'gameplay/alpine/alpine_run.dart';
import 'gameplay/alpine/alpine_art.dart';
import 'gameplay/alpine/alpine_landscape_cache.dart';
import 'gameplay/alpine/alpine_scene.dart';
import 'gameplay/glowworm/gouache_assets.dart';
import 'levels/alpine_stage.dart';

/// Opt-in renderer benchmark. Synthetic camera/scene states, no sensors or saves.
/// Use profile mode on a phone; it is not a whole-game performance acceptance.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  if (kReleaseMode) return;
  runApp(const MaterialApp(home: _Benchmark()));
}

class _Benchmark extends StatefulWidget {
  const _Benchmark();
  @override
  State<_Benchmark> createState() => _BenchmarkState();
}

class _BenchmarkState extends State<_Benchmark>
    with SingleTickerProviderStateMixin {
  late final Ticker ticker;
  final repaint = ValueNotifier(0), buildMs = <double>[], rasterMs = <double>[];
  final reports = <Map<String, Object?>>[];
  GouacheAssets? assets;
  AlpineLandscapeCache? landscape;
  AlpineRun? run;
  double seconds = 0;
  int index = 0;
  Duration? origin;
  bool ready = false, done = false;
  @override
  void initState() {
    super.initState();
    SchedulerBinding.instance.addTimingsCallback(_timings);
    ticker = createTicker(_tick);
    _load();
  }

  Future<void> _load() async {
    debugPrint('ALPINE_BENCHMARK loading stage');
    final stage = await AlpineStage.load(rootBundle.loadString);
    if (!mounted) return;
    run = AlpineRun(stage);
    await _section();
    if (mounted) ticker.start();
  }

  Future<void> _section() async {
    run!.inspectSection(index);
    debugPrint('ALPINE_BENCHMARK loading ${run!.section.zone}');
    final next = await GouacheAssets.load(
      root: 'assets/art/alpine',
      assetIds: AlpineArt.assetsFor(run!.section.zone),
    );
    debugPrint('ALPINE_BENCHMARK baking ${run!.section.zone}');
    final baked = await AlpineLandscapeCache.build(
      next,
      run!.section.document,
      run!.section.zone,
    );
    debugPrint('ALPINE_BENCHMARK ready ${run!.section.zone}');
    if (!mounted) {
      baked?.dispose();
      next.dispose();
      return;
    }
    landscape?.dispose();
    assets?.dispose();
    landscape = baked;
    assets = next;
    seconds = 0;
    origin = null;
    buildMs.clear();
    rasterMs.clear();
    ready = true;
    setState(() {});
  }

  void _timings(List<FrameTiming> frames) {
    if (!ready || seconds < .8 || seconds > 3.8) return;
    for (final f in frames) {
      buildMs.add(f.buildDuration.inMicroseconds / 1000);
      rasterMs.add(f.rasterDuration.inMicroseconds / 1000);
    }
  }

  double p95(List<double> values) {
    if (values.isEmpty) return 0;
    final sorted = [...values]..sort();
    return sorted[((sorted.length - 1) * .95).round()];
  }

  void _tick(Duration t) {
    if (!ready) return;
    origin ??= t;
    seconds = (t - origin!).inMicroseconds / 1e6;
    if (seconds >= 4.2) {
      ready = false;
      final report = <String, Object?>{
        'label': const String.fromEnvironment(
          'ALPINE_BENCHMARK_LABEL',
          defaultValue: 'baseline',
        ),
        'profile': kProfileMode,
        'scene': run!.section.zone,
        'cameraMotion': const bool.fromEnvironment('ALPINE_BENCHMARK_SCROLL')
            ? 'upward 180 world units/s'
            : 'stationary',
        'landscapeDensity': landscape?.density,
        'landscapeBudgetMiB': (landscape?.budgetBytes ?? 0) / 1048576,
        'frames': buildMs.length,
        'buildP95Ms': p95(buildMs),
        'rasterP95Ms': p95(rasterMs),
        'rasterOver16ms': rasterMs.where((v) => v > 16.67).length,
        'landscapeRgbaMiB': (landscape?.rgbaBytes ?? 0) / 1048576,
        'decodedRgbaMiB':
            assets!.images.values.fold<int>(
              0,
              (sum, i) => sum + i.width * i.height * 4,
            ) /
            1048576,
      };
      debugPrint('ALPINE_BENCHMARK ${jsonEncode(report)}');
      reports.add(report);
      // Wireless VM attachment can miss startup stdout. Keep the small
      // renderer-only report in this opt-in app's own temporary container.
      File('${Directory.systemTemp.path}/alpine-renderer-benchmark.json')
          .writeAsStringSync(jsonEncode(reports), flush: true);
      if (index++ < 5) {
        _section();
      } else {
        done = true;
        ticker.stop();
        setState(() {});
      }
      return;
    }
    final r = run!;
    r.ticks = (seconds * 120).round();
    if (index == 2 || index == 5) {
      r.sceneStarted = true;
      r.sceneSeconds = index == 2 ? 18 + seconds : 6 + seconds;
    } else {
      r.world.placeAtSafeSupport(
        x: (index == 4 ? 336 : 272) + math.sin(seconds * 2) * 4,
        feet: index == 4 ? 1408 : 1216,
      );
    }
    repaint.value++;
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: !ready || run == null
        ? Center(
            child: Text(
              done
                  ? 'Renderer benchmark complete'
                  : 'Loading renderer benchmark',
            ),
          )
        : CustomPaint(
            size: Size.infinite,
            painter: AlpineScene(
              landscape: landscape,
              assets: assets!,
              world: run!.world,
              run: run,
              cameraTopForInspection:
                  const bool.fromEnvironment('ALPINE_BENCHMARK_SCROLL')
                  ? () => 1500 - seconds * 180
                  : null,
              devicePixelRatio: MediaQuery.devicePixelRatioOf(context),
              repaint: repaint,
            ),
          ),
  );
  @override
  void dispose() {
    SchedulerBinding.instance.removeTimingsCallback(_timings);
    ticker.dispose();
    repaint.dispose();
    landscape?.dispose();
    assets?.dispose();
    super.dispose();
  }
}
