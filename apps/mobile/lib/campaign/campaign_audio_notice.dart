import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// A short, foreground-only recommendation before each official journey entry.
class CampaignAudioNotice extends StatefulWidget {
  const CampaignAudioNotice({super.key});

  static const message =
      'Turn on sound or wear headphones for the best experience.';
  static const duration = Duration(seconds: 2);

  @override
  State<CampaignAudioNotice> createState() => _CampaignAudioNoticeState();
}

class _CampaignAudioNoticeState extends State<CampaignAudioNotice>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final _countdown =
      AnimationController(
        vsync: this,
        duration: CampaignAudioNotice.duration,
        animationBehavior: AnimationBehavior.preserve,
      )..addStatusListener((status) {
        if (status == AnimationStatus.completed && _visible) {
          Navigator.of(context).pop(true);
        }
      });

  bool get _visible =>
      mounted &&
      ModalRoute.of(context)?.isCurrent == true &&
      (WidgetsBinding.instance.lifecycleState == null ||
          WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    WidgetsBinding.instance.addPostFrameCallback((_) => _syncCountdown());
  }

  void _syncCountdown() {
    if (!mounted) return;
    if (_visible) {
      _countdown.forward();
    } else {
      _countdown.stop();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) => _syncCountdown();

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _countdown.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    body: Focus(
      autofocus: true,
      onKeyEvent: (_, event) {
        if (event is KeyDownEvent &&
            event.logicalKey == LogicalKeyboardKey.escape) {
          Navigator.of(context).pop(false);
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      },
      child: Center(
        child: Padding(
          // Symmetric safe margins keep the notice at the screen's centre even
          // when a landscape camera cutout occupies only one side.
          padding: EdgeInsets.symmetric(
            horizontal:
                24 +
                math.max(
                  MediaQuery.paddingOf(context).left,
                  MediaQuery.paddingOf(context).right,
                ),
            vertical:
                24 +
                math.max(
                  MediaQuery.paddingOf(context).top,
                  MediaQuery.paddingOf(context).bottom,
                ),
          ),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: Semantics(
              liveRegion: true,
              child: const FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.headphones, color: Colors.white, size: 24),
                    SizedBox(width: 12),
                    Text(
                      CampaignAudioNotice.message,
                      maxLines: 1,
                      softWrap: false,
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
