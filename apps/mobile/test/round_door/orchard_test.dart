import '../support/game_audio.dart' show CaptureCueProbe;

import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/glowworm/cavern_capture.dart';
import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/round_door/round_door_encounters.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/round_door_course.dart';
import 'package:swaybound_sensors/swaybound_sensors.dart';

import '../sensors/sensor_session_test.dart' show FakeDevice;
import 'route_test.dart' show loadStage;

void tilt(LevelSimulation w, int value, {int count = 1, int? tick}) {
  for (var i = 0; i < count; i++) {
    w.step(
      PlayerInputFrame.idle,
      worldInput: WorldInputFrame({
        ChannelSource.tiltY: WorldSample(
          value: value,
          tick: tick ?? w.ticks + 1,
          origin: WorldInputOrigin.synthetic,
        ),
      }),
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('bank control opts into the shared elevator; legacy platform requires boarding', () async {
    final map = (await loadStage()).sections.first.document;
    final remote = LevelSimulation.fromV2(
          map,
          remotelyControlledTransports: {'mill-float'},
        ),
        legacy = LevelSimulation.fromV2(map);
    for (final w in [remote, legacy]) {
      w.placeAtSafeSupport(x: 344, feet: 480);
      tilt(w, 0, count: 30);
      tilt(w, 650, count: 100);
    }
    expect(remote.mechanisms!.view('mill-float').bounds.top, lessThan(500));
    expect(legacy.mechanisms!.view('mill-float').bounds.top, 512);
    final top = remote.mechanisms!.view('mill-float').bounds.top;
    remote.setPaused(true);
    tilt(remote, 650, count: 120);
    expect(remote.mechanisms!.view('mill-float').bounds.top, top);
    remote.setPaused(false);
    tilt(remote, 650, tick: 1, count: 120);
    expect(remote.mechanisms!.view('mill-float').bounds.top, top);
    // A late held value cannot bypass the post-pause neutral interval.
    tilt(remote, 650, count: 100);
    expect(remote.mechanisms!.view('mill-float').bounds.top, top);
    tilt(remote, 0, count: 30);
    tilt(remote, 650, count: 200);
    expect(
      remote.mechanisms!.view('mill-float').bounds.top,
      closeTo(480, .001),
    );
  });
  test(
    'float carries its rider and its moved deck survives the shared checkpoint',
    () async {
      final map = (await loadStage()).sections.first.document;
      final w = LevelSimulation.fromV2(
        map,
        remotelyControlledTransports: {'mill-float'},
      );
      w.placeAtSafeSupport(x: 470, feet: 512);
      tilt(w, 0, count: 30);
      tilt(w, 650, count: 200);
      expect(w.player.y + 14, closeTo(480, .01));
      w.placeAtSafeSupport(x: 912, feet: 480);
      w.step(PlayerInputFrame.idle);
      final saved = w.exportCheckpoint()!;
      final restored = LevelSimulation.fromV2(
        map,
        remotelyControlledTransports: {'mill-float'},
      )..restoreSavedCheckpoint(saved);
      expect(
        restored.mechanisms!.view('mill-float').bounds.top,
        closeTo(480, .01),
      );
      expect(restored.player.y + 14, 480);
    },
  );
  test('orchard damage uses its moving visible bodies and resets with a safe arrival interval', () async {
    final section = (await loadStage()).sections.first;
    final encounters = RoundDoorEncounters(section.course);
    expect(encounters.hazards, isEmpty);
    for (var i = 0; i < 240; i++) {
      encounters.step();
    }
    final d = encounters.deliveries.first;
    final w = LevelSimulation.fromV2(section.document);
    w.placeAtSafeSupport(x: (d.bounds.left + d.bounds.right) / 2, feet: 480);
    expect(
      w.step(PlayerInputFrame.idle, encounterHazards: encounters.hazards),
      contains(LevelEvent.died),
    );
    encounters.reset();
    expect(encounters.hazards, isEmpty);
  });
  test(
    'course rejects a wrong watermill id and out-of-map deliveries',
    () async {
      final s = (await loadStage()).sections.first;
      expect(
        () => RoundDoorCourse.parse({
          ...s.metadata['course'],
          'watermill': 'exit',
        }, s.document),
        throwsFormatException,
      );
      final row = Map<String, dynamic>.from(
        (s.metadata['course']['deliveries'] as List).first,
      );
      expect(
        () => RoundDoorCourse.parse({
          ...s.metadata['course'],
          'watermill': null,
          'deliveries': [
            {...row, 'right': 9999},
          ],
        }, s.document),
        throwsFormatException,
      );
    },
  );
  test(
    'watermill requests native motion without enabling microphone, then stops',
    () async {
      final device = FakeDevice();
      final active = CavernCapture(
        feedbackFactory: CaptureCueProbe.new,
        device: device,
      )..audible = false;
      addTearDown(active.close);
      await active.start(microphone: false, tilt: false, verticalTilt: true);
      expect(active.error, isNull);
      expect(device.requested, contains(SensorFamily.accelerometer));
      expect(device.requested, isNot(contains(SensorFamily.microphone)));
      expect(device.active, true);
      await active.stop();
      expect(device.active, false);
      expect(active.frame(1).samples, isEmpty);
    },
  );
}
