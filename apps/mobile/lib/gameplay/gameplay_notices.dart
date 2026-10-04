import 'package:flutter/material.dart';

import '../presentation/platform_layout.dart';

/// Keeps Android's saved notice beside the instruction, without shifting the
/// instruction into the playfield. iOS retains its original stacked notices.
class GameplayNotices extends StatelessWidget {
  const GameplayNotices({
    super.key,
    required this.checkpointVisible,
    required this.checkpointRevision,
    this.hint,
  });

  final bool checkpointVisible;
  final int checkpointRevision;
  final Widget? hint;

  @override
  Widget build(BuildContext context) {
    final android = adaptiveAndroidMenus;
    final notice = IgnorePointer(
      child: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        switchInCurve: Curves.easeOut,
        switchOutCurve: Curves.easeIn,
        child: checkpointVisible
            ? Padding(
                key: ValueKey(checkpointRevision),
                padding: EdgeInsets.only(
                  top: android ? 6 : 10,
                  bottom: android ? 0 : 8,
                ),
                child: Semantics(
                  liveRegion: true,
                  child: Text(
                    'Checkpoint saved',
                    textAlign: android ? TextAlign.left : TextAlign.center,
                    maxLines: android ? 2 : 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: android ? 12 : 16,
                      height: 1.25,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              )
            : const SizedBox.shrink(),
      ),
    );
    if (android) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Align(alignment: Alignment.topLeft, child: notice),
          ),
          if (hint != null) ...[
            const SizedBox(width: 8),
            Flexible(
              flex: 2,
              child: Align(alignment: Alignment.topRight, child: hint!),
            ),
          ],
        ],
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        notice,
        if (hint != null) Align(alignment: Alignment.topRight, child: hint!),
      ],
    );
  }
}
