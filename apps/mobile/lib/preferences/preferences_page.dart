import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../sensors/sensor_lab_page.dart';
import '../presentation/platform_layout.dart';
import 'android_preferences_page.dart';
import 'controls_page.dart';
import 'player_preferences.dart';
import 'preferences_controller.dart';

class PreferencesPage extends StatelessWidget {
  const PreferencesPage({super.key, required this.controller});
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
  Widget build(BuildContext context) => adaptiveAndroidMenus
      ? AndroidPreferencesPage(controller: controller)
      : _classicSettings(context);

  Widget _classicSettings(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Settings')),
    body: SafeArea(
      child: ListenableBuilder(
        listenable: controller,
        builder: (context, child) {
          final p = controller.value;
          final enabled = !controller.loading;
          void change(PlayerPreferences value) => controller.update(value);
          return SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 680),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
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
                    ),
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
                    const SizedBox(height: 16),
                    ListTile(
                      title: const Text('Controls'),
                      subtitle: const Text(
                        'Adjust joystick and action size, opacity, placement and handedness.',
                      ),
                      leading: const Icon(Icons.gamepad_outlined),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: enabled
                          ? () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    ControlsPage(controller: controller),
                              ),
                            )
                          : null,
                    ),
                    const Divider(height: 32),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Reduce camera and Home motion'),
                      subtitle: const Text(
                        'Remove speed-based look-ahead and allow more movement before the camera follows. System Reduce Motion also enables this.',
                      ),
                      value: p.reducedMotion,
                      onChanged: enabled
                          ? (v) => change(
                              controller.value.copyWith(reducedMotion: v),
                            )
                          : null,
                    ),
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
                              controller.value.copyWith(volume: v.round()),
                            )
                          : null,
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Music'),
                      subtitle: const Text(
                        'Soft background music during play. All game audio stops at sensor stations.',
                      ),
                      value: p.music,
                      onChanged: enabled
                          ? (v) => change(controller.value.copyWith(music: v))
                          : null,
                    ),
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
                        'Brief feedback at checkpoints, completion and falls, when supported by your device.',
                      ),
                      value: p.haptics,
                      onChanged: enabled
                          ? (v) => change(controller.value.copyWith(haptics: v))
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
                    const Divider(height: 32),
                    Text(
                      'Find a comfortable gesture',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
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
                      'Higher sensitivity needs less motion. Applies to tilt and relative rotation; compass, sound, light, touch controls and recorded replays keep their original scale.',
                    ),
                    const Text(
                      'Stand on the gold mark with your normal playing grip. Use Recalibrate in the microphone hint to measure a new quiet baseline. For other sensors, pause and resume to recenter. Sensor calibration is temporary and is never stored as a setting.',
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
                    const SizedBox(height: 20),
                    TextButton(
                      onPressed: enabled && !controller.saving
                          ? () => _reset(context)
                          : null,
                      child: const Text('Restore default settings'),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}
