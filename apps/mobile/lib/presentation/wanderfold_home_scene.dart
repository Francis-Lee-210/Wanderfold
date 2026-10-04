import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../gameplay/glowworm/gouache_assets.dart';
import 'home_motion.dart';
import 'paper_palette.dart';

class HomeEntry {
  const HomeEntry(this.label, this.icon, this.open);
  final String label;
  final IconData icon;
  final VoidCallback open;
}

class WanderfoldHomeScene extends StatefulWidget {
  const WanderfoldHomeScene({
    super.key,
    required this.entries,
    this.motion,
    this.notice,
  });
  final List<HomeEntry> entries;
  final HomeMotionController? motion;
  final Widget? notice;
  @override
  State<WanderfoldHomeScene> createState() => _WanderfoldHomeSceneState();
}

class _WanderfoldHomeSceneState extends State<WanderfoldHomeScene> {
  GouacheAssets? _hero;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final assets = await GouacheAssets.load(assetIds: {'hero-atlas-v1'});
      if (!mounted) {
        assets.dispose();
        return;
      }
      setState(() => _hero = assets);
    } catch (_) {
      /* The painting and navigation remain usable. */
    }
  }

  @override
  void dispose() {
    _hero?.dispose();
    super.dispose();
  }

  Widget _art(BuildContext context, Offset motion) => LayoutBuilder(
    builder: (context, c) => ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          Transform.translate(
            offset: motion * 5,
            child: Transform.scale(
              scale: 1.035,
              child: Image.asset(
                'assets/art/wanderfold/home-background-v1.png',
                fit: BoxFit.cover,
              ),
            ),
          ),
          if (_hero != null)
            Transform.translate(
              offset: motion * 13,
              child: CustomPaint(painter: HomeTravellerPainter(_hero!)),
            ),
        ],
      ),
    ),
  );
  @override
  Widget build(BuildContext context) => Scaffold(
    body: Stack(
      children: [
        Positioned.fill(
          child: ExcludeSemantics(
            child: IgnorePointer(
              child: widget.motion == null
                  ? _art(context, Offset.zero)
                  : AnimatedBuilder(
                      animation: widget.motion!,
                      builder: (context, _) =>
                          _art(context, widget.motion!.offset),
                    ),
            ),
          ),
        ),
        SafeArea(
          child: LayoutBuilder(
            builder: (context, c) {
              final large = MediaQuery.textScalerOf(context).scale(16) > 24;
              final width = math.min(500.0, c.maxWidth * (large ? .64 : .48));
              final compact = c.maxHeight < 330;
              final titleHeight = (c.maxHeight * (large ? .15 : .2)).clamp(
                40.0,
                76.0,
              );
              return Align(
                alignment: Alignment.centerRight,
                child: SizedBox(
                  width: width,
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(
                      8,
                      compact ? 6 : 16,
                      18,
                      compact ? 6 : 16,
                    ),
                    child: Column(
                      children: [
                        SizedBox(
                          height: titleHeight,
                          child: const WanderfoldWordmark(),
                        ),
                        if (!compact && !large)
                          const Padding(
                            padding: EdgeInsets.only(bottom: 8),
                            child: Text(
                              'A little traveller. A borrowed light.',
                              style: TextStyle(
                                color: PaperPalette.ink,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        for (final entry in widget.entries)
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 2),
                              child: BotanicalMenuButton(
                                label:
                                    large &&
                                        entry.label == 'Play Official Levels'
                                    ? 'Play'
                                    : entry.label,
                                semanticLabel: entry.label,
                                icon: entry.icon,
                                onPressed: entry.open,
                              ),
                            ),
                          ),
                        if (widget.notice != null)
                          SizedBox(height: 44, child: widget.notice!),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    ),
  );
}

class HomeTravellerPainter extends CustomPainter {
  HomeTravellerPainter(this.assets) : super(repaint: assets);
  final GouacheAssets assets;
  @override
  void paint(Canvas canvas, Size size) {
    // Cover-fit uses the same mapping as the approved landscape plate. The
    // feet stay anchored to the original grassy ledge, with a separate depth.
    final scale = math.max(size.width / 1672, size.height / 941);
    final origin = Offset(
      (size.width - 1672 * scale) / 2,
      (size.height - 941 * scale) / 2,
    );
    final h = 178 * scale;
    final w = h * 168 / 291;
    final foot = origin + Offset(485, 713) * scale;
    assets.draw(
      canvas,
      'hero-0',
      Rect.fromLTWH(foot.dx - w / 2, foot.dy - h, w, h),
    );
  }

  @override
  bool shouldRepaint(HomeTravellerPainter oldDelegate) =>
      oldDelegate.assets != assets;
}

class WanderfoldWordmark extends StatelessWidget {
  const WanderfoldWordmark({super.key});
  Widget _letters(String text) => Stack(
    children: [
      Text(
        text,
        textScaler: TextScaler.noScaling,
        style: TextStyle(
          fontFamily: 'Georgia',
          fontFamilyFallback: ['serif'],
          fontSize: 72,
          fontWeight: FontWeight.bold,
          height: 1.1,
          foreground: Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 4
            ..color = const Color(0xfff4ead0),
        ),
      ),
      Text(
        text,
        textScaler: TextScaler.noScaling,
        style: const TextStyle(
          fontFamily: 'Georgia',
          fontFamilyFallback: ['serif'],
          fontSize: 72,
          fontWeight: FontWeight.bold,
          height: 1.1,
          color: Color(0xff274e4a),
        ),
      ),
    ],
  );
  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Wanderfold',
    header: true,
    child: ExcludeSemantics(
      child: FittedBox(
        fit: BoxFit.contain,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _letters('Wanderf'),
            const SizedBox(
              width: 43,
              height: 80,
              child: CustomPaint(painter: _WordmarkOrb()),
            ),
            _letters('ld'),
          ],
        ),
      ),
    ),
  );
}

class _WordmarkOrb extends CustomPainter {
  const _WordmarkOrb();
  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height * .58);
    canvas.drawCircle(
      center,
      31,
      Paint()
        ..shader = RadialGradient(
          colors: [
            const Color(0xcc65f7eb),
            const Color(0x6665f7eb),
            const Color(0x0065f7eb),
          ],
        ).createShader(Rect.fromCircle(center: center, radius: 31)),
    );
    canvas.drawCircle(center, 19, Paint()..color = const Color(0xff20565b));
    canvas.drawCircle(
      center,
      16,
      Paint()
        ..shader = const RadialGradient(
          center: Alignment(-.3, -.4),
          colors: [Color(0xffffffef), Color(0xffbafcef), Color(0xff339c9c)],
          stops: [0, .4, 1],
        ).createShader(Rect.fromCircle(center: center, radius: 16)),
    );
    canvas.drawCircle(
      center - const Offset(5, 6),
      4,
      Paint()..color = const Color(0xffffffef),
    );
  }

  @override
  bool shouldRepaint(_WordmarkOrb oldDelegate) => false;
}

class BotanicalMenuButton extends StatefulWidget {
  const BotanicalMenuButton({
    super.key,
    required this.label,
    required this.semanticLabel,
    required this.icon,
    required this.onPressed,
  });
  final String label, semanticLabel;
  final IconData icon;
  final VoidCallback? onPressed;
  @override
  State<BotanicalMenuButton> createState() => _BotanicalMenuButtonState();
}

class _BotanicalMenuButtonState extends State<BotanicalMenuButton> {
  bool _focused = false, _pressed = false;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: widget.semanticLabel,
    enabled: widget.onPressed != null,
    child: Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: widget.onPressed,
        onFocusChange: (v) => setState(() => _focused = v),
        onHighlightChanged: (v) => setState(() => _pressed = v),
        borderRadius: BorderRadius.circular(16),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: _focused
                ? Border.all(color: PaperPalette.ink, width: 2)
                : null,
          ),
          child: Opacity(
            opacity: widget.onPressed == null
                ? .45
                : _pressed
                ? .78
                : 1,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Image.asset(
                  'assets/art/wanderfold/menu-frame-v1.png',
                  fit: BoxFit.fill,
                ),
                Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 28,
                      vertical: 2,
                    ),
                    child: ExcludeSemantics(
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(widget.icon, size: 22, color: PaperPalette.ink),
                          const SizedBox(width: 10),
                          Flexible(
                            child: Text(
                              widget.label,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 18,
                                height: 1.1,
                                color: PaperPalette.ink,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
