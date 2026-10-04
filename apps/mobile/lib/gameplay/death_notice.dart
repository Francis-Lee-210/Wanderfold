import 'package:flutter/material.dart';

import 'scene_readability.dart';

/// The reading dwell outlasts the short respawn animation. It never changes
/// collision, attempts, checkpoint recovery or the fixed-step respawn timer.
class DeathNotice extends StatefulWidget {
  const DeathNotice({
    super.key,
    required this.deaths,
    required this.active,
    required this.color,
  });
  final int deaths;
  final bool active;
  final Color color;
  @override
  State<DeathNotice> createState() => _DeathNoticeState();
}

class _DeathNoticeState extends State<DeathNotice>
    with SingleTickerProviderStateMixin {
  late final _time = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1600),
  );
  @override
  void didUpdateWidget(DeathNotice oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.deaths > oldWidget.deaths) _time.forward(from: 0);
    if (widget.deaths < oldWidget.deaths) _time.reset();
  }

  @override
  void dispose() {
    _time.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: AnimatedBuilder(
      animation: _time,
      builder: (context, _) {
        if (!widget.active || !_time.isAnimating) {
          return const SizedBox.shrink();
        }
        final t = _time.value;
        final opacity = t < .1
            ? t / .1
            : t < .8
            ? 1.0
            : (1 - t) / .2;
        return Center(
          child: Opacity(
            opacity: opacity.clamp(0, 1),
            child: Semantics(
              liveRegion: true,
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: SceneText(
                    'Another fold. Try again.',
                    color: widget.color,
                    size: 24,
                  ),
                ),
              ),
            ),
          ),
        );
      },
    ),
  );
}
