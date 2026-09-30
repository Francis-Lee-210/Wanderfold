import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/alpine/alpine_landscape.dart';

// Offline assembly of newly painted local geology and contour-specific rims.
// All compositing is flattened before the bounded runtime row export.
const _root = '../../art/alpine-ascent';
const _draft = '$_root/painted-edges-v1';
const _output = '$_draft/baked';
const _bounds = ui.Rect.fromLTWH(0, 0, 1024, 2176);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('compose painted rims and varied geology for fixed mountain routes', () async {
    await Directory(_output).create(recursive: true);
    await Directory('$_draft/guides').create(recursive: true);
    final definitions = <String, Object>{};
    final audit = <String, Object>{};
    final layout = jsonDecode(
      await File('$_draft/edge-layout.json').readAsString(),
    ) as List;
    final sample = Platform.environment['ALPINE_EDGE_SAMPLE'] == '1';
    final interiorsOnly = Platform.environment['ALPINE_EDGE_INTERIORS'] == '1';
    for (final (zone, weather) in [
      ('foothills', 'rain'),
      ('snowline', 'snow'),
      ('upper', 'upper'),
      ('cliff', 'cliff'),
    ]) {
      if (sample && weather != 'rain') continue;
      final material = weather == 'rain' ? 'rain' : 'snow';
      final sourceIds = [
        'stage-$material-quiet-buttress-v1',
        for (var i = 0; i < 3; i++) 'stage-$material-buttress-$i-v2',
        if (weather == 'upper') 'stage-snow-slope-v2',
      ];
      final images = <String, ui.Image>{};
      for (final id in sourceIds) {
        images[id] = await _load('$_root/production/masters/$id.png');
      }
      for (var n = 0; n < 3; n++) {
        final file = '$_draft/originals/$material-face-$n.png';
        if (await File(file).exists())
          images['$material-face-$n'] = await _load(file);
      }
      final matte = await _load(
        '$_root/painted-edges-v1/contours/$weather-registered.png',
      );
      final surface = await _surface(images, material, weather);
      final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
      c.scale(3);
      c.saveLayer(_bounds, ui.Paint());
      // Fully opaque bed, subsequently covered by overlapping natural faces.
      // No translucent noise/grey overlay is added over the original paint.
      c.drawImageRect(surface, _rect(surface), _bounds, ui.Paint());
      if (weather == 'upper') _snowTrail(c, images['stage-snow-slope-v2']!);
      c.drawImageRect(
        matte,
        _rect(matte),
        _bounds,
        ui.Paint()..blendMode = ui.BlendMode.dstIn,
      );
      c.restore();
      final picture = recorder.endRecording();
      final interior = await picture.toImage(3072, 6528);
      picture.dispose();
      surface.dispose();
      await _save(interior, '$_draft/guides/$weather-interior.png');
      if (interiorsOnly) {
        interior.dispose();
        matte.dispose();
        for (final image in images.values) {
          image.dispose();
        }
        continue;
      }
      final applied = <Map<String, Object>>[];
      final whole = await _paintEdges(
        interior,
        interiorsOnly
            ? []
            : layout.where((e) => e['weather'] == weather).toList(),
        applied,
        sample,
      );
      interior.dispose();
      await _save(whole, '$_output/$weather-composite.png');
      final id = 'stage-painted-$weather-v1';
      final rows = <Map<String, Object>>[];
      for (var row = 0; row < 17; row++) {
        final top = math.max(0, row * 384 - 1);
        final bottom = math.min(6528, (row + 1) * 384 + 1);
        final crop = await _crop(
          whole,
          ui.Rect.fromLTRB(0, top.toDouble(), 3072, bottom.toDouble()),
          3072,
          bottom - top,
        );
        final asset = '$id-row-${row.toString().padLeft(2, '0')}';
        await _save(crop, '$_output/$asset.png');
        crop.dispose();
        rows.add({
          'asset': asset,
          'rect': [0, top / 3, 1024, (bottom - top) / 3],
        });
      }
      final preview = await _crop(whole, _rect(whole), 512, 1088);
      await _save(preview, '$_output/$id-preview.png');
      preview.dispose();
      whole.dispose();
      matte.dispose();
      for (final image in images.values) {
        image.dispose();
      }
      definitions[zone] = {
        'source': '$weather-painted-edge-composite',
        'bounds': [0, 0, 1024, 2176],
        'density': 3,
        'rowHeight': 128,
        'preview': '$id-preview',
        'rows': rows,
      };
      audit[zone] = {
        'materials': sourceIds,
        'shapeOnly':
            'art/alpine-ascent/painted-edges-v1/contours/$weather-registered.png',
        'paintedEdges': applied,
        'newInteriorVariants': images.keys
            .where((id) => id.contains('-face-'))
            .toList(),
        'registration': 'single affine placement for each complete patch; original natural alpha; minimum-error rock seam; no scanline warping or rim clipping',
        'sourcePixelsPerWorldUnit':
            '3.77-4.11 (local rock faces); see per-edge native density',
        'outputPixelsPerWorldUnit': 3,
        'superResolution': false,
      };
    }
    if (!interiorsOnly) {
      await _json('$_output/landscapes.json', definitions);
      await _json('$_output/composition-audit.json', audit);
    }
  }, timeout: const Timeout(Duration(minutes: 5)));
}

