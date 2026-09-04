import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/main.dart';

void main() {
  testWidgets('renders the Mobile foundation shell', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JournalocracyApp());

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(find.text('TEAM JOURNALOCRACY'), findsOneWidget);
    expect(find.text('Journalocracy Mobile'), findsOneWidget);
    expect(
      find.text('Flutter foundation is ready for future gameplay work.'),
      findsOneWidget,
    );
    expect(find.text('Flutter Demo Home Page'), findsNothing);
  });

  testWidgets('opens and exits the debug movement test room', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JournalocracyApp());

    await tester.tap(find.text('Open Movement Test Room'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('MOVEMENT TEST ROOM'), findsOneWidget);

    await tester.tap(find.byTooltip('Exit test room'));
    await tester.pumpAndSettle();
    expect(find.text('Journalocracy Mobile'), findsOneWidget);
  });
}
