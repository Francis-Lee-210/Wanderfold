import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

final movementStick = find.byKey(const ValueKey('movement-stick'));
final actionCircle = find.byKey(const ValueKey('action-circle'));
Finder controlSemantics(String label) => find.byWidgetPredicate(
  (widget) => widget is Semantics && widget.properties.label == label,
);

/// Exercise floating controls through actual down/drag/up events. A down at the
/// centre is neutral, unlike the former immediately-held arrow buttons.
Future<TestGesture> startJoystick(
  WidgetTester tester, {
  double dx = 24,
  double dy = 0,
  int pointer = 1,
}) async {
  final gesture = await tester.startGesture(
    tester.getCenter(movementStick),
    pointer: pointer,
  );
  await gesture.moveBy(Offset(dx, dy));
  return gesture;
}