Future<ui.Image> _surface(
  Map<String, ui.Image> images,
  String material,
  String weather,
) async {
  final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
  c.scale(3);
  c.drawRect(_bounds, ui.Paint()..color = const ui.Color(0xff515b65));
  final phase = {'rain': 0, 'snow': 1, 'upper': 2, 'cliff': 3}[weather]!;
  // Underpaint covers narrow transparent spaces between the new broad faces.
  // Its original natural ledges only show locally, never as a flat grey bed.
  for (var row = -3; row < 13; row++) {
    for (var column = -2; column < 12; column++) {
      _draw(
        c,
        images['stage-$material-quiet-buttress-v1']!,
        ui.Rect.fromLTWH(
          column * 108 + (row % 2) * 32.0,
          row * 190 + math.sin(column * 1.9) * 48,
          192,
          576,
        ),
      );
    }
  }
  final picture = recorder.endRecording();
  final backing = await picture.toImage(3072, 6528);
  picture.dispose();
  final pixels = Uint8List.fromList(
    (await backing.toByteData())!.buffer.asUint8List(),
  );
  backing.dispose();
  // Each bank has a different fixed sequence. Broad new planes dominate;
  // smaller old faces occur as accents, with no 9/11 quiet-master weighting.
  final ids = [
    '$material-face-2',
    '$material-face-0',
    '$material-face-1',
    'stage-$material-quiet-buttress-v1',
  ].where(images.containsKey).toList();
  for (var row = -2; row < 8; row++) {
    for (var column = -2; column < 9; column++) {
      final index =
          (column * 3 + row * 2 + phase + (column > 3 ? 1 : 0)) % ids.length;
      final width = [184.0, 192.0, 176.0, 188.0][(column + row) % 4];
      final x =
          column * 128.0 + (row % 2) * 36 + math.sin(column * 1.7 + row) * 17;
      final y =
          row * 320.0 + math.sin(column * 2.4 + row * .9 + phase * .8) * 92;
      final target = ui.Rect.fromLTWH(
        x.roundToDouble(),
        y.roundToDouble(),
        width,
        width * 3,
      );
      if (!_bounds.overlaps(target)) continue;
      final patchRecorder = ui.PictureRecorder(),
          patchCanvas = ui.Canvas(patchRecorder)..scale(3);
      _draw(
        patchCanvas,
        images[ids[index]]!,
        ui.Rect.fromLTWH(0, 0, target.width, target.height),
      );
      final patchPicture = patchRecorder.endRecording();
      final patch = await patchPicture.toImage(
        (width * 3).round(),
        (width * 9).round(),
      );
      patchPicture.dispose();
      _quiltInterior(
        pixels,
        3072,
        6528,
        (await patch.toByteData())!.buffer.asUint8List(),
        patch.width,
        patch.height,
        target.left.toInt() * 3,
        target.top.toInt() * 3,
      );
      patch.dispose();
    }
  }
  final complete = Completer<ui.Image>();
  ui.decodeImageFromPixels(
    pixels,
    3072,
    6528,
    ui.PixelFormat.rgba8888,
    complete.complete,
  );
  return complete.future;
}

