import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

bool get captureWanderfold => Platform.environment['WANDERFOLD_CAPTURE'] == '1';

Future<void> loadCaptureFonts(WidgetTester tester) => tester.runAsync(() async {
  final sdk = Platform.environment['SWAYBOUND_FLUTTER_SDK'];
  if (sdk == null) {
    throw StateError('Set SWAYBOUND_FLUTTER_SDK for visual capture.');
  }
  for (final font in {
    'Roboto': '$sdk/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf',
    'Georgia': '/System/Library/Fonts/Supplemental/Georgia.ttf',
    'MaterialIcons':
        '$sdk/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  }.entries) {
    final file = File(font.value);
    if (!await file.exists()) continue;
    final loader = FontLoader(font.key)
      ..addFont(file.readAsBytes().then((b) => ByteData.sublistView(b)));
    await loader.load();
  }
});

Future<void> captureWidget(
  WidgetTester tester,
  GlobalKey boundary,
  String name,
) => tester.runAsync(() async {
  final image =
      await (boundary.currentContext!.findRenderObject()
              as RenderRepaintBoundary)
          .toImage();
  final data = await image.toByteData(format: ui.ImageByteFormat.png);
  final directory = Directory('../../art/wanderfold-mobile-ui/verification');
  await directory.create(recursive: true);
  await File('${directory.path}/$name.png')
      .writeAsBytes(data!.buffer.asUint8List());
  image.dispose();
});
