import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

const sensorCaptureKey = ValueKey('sensor-gameplay-capture');

Widget sensorCaptureBuilder(BuildContext context, Widget? child) =>
    RepaintBoundary(key: sensorCaptureKey, child: child!);

Future<void> loadSensorCaptureFonts() async {
  if (Platform.environment['SWAYBOUND_SENSOR_CAPTURE'] == null) return;
  final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK']!;
  for (final font in {
    'Roboto': 'Roboto-Regular.ttf',
    'MaterialIcons': 'MaterialIcons-Regular.otf',
  }.entries) {
    await (FontLoader(font.key)..addFont(
          File('$sdk/bin/cache/artifacts/material_fonts/${font.value}')
              .readAsBytes()
              .then(ByteData.sublistView),
        ))
        .load();
  }
  final georgia = File('/System/Library/Fonts/Supplemental/Georgia.ttf');
  if (await georgia.exists()) {
    await (FontLoader(
      'Georgia',
    )..addFont(georgia.readAsBytes().then(ByteData.sublistView))).load();
  }
}

/// Opt-in evidence of the real widget and Flame tree; no alternate mock UI.
Future<void> captureSensorGame(WidgetTester tester, String name) async {
  final directory = Platform.environment['SWAYBOUND_SENSOR_CAPTURE'];
  if (directory == null) return;
  final boundary = tester.renderObject<RenderRepaintBoundary>(
    find.byKey(sensorCaptureKey),
  );
  await tester.runAsync(() async {
    final image = await boundary.toImage();
    final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
    final file = File('$directory/$name.png');
    await file.parent.create(recursive: true);
    await file.writeAsBytes(bytes.buffer.asUint8List());
    image.dispose();
  });
}
