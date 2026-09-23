import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'mechanism_lesson.dart';
import 'world/mechanism_simulation.dart';

/// Names the source before opening a stationary control. Device permissions
/// and capture remain owned by the destination page, never by this entry card.
class MechanismStationEntry extends StatelessWidget {
  const MechanismStationEntry({
    super.key,
    required this.view,
    required this.source,
    required this.onNative,
    required this.onTouch,
    this.lesson,
  });

  final MechanismView view;
  final ChannelSource source;
  final VoidCallback onNative;
  final VoidCallback onTouch;
  final MechanismLesson? lesson;

  @override
  Widget build(BuildContext context) {
    final lesson = this.lesson ?? MechanismLesson.forEntity(view.entity);
    final region = source == ChannelSource.regionSeed;
    final unavailableLight =
        !kIsWeb &&
        defaultTargetPlatform == TargetPlatform.iOS &&
        source == ChannelSource.ambientLux;
    final touchOnly = kIsWeb || unavailableLight;
    final (nativeLabel, nativeIcon) = switch (source) {
      ChannelSource.audioLevel ||
      ChannelSource.audioPulse ||
      ChannelSource.pitch => ('Open microphone controls', Icons.mic_none),
      ChannelSource.cameraHue || ChannelSource.cameraLuminance => (
        'Open camera controls',
        Icons.camera_alt_outlined,
      ),
      ChannelSource.proximityRelease => (
        'Open proximity controls',
        Icons.sensors,
      ),
      ChannelSource.pressure => ('Sample air pressure', Icons.compress),
      ChannelSource.regionSeed => (
        'Use device region',
        Icons.location_on_outlined,
      ),
      _ => ('Open sensor controls', Icons.sensors),
    };
    final buttonStyle = TextButton.styleFrom(
      minimumSize: const Size(44, 44),
      padding: const EdgeInsets.symmetric(horizontal: 8),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      foregroundColor: PaperPalette.ink,
      textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 12),
    );
    final primaryStyle = buttonStyle.copyWith(
      backgroundColor: const WidgetStatePropertyAll(PaperPalette.ink),
      foregroundColor: const WidgetStatePropertyAll(PaperPalette.paper),
    );
    final touchLabel = region ? 'Manual seed' : 'Touch controls';

    return SizedBox(
      width: 290,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxHeight: 165),
        child: Material(
          color: PaperPalette.paper.withValues(alpha: .96),
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(10),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    ExcludeSemantics(
                      child: Icon(
                        unavailableLight
                            ? Icons.wb_sunny_outlined
                            : lesson.icon,
                        color: PaperPalette.ink,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        unavailableLight
                            ? 'Light sensing unavailable on this iPhone'
                            : lesson.action,
                        style: const TextStyle(
                          color: PaperPalette.ink,
                          fontSize: 13,
                          height: 1.2,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                if (region || kIsWeb) ...[
                  const SizedBox(height: 4),
                  Text(
                    region
                        ? kIsWeb
                              ? 'Choose a manual seed in this browser.'
                              : 'Device region is optional.'
                        : 'Use touch controls in this browser.',
                    style: const TextStyle(
                      color: PaperPalette.ink,
                      fontSize: 11,
                      height: 1.2,
                    ),
                  ),
                ],
                const SizedBox(height: 6),
                if (region || touchOnly)
                  FilledButton.icon(
                    key: const ValueKey('open-mechanism-control'),
                    style: primaryStyle,
                    onPressed: onTouch,
                    icon: const Icon(Icons.touch_app_outlined, size: 18),
                    label: Text(touchLabel, textAlign: TextAlign.center),
                  )
                else
                  FilledButton.icon(
                    key: const ValueKey('open-native-mechanism-control'),
                    style: primaryStyle,
                    onPressed: onNative,
                    icon: Icon(nativeIcon, size: 18),
                    label: Text(nativeLabel, textAlign: TextAlign.center),
                  ),
                if (region && !touchOnly)
                  TextButton.icon(
                    key: const ValueKey('open-native-mechanism-control'),
                    style: buttonStyle,
                    onPressed: onNative,
                    icon: Icon(nativeIcon, size: 18),
                    label: Text(nativeLabel, textAlign: TextAlign.center),
                  )
                else if (!touchOnly)
                  TextButton.icon(
                    key: const ValueKey('open-mechanism-control'),
                    style: buttonStyle,
                    onPressed: onTouch,
                    icon: const Icon(Icons.touch_app_outlined, size: 18),
                    label: Text(touchLabel, textAlign: TextAlign.center),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