void _quiltInterior(
  Uint8List base,
  int bw,
  int bh,
  Uint8List patch,
  int pw,
  int ph,
  int ox,
  int oy,
) {
  // Join frame-touching rock through the overlap with an error-minimising
  // seam. This changes placement masks only, not source geology or colour.
  List<int> seam(bool vertical, bool far) {
    final length = (vertical ? ph : pw) ~/ 3;
    const states = 31, inset = 2;
    final parents = List.generate(length, (_) => Int8List(states));
    var previous = List<double>.filled(states, 0);
    for (var pos = 0; pos < length; pos++) {
      final next = List<double>.filled(states, double.infinity);
      for (var state = 0; state < states; state++) {
        final depth = (state + inset) * 3;
        final px = vertical ? (far ? pw - 1 - depth : depth) : pos * 3;
        final py = vertical ? pos * 3 : (far ? ph - 1 - depth : depth);
        final bx = ox + px, by = oy + py;
        var cost = 0.0;
        if (bx >= 0 && bx < bw && by >= 0 && by < bh) {
          final p = (py * pw + px) * 4, b = (by * bw + bx) * 4;
          final alpha = patch[p + 3] / 255;
          for (var channel = 0; channel < 3; channel++) {
            final difference = patch[p + channel] - base[b + channel] * alpha;
            cost += difference * difference;
          }
        }
        for (
          var candidate = math.max(0, state - 2);
          candidate <= math.min(states - 1, state + 2);
          candidate++
        ) {
          final value =
              previous[candidate] + cost + (candidate - state).abs() * 4;
          if (value < next[state]) {
            next[state] = value;
            parents[pos][state] = candidate;
          }
        }
      }
      previous = next;
    }
    var state = previous.indexOf(previous.reduce(math.min));
    final result = List<int>.filled(length, 0);
    for (var pos = length - 1; pos >= 0; pos--) {
      result[pos] = (state + inset) * 3;
      state = parents[pos][state];
    }
    return result;
  }

  final left = seam(true, false), right = seam(true, true);
  final top = seam(false, false), bottom = seam(false, true);
  for (var y = math.max(0, -oy); y < math.min(ph, bh - oy); y++) {
    for (var x = math.max(0, -ox); x < math.min(pw, bw - ox); x++) {
      final distance = math.min(
        math.min(x - left[y ~/ 3], pw - 1 - x - right[y ~/ 3]),
        math.min(y - top[x ~/ 3], ph - 1 - y - bottom[x ~/ 3]),
      );
      final t = ((distance + 1) / 3).clamp(0.0, 1.0);
      if (t == 0) continue;
      final s = (y * pw + x) * 4, d = ((y + oy) * bw + x + ox) * 4;
      final coverage = patch[s + 3] / 255 * t;
      for (var channel = 0; channel < 3; channel++) {
        base[d + channel] =
            (base[d + channel] * (1 - coverage) + patch[s + channel] * t)
                .round()
                .clamp(0, 255);
      }
    }
  }
}

