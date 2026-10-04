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
  appBarTheme: const AppBarTheme(
    backgroundColor: PaperPalette.paper,
    foregroundColor: PaperPalette.ink,
    centerTitle: false,
    elevation: 0,
    surfaceTintColor: Colors.transparent,
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      backgroundColor: PaperPalette.ink,
      foregroundColor: PaperPalette.paper,
      minimumSize: const Size(0, 44),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: OutlinedButton.styleFrom(
      foregroundColor: PaperPalette.ink,
      minimumSize: const Size(0, 44),
      side: const BorderSide(color: PaperPalette.ink),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
  ),
  textButtonTheme: TextButtonThemeData(
    style: TextButton.styleFrom(
      foregroundColor: PaperPalette.ink,
      minimumSize: const Size(0, 44),
    ),
  ),
  cardTheme: CardThemeData(
    color: PaperPalette.paper,
    elevation: 0,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
      side: const BorderSide(color: PaperPalette.moss),
    ),
  ),
  dialogTheme: const DialogThemeData(
    backgroundColor: PaperPalette.paper,
    surfaceTintColor: Colors.transparent,
  ),
  listTileTheme: const ListTileThemeData(
    iconColor: PaperPalette.ink,
    textColor: PaperPalette.ink,
    minVerticalPadding: 12,
  ),
  useMaterial3: true,
);
