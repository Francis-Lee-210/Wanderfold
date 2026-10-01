import 'package:flutter/material.dart';

import 'paper_palette.dart';

/// The official app's paper UI, also used by isolated production inspections.
ThemeData paperTheme() => ThemeData(
  colorScheme: ColorScheme.fromSeed(
    seedColor: PaperPalette.moss,
    primary: PaperPalette.ink,
    surface: PaperPalette.paper,
    secondary: PaperPalette.light,
  ),
  scaffoldBackgroundColor: PaperPalette.mist,
  useMaterial3: true,
);
