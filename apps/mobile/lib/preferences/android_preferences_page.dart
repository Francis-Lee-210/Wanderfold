import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../sensors/sensor_lab_page.dart';
import 'controls_page.dart';
import 'player_preferences.dart';
import 'preferences_controller.dart';

enum _SettingsSection { audio, motion }

class AndroidPreferencesPage extends StatelessWidget {
  const AndroidPreferencesPage({super.key, required this.controller})
    : _section = null;
  const AndroidPreferencesPage._section(this.controller, this._section);
  final _SettingsSection? _section;
  final PreferencesController controller;

  Future<void> _reset(BuildContext context) async {
    final reset = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Restore default settings?'),
        content: const Text(
          'Reset controls, camera, audio and sensor preferences. Levels and playtest results are kept.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Keep settings'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Restore defaults'),
          ),
        ],
      ),
    );
    if (reset == true) await controller.restoreDefaults();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(switch (_section) {
        _SettingsSection.audio => 'Audio and haptics',
        _SettingsSection.motion => 'Motion and sensors',
        null => 'Settings',
      }),
    ),
    body: SafeArea(
      child: ListenableBuilder(
        listenable: controller,
        builder: (context, child) {
          final p = controller.value;
          final enabled = !controller.loading;
          void change(PlayerPreferences value) => controller.update(value);
          Widget column(List<Widget> children) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: children,
          );
          Widget sections(List<Widget> first, List<Widget> second) =>
              LayoutBuilder(
                builder: (context, c) {
                  final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
                  if (c.maxWidth >= 540 * scale) {
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: column(first)),
                        const SizedBox(width: 28),
                        Expanded(child: column(second)),
                      ],
                    );
                  }
                  return column([
                    ...first,
                    const SizedBox(height: 16),
                    ...second,
                  ]);
                },
              );
          void open(_SettingsSection section) =>
              Navigator.of(context).push<void>(
                MaterialPageRoute(
                  builder: (_) =>
                      AndroidPreferencesPage._section(controller, section),
                ),
              );
          Widget entry(
            String title,
            String subtitle,
            IconData icon,
            VoidCallback action,
          ) => Card(
            child: Semantics(
              hint: subtitle,
              child: ListTile(
                leading: Icon(icon),
                title: Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                minVerticalPadding: 8,
                minTileHeight: 64,
                minLeadingWidth: 24,
                horizontalTitleGap: 12,
                trailing: const Icon(Icons.chevron_right),
                onTap: enabled ? action : null,
              ),
            ),
          );
          return LayoutBuilder(
            builder: (context, constraints) => SingleChildScrollView(
              padding: EdgeInsets.all(constraints.maxHeight < 350 ? 12 : 24),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 880),
                  child: column([
                    if (controller.error case final String error) ...[
                      Text(
                        error,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                      TextButton(
                        onPressed: controller.loading || controller.saving
                            ? null
                            : controller.readFailed
                            ? controller.load
                            : controller.retrySave,
                        child: Text(
                          controller.readFailed
                              ? 'Retry loading settings'
                              : 'Retry saving settings',
                        ),
                      ),
                    ],
                    if (_section == null) ...[
                      sections(
                        [
                          entry(
                            'Controls',
                            'Size, opacity and placement',
                            Icons.gamepad_outlined,
                            () => Navigator.of(context).push<void>(
                              MaterialPageRoute(
                                builder: (_) =>
                                    ControlsPage(controller: controller),
                              ),
                            ),
                          ),
                          entry(
                            'Audio and haptics',
                            'Volume, music and feedback',
                            Icons.volume_up_outlined,
                            () => open(_SettingsSection.audio),
                          ),
                        ],
                        [
                          entry(
                            'Motion and sensors',
                            'Camera, sensitivity and calibration',
                            Icons.sensors,
                            () => open(_SettingsSection.motion),
                          ),
                          TextButton(
                            onPressed: enabled && !controller.saving
                                ? () => _reset(context)
                                : null,
                            child: const Text('Restore default settings'),
                          ),
                        ],
                      ),
                    ] else if (_section == _SettingsSection.audio)
                      sections(
                        [
                          Text('Game volume · ${p.volume}%'),
                          Slider(
                            key: const ValueKey('game-volume'),
                            min: 0,
                            max: 100,
                            divisions: 100,
                            value: p.volume.toDouble(),
                            label: '${p.volume}%',
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(
                                      volume: v.round(),
                                    ),
                                  )
                                : null,
                          ),
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Music'),
                            subtitle: const Text(
                              'Background music during play.',
                            ),
                            value: p.music,
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(music: v),
                                  )
                                : null,
                          ),
                        ],
                        [
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Sound effects'),
                            value: p.soundEffects,
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(soundEffects: v),
                                  )
                                : null,
                          ),
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Haptic feedback'),
                            subtitle: const Text(
                              'Uses system touch feedback settings.',
                            ),
                            value: p.haptics,
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(haptics: v),
                                  )
                                : null,
                          ),
                          TextButton(
                            onPressed: enabled && p.haptics
                                ? () => unawaited(
                                    HapticFeedback.lightImpact().catchError(
                                      (Object _) {},
                                    ),
                                  )
                                : null,
                            child: const Text('Try haptic feedback'),
                          ),
                        ],
                      )
                    else
                      sections(
                        [
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Reduce camera and Home motion'),
                            subtitle: const Text(
                              'A steadier camera and Home background. Also respects System Reduce Motion.',
                            ),
                            value: p.reducedMotion,
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(reducedMotion: v),
                                  )
                                : null,
                          ),
                        ],
                        [
                          Text(
                            'Tilt and rotation sensitivity · ${p.motionSensitivity}%',
                          ),
                          Slider(
                            key: const ValueKey('motion-sensitivity'),
                            min: 50,
                            max: 200,
                            divisions: 6,
                            value: p.motionSensitivity.toDouble(),
                            label: '${p.motionSensitivity}%',
                            onChanged: enabled
                                ? (v) => change(
                                    controller.value.copyWith(
                                      motionSensitivity: v.round(),
                                    ),
                                  )
                                : null,
                          ),
                          const Text(
                            'Higher sensitivity needs less tilt or rotation.',
                          ),
                          const Text(
                            'Stand on a gold mark in your normal grip. Pause and resume to recenter. Use Recalibrate in the microphone hint for sound.',
                          ),
                          OutlinedButton.icon(
                            onPressed: enabled
                                ? () => Navigator.of(context).push(
                                    MaterialPageRoute<void>(
                                      builder: (_) => SensorLabPage(
                                        motionSensitivity: p.motionSensitivity,
                                      ),
                                    ),
                                  )
                                : null,
                            icon: const Icon(Icons.sensors),
                            label: const Text('Device status and calibration'),
                          ),
                        ],
                      ),
                    const SizedBox(height: 8),
                    Text(
                      controller.loading
                          ? 'Loading settings…'
                          : controller.saving
                          ? 'Saving settings…'
                          : controller.dirty
                          ? 'Changes are active on this device.'
                          : controller.hasWritten
                          ? 'Saved on this device.'
                          : 'Settings ready.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ]),
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}