List<double> _rockSeam(
  Uint8List base,
  int baseWidth,
  Uint8List patch,
  int patchWidth,
  List<num> rect,
  List<double> measured,
  int sourceHeight,
  double dx,
  bool left,
) {
  // Minimum-error quilting through the overlapping rock, not a wide alpha
  // feather. It keeps both paintings crisp and hides joins inside fissures.
  const minimum = 48, states = 81;
  final height = rect[3].toInt();
  var previous = List<double>.filled(states, 0);
  final parents = List.generate(height, (_) => List<int>.filled(states, 0));
  for (var y = 0; y < height; y++) {
    final edge = measured[(y / height * sourceHeight).floor()] + dx;
    final current = List<double>.filled(states, double.infinity);
    for (var state = 0; state < states; state++) {
      final localX = edge + (left ? -1 : 1) * (minimum + state);
      final px = ((localX + 96) * 3).round();
      final bx = ((localX + rect[0]) * 3).round();
      var cost = 1e8;
      if (px >= 0 && px < patchWidth && bx >= 0 && bx < baseWidth) {
        final p = (y * 3 * patchWidth + px) * 4;
        final b = ((y + rect[1].toInt()) * 3 * baseWidth + bx) * 4;
        if (patch[p + 3] == 255 && base[b + 3] == 255) {
          cost = 0;
          for (var n = 0; n < 3; n++) {
            final difference = patch[p + n] - base[b + n];
            cost += difference * difference;
          }
        }
      }
      for (
        var candidate = math.max(0, state - 2);
        candidate <= math.min(states - 1, state + 2);
        candidate++
      ) {
        final total =
            cost + previous[candidate] + (candidate - state).abs() * 4;
        if (total < current[state]) {
          current[state] = total;
          parents[y][state] = candidate;
        }
      }
    }
    previous = current;
  }
  var state = previous.indexOf(previous.reduce(math.min));
  final seam = List<double>.filled(height, 0);
  for (var y = height - 1; y >= 0; y--) {
    seam[y] = (minimum + state).toDouble();
    state = parents[y][state];
  }
  return seam;
}

List<double> _topRockSeam(
  Uint8List base,
  int baseWidth,
  Uint8List patch,
  int patchWidth,
  List<num> rect,
) {
  final width = patchWidth ~/ 3;
  if (rect[1] == 0) return List<double>.filled(width, -1);
  const minimum = 3, states = 27;
  var previous = List<double>.filled(states, 0);
  final parents = List.generate(width, (_) => List<int>.filled(states, 0));
  for (var x = 0; x < width; x++) {
    final bx = (rect[0].toInt() + x - 96) * 3;
    final current = List<double>.filled(states, double.infinity);
    for (var state = 0; state < states; state++) {
      final y = minimum + state;
      var cost = 0.0;
      if (bx >= 0 && bx < baseWidth) {
        final p = (y * 3 * patchWidth + x * 3) * 4;
        final b = ((rect[1].toInt() + y) * 3 * baseWidth + bx) * 4;
        for (var channel = 0; channel < 4; channel++) {
          final difference = patch[p + channel] - base[b + channel];
          cost += difference * difference;
        }
      }
      for (
        var candidate = math.max(0, state - 2);
        candidate <= math.min(states - 1, state + 2);
        candidate++
      ) {
        final total =
            previous[candidate] + cost + (candidate - state).abs() * 4;
        if (total < current[state]) {
          current[state] = total;
          parents[x][state] = candidate;
        }
      }
    }
    previous = current;
  }
  var state = previous.indexOf(previous.reduce(math.min));
  final seam = List<double>.filled(width, 0);
  for (var x = width - 1; x >= 0; x--) {
    seam[x] = (minimum + state).toDouble();
    state = parents[x][state];
  }
  return seam;
}

