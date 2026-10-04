import 'dart:convert';
import 'dart:io';

import '../../mobile/lib/gameplay/input/equivalent_world_input.dart';
import '../../mobile/lib/gameplay/glowworm/cavern_mechanics.dart';
import '../../mobile/lib/gameplay/alpine/alpine_mechanics.dart';
import '../../mobile/lib/gameplay/movement/player_input_frame.dart';
import '../../mobile/lib/gameplay/world/compass_bridge.dart';
import '../../mobile/lib/gameplay/world/level_simulation.dart';
import '../../mobile/lib/gameplay/world/mechanism_simulation.dart';
import '../../mobile/lib/levels/component_catalogue.dart';
import '../../mobile/lib/levels/level_document_v2.dart';
import 'engine.dart';

int _passed = 0;
void check(bool condition, String message) {
  if (!condition) throw StateError(message);
}

void equal(Object? actual, Object? expected, String message) {
  check(
    jsonEncode(actual) == jsonEncode(expected),
    '$message: $actual != $expected',
  );
}

void rejects(void Function() action, String message) {
  var rejected = false;
  try {
    action();
  } catch (_) {
    rejected = true;
  }
  check(rejected, message);
}

void test(String name, void Function() body) {
  body();
  _passed++;
  stdout.writeln('PASS $name');
}

Map<String, Object?> movement(PlayerInputFrame frame) => {
  'horizontal': frame.horizontal,
  'jumpPressed': frame.jumpPressed,
  'jumpHeld': frame.jumpHeld,
  'jumpReleased': frame.jumpReleased,
};

List<Object?> mechanism(MechanismView view) => [
  view.entity.id,
  view.x,
  view.y,
  view.active,
  view.enabled,
  view.progress,
  view.blocked,
  view.seed,
  view.windStrength,
  view.inputValue,
  view.remainingMs,
  view.beats,
  view.beatAgeMs,
  view.materialized,
  view.foldProgress,
  view.locked,
  view.bridgeAngle,
  view.lockedAgeMs,
  view.docked,
  view.departureReady,
  view.reboardRequired,
  view.activationBounds == null
      ? null
      : {
          'x': view.activationBounds!.left,
          'y': view.activationBounds!.top,
          'width': view.activationBounds!.right - view.activationBounds!.left,
          'height': view.activationBounds!.bottom - view.activationBounds!.top,
        },
];

void sameRuntime(DesktopPlaytestEngine desktop, LevelSimulation mobile) {
  final local = desktop.simulation;
  final a = local.player, b = mobile.player;
  equal(
    [
      a.x,
      a.y,
      a.velocityX,
      a.velocityY,
      a.grounded,
      a.coyoteTimeRemaining,
      a.jumpBufferTimeRemaining,
      local.phase.name,
      local.paused,
      local.ticks,
      local.attempts,
      local.deaths,
      local.nearbyStations,
      local.mechanisms!.views.map(mechanism).toList(),
    ],
    [
      b.x,
      b.y,
      b.velocityX,
      b.velocityY,
      b.grounded,
      b.coyoteTimeRemaining,
      b.jumpBufferTimeRemaining,
      mobile.phase.name,
      mobile.paused,
      mobile.ticks,
      mobile.attempts,
      mobile.deaths,
      mobile.nearbyStations,
      mobile.mechanisms!.views.map(mechanism).toList(),
    ],
    'Desktop must execute the exact Mobile simulation',
  );
}

class Room {
  final Map<String, Object?> data = {
    'schemaVersion': 2,
    'rulesVersion': 'swaybound-1',
    'assetPackId': 'paper-theatre-v1',
    'title': 'Desktop runtime test',
    'dimensions': {'width': 32, 'height': 18, 'tileSize': 32},
    'terrain': List.generate(576, (index) => index >= 544 ? 'solid' : 'empty'),
    'decorations': {
      'back': List.filled(576, 'none'),
      'front': List.filled(576, 'none'),
    },
    'entities': <Map<String, Object?>>[],
    'channels': <Map<String, Object?>>[],
    'links': <Map<String, Object?>>[],
  };

  Room() {
    add(ComponentKind.playerSpawn, 'start', 2, 16);
    add(ComponentKind.goal, 'exit', 29, 16);
  }

  Map<String, Object?> add(ComponentKind kind, String id, int x, int y) {
    final definition = ComponentCatalogue.standard.components[kind]!;
    final source = kind == ComponentKind.windField
        ? ChannelSource.tiltY
        : definition.sources.firstOrNull;
    final binding = source == null ? null : 'input-${source.name}';
    final channels = data['channels']! as List<Map<String, Object?>>;
    if (source != null && !channels.any((item) => item['id'] == binding)) {
      channels.add({
        'id': binding,
        'source': source.name,
        'fallback': ComponentCatalogue.standard.channels[source]!['fallback'],
      });
    }
    final entity = <String, Object?>{
      'id': id,
      'kind': kind.name,
      // Existing scenarios retain their legacy activation and ownership semantics.
      'definitionVersion':
          isMovingMarkedShore(kind, 2) || kind == ComponentKind.windField
          ? 1
          : definition.supportedVersions.last,
      'x': x,
      'y': y,
      'width': definition.width[2],
      'height': definition.height[2],
      'rotation': 0,
      'parameters': {...definition.defaults},
      'binding': binding,
      'activation': source == null
          ? null
          : kind == ComponentKind.ferryPlatform ||
                kind == ComponentKind.tiltElevator
          ? {'x': x, 'y': y - 2, 'width': definition.width[2], 'height': 2}
          : {'x': 0, 'y': 0, 'width': 32, 'height': 18},
      'track': definition.track == 'none'
          ? []
          : [
              {'x': x, 'y': y},
              {
                'x': x + (definition.track == 'horizontal' ? 6 : 0),
                'y': y - (definition.track == 'vertical' ? 6 : 0),
              },
            ],
    };
    (data['entities']! as List).add(entity);
    return entity;
  }

  void link(String from, String output, String to, String input) {
    (data['links']! as List).add({
      'id': '$from-$to',
      'from': from,
      'output': output,
      'to': to,
      'input': input,
    });
  }

  LevelDocumentV2 get level => LevelDocumentV2.parse(data);
  DesktopPlaytestEngine get desktop => DesktopPlaytestEngine(level);
}

