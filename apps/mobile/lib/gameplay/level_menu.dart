import 'package:flutter/material.dart';

import '../presentation/paper_palette.dart';

enum LevelRecoveryAction { checkpoint, restart }

/// One paper panel for pause, recovery and exit. Content changes in place:
/// there is no outgoing dialog or pause panel left behind a new menu.
class LevelMenuPanel extends StatefulWidget {
  const LevelMenuPanel({
    super.key,
    required this.page,
    required this.title,
    required this.children,
    this.footer,
    this.width = 400,
    this.scrollKey,
  });

  final Object page;
  final String title;
  final List<Widget> children;
  final Widget? footer;
  final double width;
  final Key? scrollKey;

  static const barrierColor = Color(0x1A223C42);

  static final warningStyle = OutlinedButton.styleFrom(
    foregroundColor: PaperPalette.danger,
    side: const BorderSide(color: PaperPalette.danger),
  );

  @override
  State<LevelMenuPanel> createState() => _LevelMenuPanelState();
}

class _LevelMenuPanelState extends State<LevelMenuPanel> {
  final _scroll = ScrollController();

  @override
  void didUpdateWidget(LevelMenuPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.page != widget.page && _scroll.hasClients) _scroll.jumpTo(0);
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
      child: Container(
        width: widget.width,
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: PaperPalette.paper,
          border: Border.all(color: PaperPalette.ink, width: 2),
          boxShadow: const [
            BoxShadow(color: Color(0x33223C42), offset: Offset(6, 6)),
          ],
        ),
        child: Theme(
          data: Theme.of(context).copyWith(
            scrollbarTheme: Theme.of(context).scrollbarTheme
                .copyWith(crossAxisMargin: 4),
            filledButtonTheme: FilledButtonThemeData(
              style: FilledButton.styleFrom(
                backgroundColor: PaperPalette.ink,
                foregroundColor: PaperPalette.paper,
                minimumSize: const Size(0, 44),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
            ),
            outlinedButtonTheme: OutlinedButtonThemeData(
              style: OutlinedButton.styleFrom(
                foregroundColor: PaperPalette.ink,
                side: const BorderSide(color: PaperPalette.ink),
                minimumSize: const Size(0, 44),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
            ),
            textButtonTheme: TextButtonThemeData(
              style: TextButton.styleFrom(
                foregroundColor: PaperPalette.ink,
                minimumSize: const Size(0, 44),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
            ),
          ),
          child: DefaultTextStyle.merge(
            style: const TextStyle(color: PaperPalette.ink),
            textAlign: TextAlign.center,
            child: FocusTraversalGroup(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Flexible(
                    child: Scrollbar(
                      controller: _scroll,
                      thumbVisibility: true,
                      thickness: 4,
                      radius: const Radius.circular(2),
                      scrollbarOrientation: ScrollbarOrientation.right,
                      child: SingleChildScrollView(
                        key: widget.scrollKey,
                        controller: _scroll,
                        // Keep the scrollbar at the paper edge, outside the
                        // reading area and button outlines.
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Semantics(
                              header: true,
                              child: Text(
                                widget.title,
                                style: const TextStyle(
                                  fontSize: 28,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            const SizedBox(height: 4),
                            for (final child in widget.children)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 4),
                                child: child,
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  if (widget.footer != null) ...[
                    const SizedBox(height: 8),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 24),
                      child: widget.footer!,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/// Route-based companion for menus opened outside a running level. The same
/// panel owns typography, button dimensions, scrolling and the paper frame.
class LevelMenuDialog extends StatelessWidget {
  const LevelMenuDialog({
    super.key,
    required this.title,
    required this.children,
    required this.footer,
    this.width = 400,
    this.scrollKey,
  });

  final String title;
  final List<Widget> children;
  final Widget footer;
  final double width;
  final Key? scrollKey;

  @override
  Widget build(BuildContext context) => Dialog(
    insetPadding: EdgeInsets.zero,
    backgroundColor: Colors.transparent,
    elevation: 0,
    child: LevelMenuPanel(
      page: title,
      title: title,
      width: width,
      scrollKey: scrollKey,
      footer: footer,
      children: children,
    ),
  );
}

/// Numbered instructions keep the original briefing text independently
/// readable while sharing spacing and alignment in both guide entry points.
class LevelGuideStep extends StatelessWidget {
  const LevelGuideStep({super.key, required this.number, required this.text});
  final int number;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 6),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '$number.',
          style: const TextStyle(
            color: PaperPalette.moss,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(child: Text(text, textAlign: TextAlign.start)),
      ],
    ),
  );
}
