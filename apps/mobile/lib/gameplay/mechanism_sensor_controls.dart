import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'input/gameplay_sensor_input.dart';
import 'mechanism_lesson.dart';
import 'world/mechanism_simulation.dart';

/// Live sensor controls. The level owns capture and all input changes.
class MechanismSensorControls extends StatelessWidget {
  const MechanismSensorControls({
    super.key,
    required this.view,
    required this.source,
    required this.sensor,
    required this.onNative,
    required this.onStop,
    required this.onTouchControls,
    this.choices = const {},
    this.onSelect,
  });

  final MechanismView view;
  final ChannelSource source;
  final GameplaySensorInput sensor;
  final VoidCallback onNative;
  final VoidCallback onStop;
  final VoidCallback onTouchControls;
  final Map<String, String> choices;
  final ValueChanged<String>? onSelect;

  @override
  Widget build(BuildContext context) {
    final lesson = MechanismLesson.forEntity(view.entity);
    final (inputName, restartAction, inputIcon) = switch (source) {
      ChannelSource.tiltX ||
      ChannelSource.tiltY => ('tilt', 'Recenter', Icons.screen_rotation),
      ChannelSource.heading => ('compass', 'Restart', Icons.explore_outlined),
      ChannelSource.relativeRotation => (
        'rotation',
        'Recenter',
        Icons.screen_rotation,
      ),
      ChannelSource.stability => ('balance', 'Recenter', Icons.balance),
      ChannelSource.audioLevel ||
      ChannelSource.audioPulse ||
      ChannelSource.pitch => ('microphone', 'Restart', Icons.mic_none),
      _ => throw ArgumentError.value(
        source,
        'source',
        'Expected a live sensor input',
      ),
    };
    final nativeLabel =
        '${sensor.selected ? restartAction : 'Use'} ${GameplaySensorInput.isMicrophone(source) ? '' : 'phone '}$inputName';
    final buttonStyle = TextButton.styleFrom(
      minimumSize: const Size(44, 44),
      foregroundColor: PaperPalette.ink,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 12),
    );

    return SizedBox(
      width: 290,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: choices.length > 1 ? 220 : 165),
        child: Material(
          color: PaperPalette.paper.withValues(alpha: .96),
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          // Large text remains readable and all actions stay reachable when
          // the landscape viewport cannot accommodate the expanded content.
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (choices.length > 1)
                TextButton.icon(
                  key: const ValueKey('choose-mechanism'),
                  style: buttonStyle,
                  onPressed: () {
                    final ids = choices.keys.toList();
                    onSelect?.call(
                      ids[(ids.indexOf(view.entity.id) + 1) % ids.length],
                    );
                  },
                  icon: const Icon(Icons.swap_horiz, size: 18),
                  label: Text(
                    'Control: ${choices[view.entity.id]}',
                    semanticsLabel:
                        'Control: ${choices[view.entity.id]}. Next mechanism.',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              Flexible(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(10),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          ExcludeSemantics(
                            child: Icon(
                              lesson.icon,
                              color: PaperPalette.ink,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              lesson.action,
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
                      const SizedBox(height: 4),
                      if (!kIsWeb)
                        Semantics(
                          liveRegion: true,
                          child: Text(
                            sensor.selected || sensor.busy || sensor.failed
                                ? sensor.status
                                : '${GameplaySensorInput.isMicrophone(source) ? 'Microphone' : 'Phone $inputName'} stopped',
                            style: const TextStyle(
                              color: PaperPalette.ink,
                              fontSize: 11,
                              height: 1.2,
                            ),
                          ),
                        ),
                      const SizedBox(height: 4),
                      if (!kIsWeb)
                        Row(
                          children: [
                            Expanded(
                              child: FilledButton.icon(
                                key: const ValueKey('use-phone-motion'),
                                style: buttonStyle.copyWith(
                                  backgroundColor:
                                      WidgetStateProperty.resolveWith(
                                        (states) =>
                                            states.contains(
                                              WidgetState.disabled,
                                            )
                                            ? PaperPalette.ink.withValues(
                                                alpha: .12,
                                              )
                                            : PaperPalette.ink,
                                      ),
                                  foregroundColor:
                                      WidgetStateProperty.resolveWith(
                                        (states) =>
                                            states.contains(
                                              WidgetState.disabled,
                                            )
                                            ? PaperPalette.ink.withValues(
                                                alpha: .55,
                                              )
                                            : PaperPalette.paper,
                                      ),
                                ),
                                onPressed: sensor.busy ? null : onNative,
                                icon: sensor.busy
                                    ? const SizedBox.square(
                                        dimension: 16,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                          color: PaperPalette.ink,
                                        ),
                                      )
                                    : Icon(inputIcon, size: 18),
                                label: Text(
                                  nativeLabel,
                                  textAlign: TextAlign.center,
                                ),
                              ),
                            ),
                            const SizedBox(width: 4),
                            TextButton(
                              style: buttonStyle,
                              onPressed: sensor.selected || sensor.busy
                                  ? onStop
                                  : null,
                              child: Text(
                                'Stop',
                                semanticsLabel: 'Stop phone $inputName',
                              ),
                            ),
                          ],
                        ),
                      TextButton.icon(
                        key: const ValueKey('open-mechanism-control'),
                        style: buttonStyle,
                        onPressed: onTouchControls,
                        icon: const Icon(Icons.touch_app_outlined, size: 18),
                        label: const Text('Touch controls'),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