Map<String, Object?> addFieldWind(
  Room room,
  String id, {
  String axis = 'horizontal',
  ChannelSource? source,
}) {
  final channel =
      source ??
      (axis == 'horizontal' ? ChannelSource.tiltX : ChannelSource.tiltY);
  final binding = 'input-${channel.name}';
  final entity = room.add(ComponentKind.windField, id, 0, 10)
    ..['definitionVersion'] = 2
    ..['width'] = 8
    ..['height'] = 7
    ..['activation'] = null
    ..['binding'] = binding
    ..['parameters'] = {'axis': axis, 'force': 1200};
  final channels = room.data['channels'] as List;
  if (!channels.any((c) => c['id'] == binding)) {
    channels.add({
      'id': binding,
      'source': channel.name,
      'fallback': ComponentCatalogue.standard.channels[channel]!['fallback'],
    });
  }
  channels.removeWhere(
    (c) => !(room.data['entities'] as List).any((e) => e['binding'] == c['id']),
  );
  return entity;
}

void windInput(
  DesktopPlaytestEngine desktop,
  String id,
  int value, {
  String source = 'tiltX',
  bool fresh = true,
}) {
  desktop.invoke({
    'type': 'input',
    'source': source,
    'targetId': id,
    'enabled': true,
    'value': value,
    'fresh': fresh,
  });
}

int solveValue(LevelEntity entity, ChannelSource source) {
  if (source == ChannelSource.heading) return compassTarget(entity);
  if (source == ChannelSource.relativeRotation ||
      source == ChannelSource.pitch) {
    return entity.integer('target');
  }
  if (entity.kind == ComponentKind.quietCrystal) return 0;
  return ComponentCatalogue.standard.channels[source]!['max']! as int;
}

void advance(
  DesktopPlaytestEngine desktop,
  int steps, [
  Map<String, Object?>? intent,
]) {
  while (steps > 0) {
    final batch = steps.clamp(1, 8);
    desktop.invoke({'type': 'advance', 'steps': batch, 'movement': intent});
    steps -= batch;
  }
}

