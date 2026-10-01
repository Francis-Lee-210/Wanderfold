import 'dart:convert';
import 'dart:io';

import 'package:journalocracy_mobile/gameplay/input/world_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/movement/player_input_frame.dart';
import 'package:journalocracy_mobile/gameplay/world/level_simulation.dart';
import 'package:journalocracy_mobile/gameplay/world/level_checkpoint.dart';
import 'package:journalocracy_mobile/levels/component_catalogue.dart';
import 'package:journalocracy_mobile/levels/level_document_v2.dart';

const approvedCampaignIds = [
  'sway-channel',
  'windridge-walk',
  'prism-observatory',
  'chime-relay',
  'colour-garden',
  'wind-and-colour',
  'needle-walk',
  'resonant-isles',
  'homeward-light',
];

/// Authored traversal intentions through ordinary maps and the actual game
/// loop. No teleportation, direct state edits, or invented mechanism views.
class ApprovedCampaignRoute {
  ApprovedCampaignRoute(
    this.id, {
    this.origin = WorldInputOrigin.equivalent,
    this.onCheckpoint,
  }) : document = LevelDocumentV2.parse(
         jsonDecode(File('assets/levels/$id.v2.json').readAsStringSync()),
       ) {
    sim = LevelSimulation.fromV2(document);
  }
  final String id;
  final WorldInputOrigin origin;
  final LevelDocumentV2 document;
  late LevelSimulation sim;
  final void Function(ApprovedCampaignRoute)? onCheckpoint;
  void resumeCheckpoint(LevelCheckpoint checkpoint) {
    sim = LevelSimulation.fromV2(document)..restoreSavedCheckpoint(checkpoint);
    sim.setPaused(false);
    _jumpHeld = false;
  }

  bool _jumpHeld = false;
  double get feet => sim.player.y + sim.tuning.playerHalfHeight;

  Never fail(String message) => throw StateError(
    '$id: $message; x=${sim.player.x.toStringAsFixed(2)}, '
    'feet=${feet.toStringAsFixed(2)}, deaths=${sim.deaths}, tick=${sim.ticks}',
  );

  void step({
    double horizontal = 0,
    bool jump = false,
    Map<ChannelSource, int> input = const {},
    int quality = 1000,
    int saturation = 1000,
    int confidence = 1000,
  }) {
    final tick = sim.ticks + 1;
    final events = sim.step(
      PlayerInputFrame(
        horizontal: horizontal,
        jumpHeld: jump,
        jumpPressed: jump && !_jumpHeld,
        jumpReleased: !jump && _jumpHeld,
      ),
      worldInput: WorldInputFrame({
        for (final entry in input.entries)
          entry.key: WorldSample(
            value: entry.value,
            tick: tick,
            sequence: tick,
            origin: origin,
            quality: quality,
            saturation: saturation,
            confidence: confidence,
          ),
      }),
    );
    _jumpHeld = jump;
    if (events.contains(LevelEvent.checkpoint)) onCheckpoint?.call(this);
  }

  void walkTo(double x) {
    for (
      var i = 0;
      i < 3000 && sim.player.x < x && sim.phase == LevelPhase.playing;
      i++
    ) {
      step(horizontal: 1);
    }
    if (sim.phase != LevelPhase.completed && sim.player.x < x - 2) {
      fail('Could not walk to $x');
    }
  }

  void stop() {
    for (var i = 0; i < 60; i++) {
      step();
    }
    if (!sim.player.grounded) fail('Expected a safe stopping surface');
  }

  void jumpForward() {
    if (!sim.player.grounded) fail('Jump must begin on a surface');
    step(horizontal: 1, jump: true);
    for (
      var i = 0;
      i < 360 && !sim.player.grounded && sim.phase == LevelPhase.playing;
      i++
    ) {
      step(horizontal: 1, jump: true);
    }
    step(horizontal: 1);
  }

  void signal(
    ChannelSource source,
    int value,
    int ticks, {
    int quality = 1000,
    int saturation = 1000,
  }) {
    for (var i = 0; i < ticks; i++) {
      step(input: {source: value}, quality: quality, saturation: saturation);
    }
  }

  ChannelSource source(String entityId) {
    final entity = document.entities.singleWhere((e) => e.id == entityId);
    return document.channels.singleWhere((c) => c.id == entity.binding).source;
  }

  void activate(String entityId, int value, {int ticks = 180}) {
    stop();
    signal(source(entityId), value, ticks);
    if (!sim.mechanisms!.view(entityId).active) {
      fail('$entityId did not activate');
    }
  }

  void rhythm(String entityId) {
    stop();
    final entity = document.entities.singleWhere((e) => e.id == entityId);
    final spacing = (entity.integer('intervalMs') * 120 / 1000).round();
    final total = spacing * (entity.integer('beats') - 1);
    for (var i = 0; i <= total; i++) {
      step(input: {source(entityId): i % spacing == 0 ? 1 : 0});
    }
    if (!sim.mechanisms!.view(entityId).active) {
      fail('$entityId rhythm did not complete');
    }
  }

