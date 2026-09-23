import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/sensors/sensor_lab_page.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

void main() {
  for (final size in [const Size(844, 390), const Size(600, 320)]) {
    testWidgets(
      'stationary studio is readable at $size and absent hardware never says available',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final messenger =
            TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
        const methods = MethodChannel('swaybound/sensors/methods');
        const events = MethodChannel('swaybound/sensors/events');
        messenger.setMockMethodCallHandler(
          methods,
          (call) async => call.method == 'probe'
              ? {
                  for (final family in SensorFamily.values)
                    family.name: {
                      'support': 'unavailable',
                      'permission': 'notRequired',
                      'reason': '',
                    },
                }
              : null,
        );
        messenger.setMockMethodCallHandler(events, (call) async => null);
        addTearDown(() {
          messenger.setMockMethodCallHandler(methods, null);
          messenger.setMockMethodCallHandler(events, null);
        });
        await tester.pumpWidget(const MaterialApp(home: SensorLabPage()));
        await tester.pump();
        await tester.pump();
        expect(find.text('Left/right tilt · unsupported'), findsOneWidget);
        expect(
          find.text('No usable input is available from this source.'),
          findsOneWidget,
        );
        expect(
          find.text('Input is available to the world-input adapter.'),
          findsNothing,
        );
        final value = find.byKey(const ValueKey('sensor-signal-value'));
        if (size.width < 650) await tester.ensureVisible(value);
        expect(value.hitTestable(), findsOneWidget);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        await tester.pump();
      },
    );
  }
}
