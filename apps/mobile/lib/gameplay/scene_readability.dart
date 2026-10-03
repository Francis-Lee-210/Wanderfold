import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';

Color sceneTextColor(String zone) =>
    const {
      'pasture',
      'foothills',
      'snowline',
      'camp',
      'upper',
      'cliff',
      'summit',
      'village',
      'threshold',
      'dunes',
      'beach',
      'geothermal',
      'napier',
      'queenstown',
      'tower',
      'orchard',
      'courtyard',
      'hiwa',
      'clocktower',
      'library',
      'city',
    }.contains(zone)
    ? PaperPalette.ink
    : const Color(0xfffff3cf);

String chapterSceneTitle(String chapter, String zone) =>
    '$chapter · ${const {'pasture': 'Sheep Trail', 'entrance': 'Cave Entrance', 'colony': 'Glowworm Depths', 'ferry': 'Cave River', 'foothills': 'Rainy Foothills', 'snowline': 'First Snow', 'camp': 'Mountain Camp', 'upper': 'Snowball Ridge', 'cliff': 'Rope Crossing', 'summit': 'Sunrise', 'forest': 'Waipoua', 'dunes': 'Te Paki', 'beach': 'Abel Tasman', 'geothermal': 'Rotorua', 'napier': 'Napier', 'queenstown': 'Queenstown', 'milford': 'Milford Sound', 'tekapo': 'Lake Tekapo', 'street': 'Auckland', 'tower': 'Sky Tower', 'orchard': 'Watermill Orchard', 'village': 'Watermill Orchard', 'threshold': 'Round Door', 'ash': 'Ash Road', 'causeway': 'Lava Crossing', 'companions': 'Friends Crossing', 'return': 'Stone Portal', 'feast': 'Lantern Feast'}[zone] ?? zone}';