void main() {
  test('Slide V2 desktop snapshot and gestures match Mobile through direction and pause changes', () {
    final room = Room();
    (room.data['entities']! as List<Map<String, Object?>>).first['x'] = 16;
    room.add(ComponentKind.slideZone, 'slide', 0, 0)
      ..['width'] = 32
      ..['height'] = 18;
    final document = LevelDocumentV2.parse(room.data);
    final desktop = DesktopPlaytestEngine(document),
        mobile = LevelSimulation.fromV2(document);
    final input = EquivalentWorldInput([ChannelSource.tiltX]);
    void run(int? value, int count) {
      desktop.invoke({
        'type': 'input',
        'source': 'tiltX',
        'enabled': value != null,
        if (value != null) 'value': value,
      });
      input.setEnabled(ChannelSource.tiltX, value != null);
      if (value != null) input.setValue(ChannelSource.tiltX, value);
      for (var i = 0; i < count; i++) {
        desktop.invoke({'type': 'step'});
        mobile.step(
          PlayerInputFrame.idle,
          worldInput: input.takeFrame(mobile.ticks + 1),
        );
        final cavern = desktop.snapshot()['cavern']! as Map;
        equal(
          cavern['slideDriveDirection'],
          mobile.cavern!.slideDriveDirection,
          'Signed drive parity',
        );
        equal(
          cavern['slideOwnerId'],
          mobile.cavern!.slideOwnerId,
          'Owner parity',
        );
        equal(cavern['sliding'], mobile.cavern!.sliding, 'Posture parity');
        equal(desktop.simulation.player.x, mobile.player.x, 'Position parity');
      }
    }

    run(null, 10);
    rejects(
      () => desktop.invoke({'type': 'station', 'id': 'slide'}),
      'World slide cannot enter station preview',
    );
    run(0, 1);
    run(-700, 25);
    equal(mobile.cavern!.slideDriveDirection, -1, 'Drive left');
    run(700, 20);
    equal(
      mobile.cavern!.slideDriveDirection,
      0,
      'Opposite stops without reversing',
    );
    run(0, 1);
    run(700, 15);
    equal(mobile.cavern!.slideDriveDirection, 1, 'Fresh neutral enables right');
    desktop.invoke({'type': 'pause', 'paused': true});
    mobile.setPaused(true);
    equal(
      (desktop.snapshot()['cavern']! as Map)['slideDriveDirection'],
      0,
      'Pause clears drive',
    );
    equal(
      (desktop.snapshot()['cavern']! as Map)['slideOwnerId'],
      null,
      'Pause clears owner',
    );
    desktop.invoke({'type': 'pause', 'paused': false});
    mobile.setPaused(false);
    run(700, 20);
    equal(
      mobile.cavern!.slideDriveDirection,
      0,
      'Resume held tilt cannot rearm',
    );
    run(0, 1);
    run(-700, 15);
    equal(mobile.cavern!.slideDriveDirection, -1, 'Resume after neutral');
  });
  test('eight shared-mechanism scenes retain Mobile state and linked motion-pulse station behavior', () {
    final fixtures = jsonDecode(
      File('packages/contracts/fixtures/v2/theme-shared-mechanisms.json')
          .readAsStringSync(),
    ) as List;
    for (final fixture in fixtures) {
      final document = LevelDocumentV2.parse(fixture['document']);
      equal(document.contentHash, fixture['sha256'], 'Shared scene identity');
      final neutralDesktop = DesktopPlaytestEngine(document);
      final neutralMobile = LevelSimulation.fromV2(document);
      for (var i = 0; i < 180; i++) {
        neutralDesktop.invoke({'type': 'step'});
        neutralMobile.step(PlayerInputFrame.idle);
        sameRuntime(neutralDesktop, neutralMobile);
      }
      neutralDesktop.invoke({'type': 'dispose'});

      final room = Room()
        ..add(ComponentKind.resonanceSwitch, 'switch', 8, 10)
        ..add(ComponentKind.gate, 'gate', 12, 10)
        ..link('switch', 'pulse', 'gate', 'toggle');
      room.data['assetPackId'] = document.assetPackId;
      room.data['themeId'] = document.themeId;
      final desktop = DesktopPlaytestEngine(room.level);
      final mobile = LevelSimulation.fromV2(room.level);
      desktop.invoke({'type': 'step'});
      mobile.step(PlayerInputFrame.idle);
      desktop.invoke({'type': 'station', 'id': 'switch'});
      mobile.setPaused(true);
      final station = mobile.beginStation('switch');
      final input = EquivalentWorldInput([ChannelSource.motionPulse])
        ..setEnabled(ChannelSource.motionPulse, true)
        ..pulse(ChannelSource.motionPulse);
      desktop.invoke({'type': 'input', 'source': 'motionPulse', 'pulse': true});
      desktop.invoke({'type': 'step'});
      station.step(input.takeFrame(station.tick + 1));
      check(
        station.preview.view('gate').active,
        'The motion pulse opens the linked gate',
      );
      check(
        !mobile.mechanisms!.view('gate').active,
        'The live map stays closed until confirmation',
      );
      equal(
        (desktop.snapshot()['mechanisms'] as List).singleWhere(
          (row) => row['id'] == 'gate',
        )['active'],
        true,
        'Desktop draws the same open transactional gate',
      );
      desktop.invoke({'type': 'confirm'});
      station.confirm();
      mobile.setPaused(false);
      sameRuntime(desktop, mobile);
      check(
        mobile.mechanisms!.view('gate').active,
        'Confirmation preserves the linked result',
      );
      desktop.invoke({'type': 'dispose'});
    }
  });
  for (final selectExplicitly in [true, false]) {
    test(
      'wind ${selectExplicitly ? 'selection' : 'first operation'} discards prior shared-source input',
      () {
        final room = Room();
        addFieldWind(room, 'wind');
        room.add(ComponentKind.railPlatform, 'legacy', 12, 12);
        final desktop = room.desktop;
        desktop.invoke({
          'type': 'input',
          'source': 'tiltX',
          'enabled': true,
          'value': 600,
        });
        advance(desktop, 4);
        equal(
          desktop.snapshot()['hasEnabledInputs'],
          true,
          'Stop-all remains available when an idle selected wind hides generic source values',
        );
        final world = desktop.simulation.mechanisms!;
        final before = world.view('legacy').x;
        check(
          before > 384,
          'The legacy broadcast was actively moving its platform',
        );
        if (selectExplicitly) {
          desktop.invoke({'type': 'selectWind', 'id': 'wind'});
          advance(desktop, 1);
          equal(
            world.view('legacy').x,
            before,
            'Explicit selection immediately releases the shared source',
          );
        }
        windInput(desktop, 'wind', 400);
        advance(desktop, 3);
        equal(
          world.view('legacy').x,
          before,
          'Targeted wind is the only same-source responder',
        );
        // Even a direct late generic command cannot resurrect a hidden held value
        // when the owning wind is subsequently stopped or released.
        desktop.invoke({
          'type': 'input',
          'source': 'tiltX',
          'enabled': true,
          'value': 900,
        });
        desktop.invoke({
          'type': 'input',
          'source': 'tiltX',
          'targetId': 'wind',
          'enabled': false,
          'value': 0,
        });
        advance(desktop, 4);
        equal(
          world.view('legacy').x,
          before,
          'Stopping wind never revives an earlier global value',
        );
        equal(
          desktop.snapshot()['hasEnabledInputs'],
          false,
          'Both stored channels are stopped after wind release',
        );
        desktop.invoke({'type': 'selectWind', 'id': null});
        advance(desktop, 2);
        equal(
          world.view('legacy').x,
          before,
          'Release also leaves the old source stopped',
        );
        desktop.invoke({
          'type': 'input',
          'source': 'tiltX',
          'enabled': true,
          'value': 600,
        });
        advance(desktop, 2);
        check(
          world.view('legacy').x > before,
          'A fresh generic operation preserves legacy control',
        );
      },
    );
  }
  for (final axis in ['horizontal', 'vertical']) {
    test(
      'v2 $axis wind requires targeted input and stays owned while airborne',
      () {
        final room = Room();
        addFieldWind(room, 'wind', axis: axis);
        final desktop = room.desktop;
        final source = axis == 'horizontal' ? 'tiltX' : 'tiltY';
        equal(desktop.snapshot()['eligibleWindIds'], [
          'wind',
        ], 'Spawn overlaps the whole field');
        equal(
          desktop.snapshot()['eligibleMovingIds'],
          [],
          'Wind is never a moving platform',
        );
        equal(
          desktop.snapshot()['controlledWindId'],
          'wind',
          'Eligible wind is selected',
        );
        desktop.invoke({
          'type': 'input',
          'source': source,
          'enabled': true,
          'value': 800,
        });
        advance(desktop, 1);
        equal(
          desktop.simulation.mechanisms!.view('wind').windStrength,
          0.0,
          'Generic input cannot arm v2 wind',
        );
        windInput(desktop, 'wind', 600, source: source);
        advance(desktop, 1, {'jumpPressed': true, 'jumpHeld': true});
        advance(desktop, 12, {'jumpHeld': true});
        check(
          !desktop.simulation.player.grounded,
          'The traveller is actually airborne',
        );
        equal(
          desktop.snapshot()['controlledWindId'],
          'wind',
          'A jump retains its field owner',
        );
        equal(
          desktop.simulation.mechanisms!.view('wind').windStrength,
          .6,
          'The held input remains applied',
        );
        windInput(desktop, 'wind', -600, source: source);
        advance(desktop, 1);
        equal(
          desktop.simulation.mechanisms!.view('wind').windStrength,
          -.6,
          'Opposite signed direction is retained',
        );
        windInput(desktop, 'wind', 0, source: source);
        advance(desktop, 1);
        equal(
          desktop.simulation.mechanisms!.view('wind').windStrength,
          0.0,
          'Neutral applies no force',
        );
      },
    );
  }

  test(
    'v2 wind selection isolates shared sources and releases earlier owners',
    () {
      final room = Room();
      addFieldWind(room, 'b');
      addFieldWind(room, 'a');
      room.add(ComponentKind.railPlatform, 'legacy', 12, 12);
      final desktop = room.desktop;
      equal(
        desktop.snapshot()['controlledWindId'],
        'a',
        'Anchor distance ties are resolved by ID',
      );
      windInput(desktop, 'a', 700);
      advance(desktop, 2);
      final world = desktop.simulation.mechanisms!;
      equal(world.view('a').windStrength, .7, 'Selected field responds');
      equal(
        world.view('b').windStrength,
        0.0,
        'Overlapping field is untouched',
      );
      equal(
        world.view('legacy').x,
        384.0,
        'Same-source platform does not receive addressed wind input',
      );
      desktop.invoke({'type': 'selectWind', 'id': 'b'});
      equal(
        world.view('a').windStrength,
        0.0,
        'Switch releases the prior force synchronously',
      );
      advance(desktop, 2);
      equal(
        world.view('b').windStrength,
        0.0,
        'Selecting does not transfer a held value',
      );
      windInput(desktop, 'b', 300);
      advance(desktop, 1);
      equal(
        world.view('b').windStrength,
        .3,
        'A new operation drives the new owner',
      );
      desktop.invoke({'type': 'selectWind', 'id': null});
      equal(
        desktop.snapshot()['controlledWindId'],
        null,
        'Explicit release stays released',
      );
      equal(
        world.view('b').windStrength,
        0.0,
        'Released field is neutral immediately',
      );
      desktop.invoke({
        'type': 'input',
        'source': 'tiltX',
        'enabled': true,
        'value': 600,
      });
      advance(desktop, 4);
      check(
        world.view('legacy').x > 384,
        'Legacy global source controls continue normally',
      );
      equal(
        world.view('a').windStrength,
        0.0,
        'Generic input still cannot select a field',
      );
      equal(
        world.view('b').windStrength,
        0.0,
        'Generic input still cannot rearm a field',
      );
      rejects(
        () => desktop.invoke({'type': 'selectWind', 'id': 'legacy'}),
        'Non-wind target rejected',
      );
      rejects(
        () => desktop.invoke({
          'type': 'input',
          'source': 'tiltY',
          'targetId': 'b',
          'enabled': true,
          'value': 300,
        }),
        'Mismatched wind source rejected',
      );
    },
  );

  test(
    'v2 wind exit/reentry, pause and death all require a fresh operation',
    () {
      final room = Room();
      addFieldWind(room, 'wind');
      final desktop = room.desktop;
      windInput(desktop, 'wind', 300);
      for (
        var tick = 0;
        tick < 200 &&
            (desktop.snapshot()['eligibleWindIds'] as List).contains('wind');
        tick++
      ) {
        advance(desktop, 1, {'horizontal': 1});
      }
      equal(
        desktop.snapshot()['eligibleWindIds'],
        [],
        'Movement leaves the field',
      );
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Exit clears force immediately',
      );
      for (
        var tick = 0;
        tick < 120 &&
            !(desktop.snapshot()['eligibleWindIds'] as List).contains('wind');
        tick++
      ) {
        advance(desktop, 1, {'horizontal': -1});
      }
      equal(
        desktop.snapshot()['controlledWindId'],
        'wind',
        'Reentry selects an eligible owner',
      );
      windInput(desktop, 'wind', 500, fresh: false);
      advance(desktop, 1);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Held refresh cannot rearm after reentry',
      );
      windInput(desktop, 'wind', 500);
      advance(desktop, 1);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        .5,
        'Fresh user action rearms it',
      );
      desktop.invoke({'type': 'pause', 'paused': true});
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Pause clears force before another tick',
      );
      desktop.invoke({'type': 'pause', 'paused': false});
      windInput(desktop, 'wind', 600, fresh: false);
      advance(desktop, 1);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Resume discards prior held input',
      );
      windInput(desktop, 'wind', 600);
      advance(desktop, 1);
      check(
        desktop.simulation.defeatByActor(),
        'The shared death path is entered',
      );
      advance(desktop, 80);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Respawn is neutral',
      );
      equal(desktop.simulation.deaths, 1, 'The real death counter advances');
      windInput(desktop, 'wind', 600, fresh: false);
      advance(desktop, 1);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Late held refresh after death cannot restart wind',
      );
    },
  );

  test(
    'v2 wind diagnostic station remains grounded and grants no stale grace',
    () {
      final room = Room();
      addFieldWind(room, 'wind');
      final desktop = room.desktop;
      rejects(
        () => desktop.invoke({'type': 'station', 'id': 'wind'}),
        'Airborne station preview is unsafe',
      );
      advance(desktop, 1);
      desktop.invoke({'type': 'station', 'id': 'wind'});
      desktop.invoke({'type': 'input', 'source': 'tiltX', 'value': 800});
      advance(desktop, 2);
      check(
        (desktop.snapshot()['station'] as Map)['canConfirm'] == true,
        'Grounded preview accepts field input',
      );
      desktop.invoke({'type': 'confirm'});
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'Confirm cannot retain live v2 force',
      );
      advance(desktop, 2);
      equal(
        desktop.simulation.mechanisms!.view('wind').windStrength,
        0.0,
        'No station grace leaks into gameplay',
      );
    },
  );

  for (final kind in [
    ComponentKind.railPlatform,
    ComponentKind.pressureLift,
    ComponentKind.ferryPlatform,
    ComponentKind.tiltElevator,
  ]) {
    test(
      '${kind.name} v2 requires a fresh action and keeps control through a jump',
      () {
        final room = Room();
        final start = (room.data['entities'] as List).first as Map;
        start['y'] = 15;
        final authored = room.add(kind, 'moving', 2, 16)
          ..['definitionVersion'] = 2
          ..['activation'] = null;
        final source = room.level.channels.single.source.name;
        final desktop = room.desktop;
        advance(desktop, 30);
        equal(
          desktop.snapshot()['riddenMovingId'],
          'moving',
          'Every supported moving platform exposes the same ownership priority',
        );
        check(
          (desktop.snapshot()['eligibleMovingIds'] as List).contains('moving'),
          'Board is in the moving area',
        );
        check(
          (desktop.snapshot()['needsFreshInputIds'] as List).contains('moving'),
          'First entry cannot reuse held input',
        );
        final x = desktop.simulation.mechanisms!.view('moving').x;
        final y = desktop.simulation.mechanisms!.view('moving').y;
        desktop.invoke({
          'type': 'advance',
          'steps': 8,
          'inputs': [
            {'source': source, 'value': 1000},
          ],
        });
        equal(
          [
            desktop.simulation.mechanisms!.view('moving').x,
            desktop.simulation.mechanisms!.view('moving').y,
          ],
          [x, y],
          'Autosampling never rearms a platform',
        );
        desktop.invoke({
          'type': 'input',
          'source': source,
          'value': 0,
          'enabled': true,
        });
        advance(desktop, 30);
        desktop.invoke({
          'type': 'input',
          'source': source,
          'value': 1000,
          'enabled': true,
        });
        desktop.invoke({
          'type': 'step',
          'movement': {'jumpPressed': true, 'jumpHeld': true},
        });
        advance(desktop, 12, {'jumpHeld': true});
        final view = desktop.simulation.mechanisms!.view('moving');
        check(
          view.x != x || view.y != y,
          'Fresh live control moves ${authored['kind']}',
        );
        check(
          (desktop.snapshot()['eligibleMovingIds'] as List).contains('moving'),
          'Jump stays in the moving area',
        );
        check(
          !(desktop.snapshot()['needsFreshInputIds'] as List).contains(
            'moving',
          ),
          'Jump must retain the accepted operation',
        );
        if (kind == ComponentKind.ferryPlatform ||
            kind == ComponentKind.tiltElevator) {
          equal(
            (desktop.snapshot()['controlledTransport'] as Map)['id'],
            'moving',
            'Airborne control keeps the vehicle',
          );
          equal(
            desktop.snapshot()['riddenTransport'],
            null,
            'Physical riding remains independent of control',
          );
          desktop.invoke({'type': 'transport', 'id': 'moving', 'value': null});
          check(
            (desktop.snapshot()['needsFreshInputIds'] as List).contains(
              'moving',
            ),
            'Object cancellation requires rearming',
          );
          check(
            (desktop.snapshot()['inputs'] as List).single['enabled'] == true,
            'Object cancellation does not stop its shared channel',
          );
        }
        desktop.invoke({'type': 'pause', 'paused': true});
        desktop.invoke({'type': 'pause', 'paused': false});
        check(
          (desktop.snapshot()['needsFreshInputIds'] as List).contains('moving'),
          'Resume requires a new operation',
        );
        check(
          (desktop.snapshot()['inputs'] as List).every(
            (input) => input['enabled'] == false,
          ),
          'Pause clears held channels',
        );
      },
    );
  }

  test('leaving and returning to A does not disable same-source B or fixed C', () {
    final room = Room();
    ((room.data['entities'] as List).first as Map)['y'] = 12;
    room.add(ComponentKind.railPlatform, 'a', 2, 13)
      ..['definitionVersion'] = 2
      ..['activation'] = null
      ..['width'] = 2;
    room.add(ComponentKind.railPlatform, 'b', 1, 16)
      ..['definitionVersion'] = 2
      ..['activation'] = null
      ..['width'] = 8;
    room.add(ComponentKind.foldingBridge, 'c', 20, 8);
    final desktop = room.desktop;
    advance(desktop, 2);
    check(
      {'a', 'b'}.every(
        (id) => (desktop.snapshot()['eligibleMovingIds'] as List).contains(id),
      ),
      'Both moving areas cover the initial body',
    );
    desktop.invoke({
      'type': 'input',
      'source': 'tiltX',
      'value': 100,
      'enabled': true,
    });
    for (
      var i = 0;
      i < 200 &&
          (desktop.snapshot()['eligibleMovingIds'] as List).contains('a');
      i++
    ) {
      desktop.invoke({
        'type': 'step',
        'movement': {'horizontal': 1},
      });
    }
    check(
      !(desktop.snapshot()['eligibleMovingIds'] as List).contains('a'),
      'Traveller leaves A',
    );
    check(
      (desktop.snapshot()['eligibleMovingIds'] as List).contains('b'),
      'Traveller remains in B',
    );
    final b = desktop.simulation.mechanisms!.view('b').x;
    advance(desktop, 3);
    check(
      desktop.simulation.mechanisms!.view('b').x > b,
      'B continues after A leaves',
    );
    equal(
      desktop.simulation.mechanisms!.view('c').inputValue,
      100,
      'Fixed C keeps the same source',
    );
    for (var i = 0; i < 120 && !desktop.simulation.player.grounded; i++) {
      advance(desktop, 1);
    }
    check(desktop.simulation.player.grounded, 'Lands before jumping back');
    for (
      var i = 0;
      i < 180 &&
          desktop.simulation.player.x >
              desktop.simulation.mechanisms!.view('a').x + 85;
      i++
    ) {
      desktop.invoke({
        'type': 'step',
        'movement': {'horizontal': -1},
      });
    }
    desktop.invoke({
      'type': 'step',
      'movement': {'horizontal': -1, 'jumpPressed': true, 'jumpHeld': true},
    });
    for (
      var i = 0;
      i < 90 &&
          !(desktop.snapshot()['eligibleMovingIds'] as List).contains('a');
      i++
    ) {
      desktop.invoke({
        'type': 'step',
        'movement': {'horizontal': -1, 'jumpHeld': true},
      });
    }
    check(
      (desktop.snapshot()['eligibleMovingIds'] as List).contains('a'),
      'Traveller reenters A: ${desktop.snapshot()['player']} a=${desktop.simulation.mechanisms!.view('a').x} b=${desktop.simulation.mechanisms!.view('b').x}',
    );
    check(
      (desktop.snapshot()['needsFreshInputIds'] as List).contains('a'),
      'Old hold stays excluded after reentry',
    );
    desktop.invoke({
      'type': 'input',
      'source': 'tiltX',
      'value': 100,
      'enabled': true,
      'fresh': false,
    });
    check(
      (desktop.snapshot()['needsFreshInputIds'] as List).contains('a'),
      'Repeated key events do not rearm A',
    );
    desktop.invoke({
      'type': 'input',
      'source': 'tiltX',
      'value': 100,
      'enabled': true,
    });
    check(
      !(desktop.snapshot()['needsFreshInputIds'] as List).contains('a'),
      'A genuine operation rearms the eligible object',
    );
  });

  test('alpine climb input uses the production simulation and rejects nonfinite intents', () {
    final raw = File('apps/mobile/assets/levels/alpine-cliff.region.json')
        .readAsStringSync();
    final desktop = DesktopPlaytestEngine.parse(raw);
    desktop.simulation.placeAtSafeSupport(x: 304, feet: 1856);
    final y = desktop.simulation.player.y;
    desktop.invoke({'type': 'advance', 'steps': 8, 'climbIntent': -1});
    check(desktop.simulation.player.y < y, 'Up must climb');
    check(
      (desktop.snapshot()['alpine'] as Map)['climbing'] == true,
      'Snapshot must expose the shared wall state',
    );
    desktop.invoke({'type': 'pause', 'paused': true});
    final pausedAt = desktop.simulation.player.y;
    desktop.invoke({'type': 'advance', 'steps': 8, 'climbIntent': -1});
    equal(desktop.simulation.player.y, pausedAt, 'Pause freezes climbing');
    rejects(
      () => desktop.invoke({
        'type': 'advance',
        'steps': 8,
        'climbIntent': double.nan,
      }),
      'Invalid climb input rejected',
    );
  });

  final levels =
      Directory.fromUri(Platform.script.resolve('../../mobile/assets/levels/'))
          .listSync()
          .whereType<File>()
          .where((file) => file.path.endsWith('.v2.json'))
          .toList()
        ..sort((a, b) => a.path.compareTo(b.path));
  final experiments =
      Directory.fromUri(
            Platform.script.resolve(
              '../../mobile/test/fixtures/device_experiments/',
            ),
          )
          .listSync()
          .whereType<File>()
          .where((file) => file.path.endsWith('.v2.json'))
          .toList();

  test('every bundled V2 map and retained experiment fixture matches Mobile with identical movement and neutral aboard input for 480 ticks', () {
    check(
      levels.length == 15,
      'Expected fourteen tutorials and Garden Steps compatibility',
    );
    check(
      experiments.length == 4,
      'Keep all four reusable experiment fixtures',
    );
    for (final file in [...levels, ...experiments]) {
      final text = file.readAsStringSync();
      final document = LevelDocumentV2.parse(jsonDecode(text));
      final desktop = DesktopPlaytestEngine.parse(text);
      final mobile = LevelSimulation.fromV2(document);
      final neutral = EquivalentWorldInput(
        document.channels.map((channel) => channel.source),
      );
      for (var tick = 0; tick < 480; tick++) {
        final intent = PlayerInputFrame(
          horizontal: tick < 360 ? 1 : -1,
          jumpPressed: tick % 96 == 0,
          jumpHeld: tick % 96 < 24,
          jumpReleased: tick % 96 == 24,
        );
        desktop.invoke({'type': 'step', 'movement': movement(intent)});
        neutral.clear();
        final ridden = mobile.riddenTransport;
        if (ridden != null) {
          final source = ridden.entity.kind == ComponentKind.ferryPlatform
              ? ChannelSource.tiltX
              : ChannelSource.tiltY;
          neutral.setValue(source, 0);
          neutral.setEnabled(source, true);
        }
        final events = mobile.step(
          intent,
          worldInput: neutral.takeFrame(mobile.ticks + 1),
        );
        if (events.any(
          (event) => [
            LevelEvent.died,
            LevelEvent.respawned,
            LevelEvent.completed,
          ].contains(event),
        )) {
          mobile.clearInput();
        }
        sameRuntime(desktop, mobile);
      }
      equal(
        document.toJson(),
        jsonDecode(text),
        'Playtest must not mutate its document',
      );
    }
    stdout.writeln('  ${levels.length} authored maps executed');
  });

  test(
    'cavern live tilt and sound share Mobile state and pause clears both',
    () {
      final text = File.fromUri(
        Platform.script.resolve(
          '../../mobile/test/fixtures/glowworm-sections-v1/glowworm-14.v2.json',
        ),
      ).readAsStringSync();
      final document = LevelDocumentV2.parse(jsonDecode(text));
      final desktop = DesktopPlaytestEngine(document),
          mobile = LevelSimulation.fromV2(document);
      // Begin in the revised approach to the low arch, with deliberate neutral
      // input before the slide gesture (the old x=81 is now the section exit).
      desktop.simulation.placeAtSafeSupport(x: 26 * 32.0, feet: 768);
      mobile.placeAtSafeSupport(x: 26 * 32.0, feet: 768);
      final input = EquivalentWorldInput(
        document.channels.map((c) => c.source),
      );
      for (final source in [ChannelSource.tiltX, ChannelSource.audioPulse]) {
        input.setEnabled(source, true);
        desktop.invoke({
          'type': 'input',
          'source': source.name,
          'enabled': true,
        });
      }
      for (var tick = 0; tick < 100; tick++) {
        if (tick == 18) {
          input.setValue(ChannelSource.tiltX, 800);
          desktop.invoke({'type': 'input', 'source': 'tiltX', 'value': 800});
        }
        if (tick == 40) {
          input.pulse(ChannelSource.audioPulse);
          desktop.invoke({
            'type': 'input',
            'source': 'audioPulse',
            'pulse': true,
          });
        }
        const intent = PlayerInputFrame(horizontal: 1);
        desktop.invoke({'type': 'step', 'movement': movement(intent)});
        mobile.step(intent, worldInput: input.takeFrame(mobile.ticks + 1));
        sameRuntime(desktop, mobile);
        equal(
          desktop.simulation.cavern!.lampSeconds,
          mobile.cavern!.lampSeconds,
          'Same light clock',
        );
      }
      check(
        mobile.cavern!.sliding && mobile.cavern!.lampSeconds > 5,
        'Sound remains active while sliding',
      );
      check(mobile.deaths == 0, 'Slide clears silk and low arch');
      desktop.invoke({'type': 'pause', 'paused': true});
      check(
        (desktop.snapshot()['inputs'] as List).every(
          (row) => row['enabled'] == false,
        ),
        'Pause clears equivalent input',
      );
    },
  );

  test('flame phases, pause and retry are identical on desktop and mobile', () {
    final data = jsonDecode(
      File('apps/mobile/assets/levels/round-door-ash.region.json')
          .readAsStringSync(),
    );
    final document = LevelDocumentV2.parse(data);
    final desktop = DesktopPlaytestEngine(document),
        mobile = LevelSimulation.fromV2(document);
    final phases = <String>{};
    for (var i = 0; i < 1400; i++) {
      desktop.invoke({'type': 'step'});
      mobile.step(PlayerInputFrame.idle);
      sameRuntime(desktop, mobile);
      final flames = desktop.snapshot()['flames'] as List;
      final first = flames.first as Map;
      phases.add(first['phase'] as String);
      equal(
        first['phase'],
        mobile.flames!.views.first.phase.name,
        'Shared fire phase',
      );
      equal(
        first['progress'],
        mobile.flames!.views.first.progress,
        'Shared fire clock',
      );
      if (i == 600) {
        desktop.invoke({'type': 'pause', 'paused': true});
        final frozen = desktop.snapshot()['flames'];
        for (var j = 0; j < 30; j++) desktop.invoke({'type': 'step'});
        equal(desktop.snapshot()['flames'], frozen, 'Pause freezes fire');
        desktop.invoke({'type': 'pause', 'paused': false});
      }
    }
    check(
      phases.containsAll(['dormant', 'warning', 'active', 'cooling']),
      'All visible phases',
    );
    desktop.invoke({'type': 'restart'});
    equal(
      ((desktop.snapshot()['flames'] as List).first as Map)['phase'],
      'dormant',
      'Retry clear interval',
    );
  });

  for (final kind in [ComponentKind.colourLens, ComponentKind.shadowGate]) {
    test('${kind.name} is readable for legacy drafts but cannot run', () {
      final room = Room()..add(kind, 'retired', 12, 8);
      equal(
        room.level.entities.last.kind.name,
        kind.name,
        'Legacy identity survives parsing',
      );
      check(
        room.level.retiredCameraIssues.isNotEmpty,
        'Retirement must be explicit',
      );
      rejects(() => room.desktop, 'Retired camera gameplay must not start');
    });
  }

  for (final kind in ComponentKind.values) {
    if (cavernKinds.contains(kind) ||
        alpineKinds.contains(kind) ||
        kind == ComponentKind.colourLens ||
        kind == ComponentKind.shadowGate)
      continue;
    if ([
      ComponentKind.playerSpawn,
      ComponentKind.goal,
      ComponentKind.ferryPlatform,
      ComponentKind.tiltElevator,
    ].contains(kind))
      continue;
    test(
      '${kind.name} uses the production mechanism and station transaction',
      () {
        final room = Room()..add(kind, 'device', 12, 8);
        final definition = ComponentCatalogue.standard.components[kind]!;
        if (definition.outputs.isNotEmpty) {
          room.add(ComponentKind.gate, 'gate', 25, 14);
          final output = definition.outputs.keys.first;
          room.link(
            'device',
            output,
            'gate',
            output == 'pulse' ? 'toggle' : 'open',
          );
        }
        final document = room.level;
        final desktop = DesktopPlaytestEngine(document);
        final mobile = LevelSimulation.fromV2(document);
        desktop.invoke({'type': 'step'});
        mobile.step(PlayerInputFrame.idle);
        sameRuntime(desktop, mobile);
        if (definition.sources.isEmpty) return;
        desktop.invoke({'type': 'station', 'id': 'device'});
        mobile.setPaused(true);
        final station = mobile.beginStation('device');
        final input = EquivalentWorldInput([station.source])
          ..setEnabled(station.source, true);
        final pulse = input.isPulse(station.source);
        if (!pulse) {
          final value = solveValue(station.view.entity, station.source);
          input.setValue(station.source, value);
          desktop.invoke({
            'type': 'input',
            'source': station.source.name,
            'value': value,
          });
        }
        for (var index = 0; index < 360; index++) {
          if (pulse && index % 72 == 0) {
            input.pulse(station.source);
            desktop.invoke({
              'type': 'input',
              'source': station.source.name,
              'pulse': true,
            });
          }
          desktop.invoke({'type': 'step'});
          station.step(input.takeFrame(station.tick + 1));
          final snapshot = desktop.snapshot();
          equal(snapshot['tick'], 1, 'Room clock stays paused in station');
          equal(snapshot['mechanisms'], [
            for (final view in station.preview.views)
              Map<String, Object?>.fromIterables([
                'id',
                'x',
                'y',
                'active',
                'enabled',
                'progress',
                'blocked',
                'seed',
                'windStrength',
                'inputValue',
                'remainingMs',
                'beats',
                'beatAgeMs',
                'materialized',
                'foldProgress',
                'locked',
                'bridgeAngle',
                'lockedAgeMs',
                'docked',
                'departureReady',
                'reboardRequired',
                'activationBounds',
              ], mechanism(view)),
          ], '${kind.name} preview matches the Mobile fork');
        }
        check(
          (desktop.snapshot()['station']! as Map)['canConfirm'] == true,
          '${kind.name} should have a valid solved equivalent result',
        );
        desktop.invoke({'type': 'confirm'});
        station.confirm();
        mobile.setPaused(false);
        sameRuntime(desktop, mobile);
        check(
          (desktop.snapshot()['inputs']! as List).every(
            (item) => item['enabled'] == false,
          ),
          'Keeping a station clears equivalent inputs',
        );
      },
    );
  }

  test(
    'batching preserves one jump edge and the fixed-step movement state',
    () {
      final room = Room();
      final desktop = room.desktop;
      final mobile = LevelSimulation.fromV2(room.level);
      desktop.invoke({'type': 'step'});
      mobile.step(PlayerInputFrame.idle);
      desktop.invoke({
        'type': 'advance',
        'steps': 8,
        'movement': {'horizontal': 1, 'jumpPressed': true, 'jumpHeld': true},
      });
      for (var index = 0; index < 8; index++) {
        mobile.step(
          PlayerInputFrame(
            horizontal: 1,
            jumpPressed: index == 0,
            jumpHeld: true,
          ),
        );
      }
      sameRuntime(desktop, mobile);
      check(
        desktop.simulation.player.velocityY < 0,
        'The traveller really jumped',
      );
    },
  );

  for (final kind in [
    ComponentKind.ferryPlatform,
    ComponentKind.tiltElevator,
  ]) {
    test(
      '${kind.name} accepts live aboard controls and clears them on leaving or pausing',
      () {
        final room = Room()..add(kind, 'vehicle', 12, 10);
        final spawn = (room.data['entities'] as List).first as Map;
        spawn['x'] = 13;
        spawn['y'] = 9;
        final desktop = room.desktop;
        advance(desktop, 25);
        final boarded = desktop.snapshot()['riddenTransport'] as Map;
        equal(
          boarded['id'],
          'vehicle',
          'Boarding reveals a live vehicle control',
        );
        equal(boarded['value'], 0, 'Every boarding starts neutral');
        equal(
          boarded['departureReady'],
          true,
          'The core observes the neutral dwell',
        );
        rejects(
          () => desktop.invoke({'type': 'station', 'id': 'vehicle'}),
          'Vehicles cannot enter station menus',
        );
        final before = desktop.simulation.mechanisms!.view('vehicle');
        desktop.invoke({'type': 'transport', 'id': 'vehicle', 'value': 700});
        advance(desktop, 40);
        final moved = desktop.simulation.mechanisms!.view('vehicle');
        check(
          kind == ComponentKind.ferryPlatform
              ? moved.x > before.x
              : moved.y < before.y,
          'Positive tilt travels right or up in world coordinates',
        );
        desktop.invoke({'type': 'transport', 'id': 'vehicle', 'value': 0});
        equal(
          (desktop.snapshot()['riddenTransport'] as Map)['value'],
          0,
          'Releasing returns the live control to neutral',
        );
        desktop.invoke({'type': 'pause', 'paused': true});
        check(
          (desktop.snapshot()['inputs'] as List).every(
            (input) => input['enabled'] == false,
          ),
          'Pausing clears all vehicle values',
        );
        desktop.invoke({'type': 'pause', 'paused': false});
        advance(desktop, 1);
        equal(
          (desktop.snapshot()['riddenTransport'] as Map)['value'],
          0,
          'Resuming does not replay a held direction',
        );
        desktop.invoke({'type': 'transport', 'id': 'vehicle', 'value': 700});
        advance(desktop, 1, {'jumpPressed': true, 'jumpHeld': true});
        equal(
          desktop.snapshot()['riddenTransport'],
          null,
          'Jumping leaves the supported deck',
        );
        check(
          (desktop.snapshot()['inputs'] as List).every(
            (input) => input['enabled'] == false,
          ),
          'Leaving clears equivalent vehicle input',
        );
        desktop.invoke({'type': 'transport', 'id': 'vehicle', 'value': 0});
        rejects(
          () => desktop.invoke({
            'type': 'transport',
            'id': 'vehicle',
            'value': 700,
          }),
          'Airborne direction presses cannot control a vehicle',
        );
      },
    );
  }

  test(
    'ferry docking holds against a still-held direction until reboarding',
    () {
      final room = Room()..add(ComponentKind.ferryPlatform, 'ferry', 12, 10);
      final spawn = (room.data['entities'] as List).first as Map;
      spawn['x'] = 13;
      spawn['y'] = 9;
      final desktop = room.desktop;
      advance(desktop, 25);
      desktop.invoke({'type': 'transport', 'id': 'ferry', 'value': 1000});
      advance(desktop, 400);
      final docked = desktop.simulation.mechanisms!.view('ferry');
      check(
        docked.docked && docked.reboardRequired,
        'Arrival requests reboarding',
      );
      final x = docked.x;
      desktop.invoke({'type': 'transport', 'id': 'ferry', 'value': -1000});
      advance(desktop, 120);
      equal(
        desktop.simulation.mechanisms!.view('ferry').x,
        x,
        'Changing direction aboard cannot undo the dock lock',
      );
    },
  );

  test('death restores checkpoint, clears equivalent inputs, and retry resets room', () {
    final room = Room()
      ..add(ComponentKind.checkpoint, 'lantern', 4, 16)
      ..add(ComponentKind.spikeUp, 'spike', 7, 16)
      ..add(ComponentKind.railPlatform, 'rail', 12, 8);
    final desktop = room.desktop;
    desktop.invoke({
      'type': 'input',
      'source': 'tiltX',
      'enabled': true,
      'value': 1000,
    });
    for (var step = 0; step < 300 && desktop.simulation.deaths == 0; step++) {
      desktop.invoke({
        'type': 'step',
        'movement': {'horizontal': 1},
      });
    }
    check(desktop.simulation.deaths == 1, 'The spike must cause a real death');
    equal(desktop.snapshot()['checkpoints'], [
      0,
    ], 'The checkpoint was actually visited');
    check(
      (desktop.snapshot()['inputs']! as List).every(
        (item) => item['enabled'] == false,
      ),
      'Death clears input',
    );
    advance(desktop, 42);
    equal(desktop.simulation.attempts, 2, 'Respawn starts the second attempt');
    equal(
      desktop.simulation.player.x,
      144.0,
      'Respawn uses the visited checkpoint',
    );
    desktop.invoke({'type': 'restart'});
    equal(desktop.snapshot()['checkpoints'], [], 'Retry clears checkpoints');
    equal(desktop.simulation.player.x, 80.0, 'Retry uses the authored spawn');
    equal(desktop.simulation.attempts, 3, 'Retry counts an attempt');
  });

  test(
    'goal completion requires the real landing and freezes the game clock',
    () {
      final desktop = Room().desktop;
      advance(desktop, 800, {'horizontal': 1});
      equal(
        desktop.snapshot()['phase'],
        'completed',
        'Traversal must reach the goal',
      );
      check(
        desktop.simulation.player.grounded,
        'Completion is supported on the floor',
      );
      final completed = desktop.snapshot();
      advance(desktop, 24, {'horizontal': -1, 'jumpPressed': true});
      equal(desktop.snapshot(), completed, 'Finished playtests stop stepping');
    },
  );

  test('station readiness, cancellation, focus pause and disposal preserve ownership', () {
    final room = Room()..add(ComponentKind.prismWheel, 'prism', 12, 8);
    final desktop = room.desktop;
    rejects(
      () => desktop.invoke({'type': 'station', 'id': 'prism'}),
      'Airborne spawn cannot enter a station',
    );
    desktop.invoke({'type': 'step'});
    desktop.invoke({'type': 'station', 'id': 'prism'});
    desktop.invoke({
      'type': 'input',
      'source': 'relativeRotation',
      'value': 1000,
    });
    advance(desktop, 16);
    rejects(
      () => desktop.invoke({'type': 'confirm'}),
      'Receiving wrong input cannot confirm a discrete puzzle',
    );
    desktop.invoke({'type': 'input', 'source': 'relativeRotation', 'value': 0});
    advance(desktop, 120);
    check(
      (desktop.snapshot()['station']! as Map)['ready'] == true,
      'Preview reached its target',
    );
    desktop.invoke({'type': 'pause', 'paused': true});
    check(desktop.snapshot()['station'] == null, 'Focus loss cancels the fork');
    check(
      !desktop.simulation.mechanisms!.view('prism').active,
      'Canceled preview never commits',
    );
    final paused = desktop.snapshot();
    advance(desktop, 16);
    equal(desktop.snapshot(), paused, 'Pause freezes player and game time');
    rejects(
      () => desktop.invoke({'type': 'confirm'}),
      'A canceled station cannot confirm later',
    );
    desktop.invoke({'type': 'pause', 'paused': false});
    desktop.invoke({'type': 'station', 'id': 'prism'});
    desktop.invoke({'type': 'cancel'});
    check(
      !desktop.simulation.paused,
      'Explicit return from station resumes play',
    );
    desktop.invoke({'type': 'dispose'});
    rejects(
      () => desktop.invoke({'type': 'step'}),
      'Disposed runtimes reject later commands',
    );
  });

  test(
    'heading starts opposite its authored target and malformed commands fail',
    () {
      final room = Room()..add(ComponentKind.compassBridge, 'compass', 12, 8);
      final desktop = room.desktop;
      desktop.invoke({'type': 'step'});
      desktop.invoke({'type': 'station', 'id': 'compass'});
      equal(
        (desktop.snapshot()['inputs']! as List).single['value'],
        500,
        'North must not solve itself on entry',
      );
      rejects(
        () => desktop.invoke({'type': 'advance', 'steps': 9}),
        'Unbounded stepping is rejected',
      );
      rejects(
        () => desktop.invoke({
          'type': 'step',
          'movement': {'horizontal': 2},
        }),
        'Movement is bounded',
      );
      rejects(
        () => desktop.invoke({
          'type': 'input',
          'source': 'heading',
          'value': 1001,
        }),
        'Equivalent values are bounded',
      );
      rejects(
        () => desktop.invoke({
          'type': 'input',
          'source': 'audioLevel',
          'enabled': true,
        }),
        'Unused channels are rejected',
      );
      rejects(
        () => DesktopPlaytestEngine.parse('{}'),
        'Invalid levels never start',
      );
    },
  );

  stdout.writeln('$_passed desktop runtime checks passed.');
}
