import 'package:flutter/widgets.dart';

import 'preferences_controller.dart';

/// App-owned controller, passed through the widget tree rather than global state.
class PreferencesScope extends InheritedWidget {
  const PreferencesScope({
    super.key,
    required this.controller,
    required super.child,
  });
  final PreferencesController controller;
  static PreferencesController? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<PreferencesScope>()
      ?.controller;
  @override
  bool updateShouldNotify(PreferencesScope oldWidget) =>
      controller != oldWidget.controller;
}
