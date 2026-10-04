import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';
import '../presentation/platform_layout.dart';
import 'scene_readability.dart';

/// The player's only sensor surface. Permission/retry actions reuse the hint;
/// selecting between overlapping mechanisms does not expose author input tools.
class SensorGameplayHint extends StatelessWidget {
  const SensorGameplayHint({
    super.key,
    required this.text,
    required this.icon,
    this.onTap,
    this.choices = const {},
    this.selectedId,
    this.onSelect,
    this.showRecalibrate = false,
    this.onRecalibrate,
    this.action,
  });

  final String text;
  final IconData icon;
  final VoidCallback? onTap;
  final Map<String, String> choices;
  final String? selectedId;
  final ValueChanged<String>? onSelect;
  final bool showRecalibrate;
  final VoidCallback? onRecalibrate;
  final Widget? action;

  @override
  Widget build(BuildContext context) =>
      adaptiveAndroidMenus ? _androidHint(context) : _classicHint(context);

  Widget _androidHint(BuildContext context) {
    final available =
        MediaQuery.sizeOf(context).width -
        MediaQuery.viewPaddingOf(context).horizontal -
        24;
    final label = conciseGameplayText(text);
    return ConstrainedBox(
      constraints: BoxConstraints(maxWidth: available.clamp(0, 320)),
      child: Material(
        color: PaperPalette.light.withValues(alpha: .94),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        clipBehavior: Clip.antiAlias,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            // The explicit action already says what to do (e.g. Use platform).
            // Avoid repeating its status beside it on a short phone screen.
            if (action != null)
              Flexible(child: action!)
            else
              Flexible(
                child: Tooltip(
                  message: label,
                  excludeFromSemantics: true,
                  child: InkWell(
                    onTap: onTap,
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        minHeight: onTap == null ? 32 : 48,
                        minWidth: onTap == null ? 0 : 48,
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(icon, color: PaperPalette.ink, size: 18),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                label,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                // Full text remains available to screen readers
                                // and through the long-press tooltip at large scale.
                                semanticsLabel: label,
                                style: const TextStyle(
                                  color: PaperPalette.ink,
                                  fontSize: 12,
                                  height: 1.15,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            if (showRecalibrate && action == null)
              IconButton(
                key: const ValueKey('recalibrate-microphone'),
                tooltip: 'Recalibrate microphone',
                onPressed: onRecalibrate,
                constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                iconSize: 18,
                color: PaperPalette.ink,
                icon: const Icon(Icons.refresh),
              ),
            if (choices.length > 1)
              PopupMenuButton<String>(
                key: const ValueKey('choose-mechanism'),
                tooltip: 'Choose mechanism',
                initialValue: selectedId,
                onSelected: onSelect,
                icon: const Icon(
                  Icons.swap_horiz,
                  color: PaperPalette.ink,
                  size: 18,
                ),
                color: PaperPalette.paper,
                itemBuilder: (_) => [
                  for (final choice in choices.entries)
                    PopupMenuItem(value: choice.key, child: Text(choice.value)),
                ],
              ),
          ],
        ),
      ),
    );
  }

  Widget _classicHint(BuildContext context) => ConstrainedBox(
    constraints: BoxConstraints(
      maxWidth:
          (MediaQuery.sizeOf(context).width -
                  MediaQuery.viewPaddingOf(context).horizontal -
                  24)
              .clamp(0, 360),
    ),
    child: Material(
      color: PaperPalette.light,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      clipBehavior: Clip.antiAlias,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final stacked =
              (action != null || showRecalibrate) &&
              (constraints.maxWidth < 320 ||
                  MediaQuery.textScalerOf(context).scale(13) > 18);
          final recalibrate = TextButton.icon(
            key: const ValueKey('recalibrate-microphone'),
            onPressed: onRecalibrate,
            style: TextButton.styleFrom(
              foregroundColor: PaperPalette.ink,
              minimumSize: const Size(48, 48),
              padding: const EdgeInsets.symmetric(horizontal: 8),
            ),
            icon: const Icon(Icons.refresh, size: 18),
            label: const Text('Recalibrate'),
          );
          final trailingAction = action ?? recalibrate;
          final status = Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(
                child: InkWell(
                  onTap: onTap,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(icon, color: PaperPalette.ink, size: 22),
                        const SizedBox(width: 9),
                        Flexible(
                          child: Text(
                            conciseGameplayText(text),
                            // Usually one line. Allow accessible text to wrap
                            // instead of hiding the action behind an ellipsis.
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
                  ),
                ),
              ),
              if ((action != null || showRecalibrate) && !stacked)
                trailingAction,
              if (choices.length > 1)
                PopupMenuButton<String>(
                  key: const ValueKey('choose-mechanism'),
                  tooltip: 'Choose mechanism',
                  initialValue: selectedId,
                  onSelected: onSelect,
                  icon: const Icon(
                    Icons.swap_horiz,
                    color: PaperPalette.ink,
                    size: 22,
                  ),
                  color: PaperPalette.paper,
                  itemBuilder: (_) => [
                    for (final choice in choices.entries)
                      PopupMenuItem(
                        value: choice.key,
                        child: Text(choice.value),
                      ),
                  ],
                ),
            ],
          );
          return stacked
              ? Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [status, trailingAction],
                )
              : status;
        },
      ),
    ),
  );
}
