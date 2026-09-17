import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/mechanism_station_entry.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';

import '../support/v2_room.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late int nativeCalls;
  late int touchCalls;

  setUp(() {
    nativeCalls = 0;
    touchCalls = 0;
  });

  Future<void> onPlatform(
    TargetPlatform platform,
    Future<void> Function() body,
  ) async {
    debugDefaultTargetPlatformOverride = platform;
    try {
      await body();
    } finally {
      // Restore before testWidgets checks its end-of-body invariants.
      debugDefaultTargetPlatformOverride = null;
    }
  }

  Future<void> open(
    WidgetTester tester,
    ComponentKind kind,
    ChannelSource source,
  ) async {
    final room = V2Room()..add(kind, 'mechanism', 4, 10);
    final level = LevelSimulation.fromV2(room.level);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: MechanismStationEntry(
              view: level.mechanisms!.view('mechanism'),
              source: source,
              onNative: () => nativeCalls++,
              onTouch: () => touchCalls++,
            ),
          ),
        ),
      ),
    );
    expect(nativeCalls, 0);
    expect(touchCalls, 0);
  }

  for (final (kind, source, label) in [
    (
      ComponentKind.echoBellows,
      ChannelSource.audioLevel,
      'Open microphone controls',
    ),
    (ComponentKind.colourLens, ChannelSource.cameraHue, 'Open camera controls'),
    (
      ComponentKind.proximityWard,
      ChannelSource.proximityRelease,
      'Open proximity controls',
    ),
    (ComponentKind.pressureLift, ChannelSource.pressure, 'Sample air pressure'),
    (
      ComponentKind.ambientBloom,
      ChannelSource.ambientLux,
      'Open sensor controls',
    ),
  ]) {
    testWidgets(
      '$source gives native and touch distinct explicit actions',
      (tester) => onPlatform(TargetPlatform.android, () async {
        await open(tester, kind, source);
        final native = find.byKey(
          const ValueKey('open-native-mechanism-control'),
        );
        expect(find.text(label).hitTestable(), findsOneWidget);
        await tester.tap(native);
        expect(nativeCalls, 1);
        expect(touchCalls, 0);
        await tester.tap(find.byKey(const ValueKey('open-mechanism-control')));
        expect(nativeCalls, 1);
        expect(touchCalls, 1);
        expect(tester.takeException(), isNull);
      }),
      skip: kIsWeb,
    );
  }

  testWidgets(
    'iPhone light sensing offers touch without a false native start',
    (tester) => onPlatform(TargetPlatform.iOS, () async {
      await open(tester, ComponentKind.ambientBloom, ChannelSource.ambientLux);
      expect(
        find.text('Light sensing unavailable on this iPhone'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('open-native-mechanism-control')),
        findsNothing,
      );
      await tester.tap(find.text('Touch controls'));
      expect(nativeCalls, 0);
      expect(touchCalls, 1);
      expect(tester.takeException(), isNull);
    }),
    skip: kIsWeb,
  );

  testWidgets(
    'region keeps manual seed primary and device use optional',
    (tester) => onPlatform(TargetPlatform.android, () async {
      await open(tester, ComponentKind.regionStar, ChannelSource.regionSeed);
      expect(
        find.text(
          kIsWeb
              ? 'Choose a manual seed in this browser.'
              : 'Device region is optional.',
        ),
        findsOneWidget,
      );
      final manual = find.widgetWithText(FilledButton, 'Manual seed');
      expect(manual.hitTestable(), findsOneWidget);
      await tester.tap(manual);
      expect(touchCalls, 1);
      expect(nativeCalls, 0);
      if (!kIsWeb) {
        await tester.tap(find.text('Use device region'));
        expect(nativeCalls, 1);
        expect(touchCalls, 1);
      } else {
        expect(find.text('Use device region'), findsNothing);
      }
      expect(tester.takeException(), isNull);
    }),
  );

  testWidgets(
    'browser entry offers only its touch alternative',
    (tester) => onPlatform(TargetPlatform.android, () async {
      await open(tester, ComponentKind.echoBellows, ChannelSource.audioLevel);
      expect(
        find.byKey(const ValueKey('open-native-mechanism-control')),
        findsNothing,
      );
      await tester.tap(find.text('Touch controls'));
      expect(touchCalls, 1);
      expect(nativeCalls, 0);
      expect(tester.takeException(), isNull);
    }),
    skip: !kIsWeb,
  );
}
