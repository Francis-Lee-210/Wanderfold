import 'dart:math' as math;
import 'dart:ui';

import '../glowworm/gouache_assets.dart';
import '../glowworm/gouache_scenery.dart';
import 'cameo.dart';
import 'cameo_painter.dart';
import 'meeting_detour.dart';
import 'meeting_motion.dart';

/// A quiet, optional alcove made from the same cavern paint and cameo masters.
void paintMeetingScene(
  Canvas canvas,
  Size size,
  GouacheAssets art,
  MeetingDetour room, {
  required void Function() paintTraveller,
  bool reducedMotion = false,
}) {
  final scale = size.width / MeetingDetour.width;
  final height = size.height / scale, base = height - 58;
  canvas.save();
  canvas.clipRect(Offset.zero & size);
  canvas.scale(scale);
  final background = art.source('cave-background');
  final cover = math.max(
    MeetingDetour.width / background.width,
    height / background.height,
  );
  art.draw(
    canvas,
    'cave-background',
    Rect.fromLTWH(
      (MeetingDetour.width - background.width * cover) / 2,
      (height - background.height * cover) / 2,
      background.width * cover,
      background.height * cover,
    ),
  );
  final seconds = room.ticks / 120;
  GouacheScenery(
    canvas,
    art,
    Rect.fromLTWH(0, 0, MeetingDetour.width, base),
    time: seconds,
    seed: 99,
    reducedMotion: reducedMotion,
  ).meetingLights();
  for (var x = 0.0; x < MeetingDetour.width; x += 240) {
    art.draw(canvas, 'cave-fill', Rect.fromLTWH(x, base, 241, 128));
  }
  final rim = art.source('limestone-rim');
  for (var x = 0.0; x < MeetingDetour.width; x += rim.width * .3) {
    art.draw(
      canvas,
      'limestone-rim',
      Rect.fromLTWH(x, base - 1.8, rim.width * .3 + .5, rim.height * .3),
    );
  }
  paintCameoProp(canvas, art, 'arch', x: 948, feet: base + 6, width: 120);
  paintCameoProp(
    canvas,
    art,
    'cameo-planning-board',
    x: 243,
    feet: base,
    width: 178,
  );
  paintCameo(
    canvas,
    art,
    Cameo.bear,
    x: 394,
    feet: base,
    action: CameoAction.discuss,
    seconds: seconds,
    reducedMotion: reducedMotion,
  );
  paintCameo(
    canvas,
    art,
    Cameo.francis,
    x: 654,
    feet: base,
    faceLeft: true,
    action: CameoAction.discuss,
    seconds: seconds + .5,
    reducedMotion: reducedMotion,
  );
  paintCameoProp(
    canvas,
    art,
    'cameo-meeting-table',
    x: 526,
    feet: base,
    width: 172,
  );
  // The tabletop edge at source y=452 is 46 logical units above the feet.
  paintCameo(
    canvas,
    art,
    Cameo.ursula,
    x: 578,
    feet: base - 46,
    height: Cameo.ursula.height * 1.25 * .70,
    pose:
        'cameo-ursula-yarn-${meetingYarnFrame(room.ticks, reducedMotion: reducedMotion)}',
    seconds: seconds,
    reducedMotion: reducedMotion,
  );
  paintCameo(
    canvas,
    art,
    Cameo.pebble,
    x: 431,
    feet: base + 1,
    height: Cameo.pebble.height * 1.25,
    action: reducedMotion || (room.ticks ~/ 300).isEven
        ? CameoAction.idle
        : CameoAction.discuss,
    seconds: seconds + 1,
    reducedMotion: reducedMotion,
  );
  canvas.translate(0, base - MeetingDetour.floor);
  paintTraveller();
  canvas.restore();
}
