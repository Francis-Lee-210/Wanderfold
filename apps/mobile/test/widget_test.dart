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
}