/// Detailed strings remain in the pause guide. The running-game strip carries
/// only the immediate action or one short story beat.
String conciseGameplayText(String text) {
  final exact = <String, String>{
    'Stay a while, or walk right to return to the cavern.':
        'Walk right to return.',
    'Hold neutral, then tilt right until the bridge locks.':
        'Level, then tilt right.',
    'Turn away from north, then return and hold.': 'Turn north and hold.',
    'Rotate like a steering wheel. Align the beam and hold.':
        'Rotate · align the beam.',
    'The bridge is locked. Cross when ready.': 'Bridge locked · cross.',
    'The rock bridge is formed. Cross when ready.':
        'Rock bridge ready · cross.',
    'The timber bridge is locked. Cross when ready.': 'Bridge locked · cross.',
    'Hold neutral briefly, then tilt right to slide.':
        'Level, then tilt to slide.',
    'Tilt gently right toward the waiting guide.': 'Tilt right to the guide.',
    'Up / Down to climb. A short sound beside a piton secures your rope.':
        'Climb · clap to clip in.',
    'Rope secured. Hold Left / Right + Jump to cross to the next peak; Up grips the wall.':
        'Rope secured · jump across.',
    'The rope caught you. Hold Up to regain the wall.':
        'Rope caught you · climb up.',
    'Keep walking uphill. Your voice resists the wind; brief breathing pauses are safe.':
        'Voice steady · walk uphill.',
    'On this snow slope, keep your voice steady to resist sliding downhill.':
        'Voice steady against the wind.',
    'Hold neutral briefly, then tilt right to unfold the bridge.':
        'Level, then tilt right.',
    'Hold Jump: the warm ash lifts your cloak.': 'Hold Jump to rise.',
    'Hold Jump to glide. Release to descend.':
        'Hold to glide · release to descend.',
    'The bridge is rising. Everyone is clear.': 'Bridge rising · stay clear.',
    'Ready · tilt left and hold to raise the bridge.':
        'Tilt left · raise the bridge.',
    'Hold the phone level · preparing the far-bank crank.':
        'Hold level to prepare.',
    'Wait for both friends to reach this bank.': 'Wait for both friends.',
    'Clap once near the glowing stone. The echo calls from the far bank.':
        'Clap beside the echo stone.',
    'Hold neutral, then tilt forward to raise the water. Tilt back to lower it.':
        'Tilt forward · raise water.',
    'The cloak is yours. Climb the steps and enter the glowing round door.':
        'Enter the glowing round door.',
    'The companions are safely across. Follow the passage to the right.':
        'Friends safe · walk right.',
    'The brush is yours. Walk into the glowing round door to finish.':
        'Brush received · enter the door.',
  };
  if (exact[text] case final short?) return short;
  if (text.startsWith('Stay quiet for ')) return text.split('.').first;
  if (text.startsWith('Interact to enjoy')) {
    return 'Interact to enjoy the moment.';
  }
  if (text.startsWith('Interact at the telescope')) {
    return 'Telescope, then church · Interact.';
  }
  if (text.startsWith('Interact to board')) return 'Interact to board.';
  if (text.startsWith('Interact to surf')) return 'Interact to surf.';
  if (text.startsWith('Interact beside the musicians')) {
    return 'Interact to join the duet.';
  }
  if (text.startsWith('Interact at the lookout')) {
    return 'Interact at the lookout.';
  }
  if (text.startsWith('Walk a little way')) {
    return 'Interact by the seed garden.';
  }
  if (text.startsWith('Climb from the sheep')) return 'Climb toward the cave.';
  if (text.startsWith('Calibrate quietly')) {
    return 'Short sounds light the cave.';
  }
  if (text.startsWith('Combine light')) {
    return 'Light the way · cross carefully.';
  }
  if (text.startsWith('Keep moving across')) {
    return 'Cross cracking stones quickly.';
  }
  if (text.startsWith('Use a short sound')) {
    return 'Short sound · light your torch.';
  }
  if (text.startsWith('Wait for the large snowball')) {
    return 'Wait for the snowball, then cross.';
  }
  if (text.startsWith('Climb and clip in')) return 'Climb · clap to clip in.';
  if (text.startsWith('At the sluice')) return 'Tilt forward at the sluice.';
  if (text.startsWith('Watch the vents')) return 'Hold Jump in rising wind.';
  if (text.startsWith('Tilt to lower obsidian')) {
    return 'Cross quickly · watch the lava.';
  }
  if (text.startsWith('Join both counterweights')) {
    return 'Help both friends cross.';
  }
  if (text.startsWith('Jump into the rising wind')) {
    return 'Hold Jump to glide.';
  }
  if (text.startsWith('Point the clock hand')) return 'Point to 12 · hold.';
  if (text.length <= 66) return text;
  // Story dialogue keeps a complete first sentence; instructions retain their
  // full version in Stage guide. Unknown long status never grows the HUD.
  final sentence = text.split(RegExp(r'[.!?]')).first;
  return sentence.length <= 66 ? '$sentence.' : 'Stage guide has the details.';
}

class SceneText extends StatelessWidget {
  const SceneText(this.text, {super.key, required this.color, this.size = 18});
  final String text;
  final Color color;
  final double size;
  @override
  Widget build(BuildContext context) => Stack(
    children: [
      ExcludeSemantics(
        child: RichText(
          maxLines: 1,
          textScaler: MediaQuery.textScalerOf(context),
          text: TextSpan(
            text: text,
            style: TextStyle(
              fontSize: size,
              fontWeight: FontWeight.w700,
              foreground: Paint()
                ..style = PaintingStyle.stroke
                ..strokeWidth = 2.4
                ..color = color.computeLuminance() < .5
                    ? Colors.white.withValues(alpha: .9)
                    : const Color(0xff17252c),
            ),
          ),
        ),
      ),
      Text(
        text,
        maxLines: 1,
        style: TextStyle(
          color: color,
          fontSize: size,
          fontWeight: FontWeight.w700,
        ),
      ),
    ],
  );
}