Future<ui.Image> _paintEdges(
  ui.Image base,
  List layout,
  List<Map<String, Object>> audit,
  bool sample,
) async {
  // RGB stays premultiplied throughout the offline assembly. This does not
  // introduce translucent runtime overlays over otherwise opaque rock.
  final output = Uint8List.fromList(
    (await base.toByteData())!.buffer.asUint8List(),
  );
  for (final item in layout) {
    final original = item['source'] ?? item['id'];
    final file = File('$_draft/originals/$original.png');
    if (!await file.exists()) {
      if (sample) continue;
      throw StateError('Missing painted rim ${item['id']}');
    }
    final source = await _load(file.path);
    final raw = (await source.toByteData())!.buffer.asUint8List();
    final rect = (item['rect'] as List).cast<num>();
    final left = item['side'] == 'left';
    final width = rect[2].toDouble(), height = rect[3].toDouble();
    final target = <int, double>{
      for (final p in item['edge'] as List)
        (p[0] as num).toInt(): (p[1] as num).toDouble(),
    };
    final measured = <double>[];
    for (var y = 0; y < source.height; y++) {
      var x = left ? source.width - 1 : 0;
      while (x >= 0 &&
          x < source.width &&
          raw[(y * source.width + x) * 4 + 3] < 160) {
        x += left ? -1 : 1;
      }
      measured.add(x.clamp(0, source.width - 1) / source.width * width);
    }
    final shifts = <double>[];
    for (var y = 0; y < source.height; y++) {
      final edge = target[(y / source.height * height).floor()];
      if (edge != null) shifts.add(edge - measured[y]);
    }
    shifts.sort();
    final dx =
        shifts[shifts.length ~/ 2] +
        ((item['lateralAdjustment'] as num?)?.toDouble() ?? 0);
    final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
    c.scale(3);
    // One translation/scale for the complete painted patch. No scanline warp,
    // no matte cutting through its newly painted outer rock faces.
    c.drawImageRect(
      source,
      _rect(source),
      ui.Rect.fromLTWH(dx + 96, 0, width, height),
      ui.Paint()
        ..filterQuality = ui.FilterQuality.low
        ..colorFilter = AlpineLandscape.opaqueRock,
    );
    final picture = recorder.endRecording();
    final registered = await picture.toImage(
      ((width + 192) * 3).round(),
      (height * 3).round(),
    );
    picture.dispose();
    final pixels = (await registered.toByteData())!.buffer.asUint8List();
    final seam = _rockSeam(
      output,
      base.width,
      pixels,
      registered.width,
      rect,
      measured,
      source.height,
      dx,
      left,
    );
    final topSeam = _topRockSeam(
      output,
      base.width,
      pixels,
      registered.width,
      rect,
    );
    for (var y = 0; y < registered.height; y++) {
      final sourceY = (y / registered.height * source.height).floor().clamp(
        0,
        source.height - 1,
      );
      final edge = measured[sourceY] + dx;
      final oldEdge = target[y ~/ 3];
      final worldY = rect[1].toInt() * 3 + y;
      for (var x = 0; x < registered.width; x++) {
        final localX = x / 3 - 96;
        final worldX = rect[0].toInt() * 3 + x - 288;
        if (worldX < 0 || worldX >= base.width) continue;
        final distance = left ? edge - localX : localX - edge;
        final oldDistance = oldEdge == null
            ? distance
            : (left ? oldEdge - localX : localX - oldEdge);
        if (math.max(distance, oldDistance) < -2 || distance > 128) continue;
        final s = (y * registered.width + x) * 4;
        final d = (worldY * base.width + worldX) * 4;
        // Where a snow shoulder closes the valley, keep its existing solid
        // alpha but continue the painted rock instead of a horizontal RGB cut.
        if (oldEdge == null && output[d + 3] != 255) continue;
        final opacity = pixels[s + 3];
        final blendX = ((seam[y ~/ 3] - distance) + .5).clamp(0.0, 1.0);
        final blendY = (y / 3 - topSeam[x ~/ 3] + .5).clamp(0.0, 1.0);
        final t = blendX * blendY;
        // Beyond the rim's solid side the generated alpha replaces the old
        // smooth cut. Inside the mountain, flatten paint into opaque rock.
        if (oldEdge != null && (distance < 10 || oldDistance < 10)) {
          for (var channel = 0; channel < 4; channel++) {
            output[d + channel] =
                (output[d + channel] * (1 - t) + pixels[s + channel] * t)
                    .round();
          }
        } else if (opacity > 0) {
          final coverage = opacity / 255 * t;
          for (var channel = 0; channel < 3; channel++) {
            output[d + channel] =
                (output[d + channel] * (1 - coverage) + pixels[s + channel] * t)
                    .round()
                    .clamp(0, 255);
          }
        }
      }
    }
    audit.add({
      'id': item['id'],
      'source': original,
      'rect': rect,
      'nativeSize': [source.width, source.height],
      'nativePixelsPerWorldUnit': [
        source.width / width,
        source.height / height,
      ],
      'lateralTranslation': dx,
      'macroContourDeviationRange': [shifts.first - dx, shifts.last - dx],
      'registration':
          'single affine placement; original painted alpha retained',
    });
    registered.dispose();
    source.dispose();
  }
  // A mountain fragment must connect to one of the two solid outer banks.
  // Remove detached paint flecks without clipping the natural connected rim.
  _removeDetachedPaint(output, base.width, base.height);
  final complete = Completer<ui.Image>();
  ui.decodeImageFromPixels(
    output,
    base.width,
    base.height,
    ui.PixelFormat.rgba8888,
    complete.complete,
  );
  return complete.future;
}

