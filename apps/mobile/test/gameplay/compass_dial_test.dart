import 'dart:ui' show SemanticsAction;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/compass_dial.dart';
import 'package:journalocracy_mobile/gameplay/compass_direction.dart';

void main() {
  testWidgets(
    'touch follows N/E/S/W clockwise and crosses north continuously',
    (tester) async {
      var heading = 500;
      await tester.pumpWidget(
        MaterialApp(
          home: Center(
            child: SizedBox.square(
              dimension: 180,
              child: StatefulBuilder(
                builder: (context, setState) => CompassDial(
                  value: heading,
                  target: 0,
                  tolerance: 140,
                  onChanged: (value) => setState(() => heading = value),
                ),
              ),
            ),
          ),
        ),
      );
      final dial = find.byType(CompassDial);
      final centre = tester.getCenter(dial);
      for (final (offset, expected) in [
        (const Offset(0, -65), 0),
        (const Offset(65, 0), 250),
        (const Offset(0, 65), 500),
        (const Offset(-65, 0), 750),
      ]) {
        await tester.tapAt(centre + offset);
        await tester.pump();
        expect(heading, expected);
      }
      final drag = await tester.startGesture(centre + const Offset(-15, -65));
      await drag.moveTo(centre + const Offset(15, -65));
      await drag.up();
      await tester.pump();
      expect(heading, inInclusiveRange(30, 40));
      await tester.tapAt(centre);
      await tester.pump();
      expect(
        heading,
        inInclusiveRange(30, 40),
        reason: 'The centre has no bearing.',
      );
    },
  );

  testWidgets('keyboard and accessible adjustment wrap across north', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    try {
      var heading = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Center(
            child: SizedBox.square(
              dimension: 180,
              child: StatefulBuilder(
                builder: (context, setState) => CompassDial(
                  value: heading,
                  target: 0,
                  tolerance: 140,
                  onChanged: (value) => setState(() => heading = value),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tapAt(
        tester.getCenter(find.byType(CompassDial)) - const Offset(0, 65),
      );
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
      await tester.pump();
      expect(heading, 975);
      final node = tester.getSemantics(
        find.bySemanticsLabel('Compass direction. Target north'),
      );
      expect(node.getSemanticsData().value, compassDirection(975));
      node.owner!.performAction(node.id, SemanticsAction.increase);
      await tester.pump();
      expect(heading, 0);
      expect(
        tester
            .getSemantics(
              find.bySemanticsLabel('Compass direction. Target north'),
            )
            .getSemanticsData()
            .value,
        'north',
      );
    } finally {
      handle.dispose();
    }
  });

  testWidgets('a missing native heading stays missing and cannot be touched', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    try {
      await tester.pumpWidget(
        const MaterialApp(
          home: Center(
            child: SizedBox.square(
              dimension: 180,
              child: CompassDial(value: null, target: 0, tolerance: 140),
            ),
          ),
        ),
      );
      await tester.tapAt(
        tester.getCenter(find.byType(CompassDial)) - const Offset(0, 65),
      );
      await tester.pump();
      expect(
        tester.widget<CompassDial>(find.byType(CompassDial)).value,
        isNull,
      );
      final semantics = tester
          .getSemantics(
            find.bySemanticsLabel('Compass direction. Target north'),
          )
          .getSemanticsData();
      expect(semantics.value, 'Waiting for a heading reading');
      expect(semantics.hasAction(SemanticsAction.increase), false);
    } finally {
      handle.dispose();
    }
  });
}