  void ride(String entityId, int value) {
    stop();
    final entity = document.entities.singleWhere((e) => e.id == entityId);
    final channel = source(entityId);
    signal(channel, 0, 30);
    if (!sim.mechanisms!.view(entityId).departureReady) {
      fail('$entityId not ready after neutral grip');
    }
    final points = entity.track;
    final target = entity.kind == ComponentKind.ferryPlatform
        ? points.reduce(
            (a, b) => value > 0 ? (a.x > b.x ? a : b) : (a.x < b.x ? a : b),
          )
        : points.reduce(
            (a, b) => value > 0 ? (a.y < b.y ? a : b) : (a.y > b.y ? a : b),
          );
    var arrived = false;
    for (var i = 0; i < 1600 && sim.phase == LevelPhase.playing; i++) {
      step(input: {channel: value});
      final view = sim.mechanisms!.view(entityId);
      if ((view.x - target.x * 32).abs() < .02 &&
          (view.y - target.y * 32).abs() < .02) {
        arrived = true;
        break;
      }
    }
    if (!arrived || !sim.mechanisms!.view(entityId).docked) {
      fail('$entityId did not dock');
    }
    // Deliberately keep the departure input active after arrival. A berth/floor
    // must catch the carrier without relying on a perfectly timed release.
    signal(channel, value, 60);
    final after = sim.mechanisms!.view(entityId);
    if ((after.x - target.x * 32).abs() > .02 ||
        (after.y - target.y * 32).abs() > .02) {
      fail('$entityId drifted after docking');
    }
    signal(channel, 0, 1);
  }

  void finish() {
    if (sim.phase != LevelPhase.completed || sim.deaths != 0) {
      fail('Expected a completed route without deaths');
    }
    if (!sim.player.grounded) fail('Completion must be grounded');
  }

  void complete() {
    switch (id) {
      case 'sway-channel':
        walkTo(432);
        ride('channel-ferry', 1000);
        walkTo(935);
      case 'windridge-walk':
        reachWindridgeRidge();
        walkTo(424);
        jumpForward();
        walkTo(554);
        jumpForward();
        walkTo(720);
      case 'three-bearings':
        walkTo(176);
        activate('garden-bridge', 0, ticks: 260);
        walkTo(644);
        jumpForward();
        walkTo(804);
        jumpForward();
        walkTo(964);
        jumpForward();
        walkTo(1350);
      case 'prism-observatory':
        walkTo(240);
        activate('observatory-prism', -250);
        walkTo(828);
        jumpForward();
        walkTo(974);
        jumpForward();
        walkTo(1104);
      case 'chime-relay':
        reachChime();
        activate('chime-bellows', 200, ticks: 60);
        walkTo(860);
        jumpForward();
        walkTo(1082);
        jumpForward();
        walkTo(1232);
      case 'wind-and-colour':
        reachLiftRidge();
        walkTo(744);
        jumpForward();
        walkTo(940);
        jumpForward();
        walkTo(1104);
      case 'needle-walk':
        reachNeedleBridge();
        activate('needle-bridge', 1000, ticks: 80);
        walkTo(1104);
        walkTo(1156);
        jumpForward();
        walkTo(1232);
      case 'resonant-isles':
        walkTo(272);
        rhythm('island-rhythm');
        walkTo(432);
        ride('island-ferry', 1000);
        walkTo(876);
        jumpForward();
        walkTo(1052);
        jumpForward();
        walkTo(1232);
      case 'homeward-light':
        reachHomeRhythm();
        rhythm('home-rhythm');
        walkTo(1524);
        jumpForward();
        walkTo(1680);
        walkTo(2060);
        jumpForward();
        walkTo(2172);
        jumpForward();
        walkTo(2288);
      case 'colour-garden':
        walkTo(416);
        stop();
        walkTo(804);
        jumpForward();
        walkTo(922);
        jumpForward();
        walkTo(1120);
      default:
        fail('No approved traversal was authored');
    }
    finish();
  }

  void reachWindridgeRidge() {
    walkTo(224);
    ride('ridge-elevator', 1000);
    walkTo(268);
    jumpForward();
    walkTo(424);
  }

  void reachChime() {
    walkTo(132);
    jumpForward();
    walkTo(360);
    jumpForward();
    walkTo(452);
    jumpForward();
    walkTo(580);
  }

  void reachLiftRidge() {
    walkTo(144);
    walkTo(464);
    ride('coloured-elevator', 1000);
    walkTo(524);
    jumpForward();
    walkTo(712);
  }

  void reachNeedleBridge() {
    walkTo(176);
    activate('needle-prism', 300);
    walkTo(656);
  }

  void reachHomeRhythm() {
    walkTo(224);
    ride('home-elevator', 1000);
    walkTo(268);
    jumpForward();
    walkTo(464);
    activate('home-prism', 300);
    walkTo(1232);
  }
}

void main() {
  for (final id in approvedCampaignIds) {
    final route = ApprovedCampaignRoute(id)..complete();
    stdout.writeln('$id: ${route.sim.ticks} ticks, grounded exit, no deaths');
  }
}