void _removeDetachedPaint(Uint8List pixels, int width, int height) {
  final seen = Uint8List(width * height);
  final queue = Int32List(width * height);
  var head = 0, tail = 0;
  void visit(int index) {
    if (seen[index] != 0 || pixels[index * 4 + 3] == 0) return;
    seen[index] = 1;
    queue[tail++] = index;
  }

  for (var y = 0; y < height; y++) {
    visit(y * width);
    visit((y + 1) * width - 1);
  }
  while (head < tail) {
    final index = queue[head++], x = index % width, y = index ~/ width;
    for (var dy = -1; dy <= 1; dy++) {
      final ny = y + dy;
      if (ny < 0 || ny >= height) continue;
      for (var dx = -1; dx <= 1; dx++) {
        final nx = x + dx;
        if (nx >= 0 && nx < width) visit(ny * width + nx);
      }
    }
  }
  for (var index = 0; index < seen.length; index++) {
    if (seen[index] == 0) pixels.fillRange(index * 4, index * 4 + 4, 0);
  }
}

void _snowTrail(ui.Canvas c, ui.Image image) {
  // The original painted snow shoulder covers the real 192,576 -> 576,832
  // collision surface. Curved drifts taper into the neighbouring snowy caps;
  // no rectangular slope plate/footer is placed over the mountain.
  c.save();
  final clip = ui.Path()
    ..moveTo(128, 600)
    ..cubicTo(152, 576, 168, 574, 192, 576)
    ..lineTo(576, 832)
    ..cubicTo(582, 840, 584, 852, 570, 868)
    ..cubicTo(546, 893, 532, 857, 510, 856)
    ..cubicTo(479, 853, 474, 830, 448, 836)
    ..cubicTo(420, 842, 412, 804, 390, 810)
    ..cubicTo(370, 813, 366, 781, 344, 786)
    ..cubicTo(310, 793, 301, 753, 275, 755)
    ..cubicTo(246, 756, 245, 719, 222, 713)
    ..cubicTo(185, 704, 190, 676, 160, 665)
    ..cubicTo(139, 656, 135, 616, 128, 600)
    ..close();
  c.clipPath(clip);
  // One affine placement aligns the source's diagonal snow with the incline.
  // Both side limits lie outside this tapered clip, so its rectangular frame
  // cannot form a vertical cut or a long diagonal footer across the geology.
  _draw(c, image, const ui.Rect.fromLTWH(128, 533.333, 448, 398.222));
  c.restore();
}

void _draw(ui.Canvas c, ui.Image image, ui.Rect target) => c.drawImageRect(
  image,
  _rect(image),
  target,
  ui.Paint()
    ..filterQuality = ui.FilterQuality.high
    ..colorFilter = AlpineLandscape.opaqueRock,
);
ui.Rect _rect(ui.Image i) =>
    ui.Rect.fromLTWH(0, 0, i.width.toDouble(), i.height.toDouble());
Future<ui.Image> _load(String path) async {
  final codec = await ui.instantiateImageCodec(await File(path).readAsBytes());
  try {
    return (await codec.getNextFrame()).image;
  } finally {
    codec.dispose();
  }
}

Future<ui.Image> _crop(ui.Image image, ui.Rect rect, int w, int h) async {
  final recorder = ui.PictureRecorder(), c = ui.Canvas(recorder);
  c.drawImageRect(
    image,
    rect,
    ui.Rect.fromLTWH(0, 0, w.toDouble(), h.toDouble()),
    ui.Paint()..filterQuality = ui.FilterQuality.low,
  );
  final picture = recorder.endRecording();
  try {
    return await picture.toImage(w, h);
  } finally {
    picture.dispose();
  }
}

Future<void> _save(ui.Image image, String path) async => File(path)
    .writeAsBytes(
      (await image.toByteData(format: ui.ImageByteFormat.png))!.buffer
          .asUint8List(),
    );
Future<void> _json(String path, Object value) async => File(path)
    .writeAsString('${const JsonEncoder.withIndent('  ').convert(value)}\n');
