import 'package:flutter/material.dart';

import 'story_playback_controller.dart';

/// A full page is always contained. A focused shot is separately illustrated
/// scenery; no enlargement of a narrow comic crop is used as the final frame.
class StoryPagePainter extends CustomPainter {
  StoryPagePainter(this.controller) : super(repaint: controller);
  final StoryPlaybackController controller;

  static Rect contained(Size image, Rect viewport) {
    final fitted = applyBoxFit(
      BoxFit.contain,
      image,
      viewport.size,
    ).destination;
    return Alignment.center.inscribe(fitted, viewport);
  }

  /// The largest crop at this viewport ratio that contains authored essentials.
  static Rect shotSource(Size image, double ratio, Rect essential) {
    final full = Offset.zero & image;
    final crop = Alignment.center.inscribe(
      applyBoxFit(BoxFit.cover, image, Size(ratio, 1)).source,
      full,
    );
    final required = Rect.fromLTWH(
      essential.left * image.width,
      essential.top * image.height,
      essential.width * image.width,
      essential.height * image.height,
    );
    if (required.width > crop.width + .01 ||
        required.height > crop.height + .01) {
      return full;
    }
    final left = crop.left.clamp(
      (required.right - crop.width).clamp(0, image.width - crop.width),
      required.left.clamp(0, image.width - crop.width),
    );
    final top = crop.top.clamp(
      (required.bottom - crop.height).clamp(0, image.height - crop.height),
      required.top.clamp(0, image.height - crop.height),
    );
    return Rect.fromLTWH(
      left.toDouble(),
      top.toDouble(),
      crop.width,
      crop.height,
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    final c = controller;
    final page = c.pageImage;
    if (page == null) return;
    final viewport = Offset.zero & size;
    canvas.save();
    canvas.clipRect(viewport);
    final imageSize = Size(page.width.toDouble(), page.height.toDouble());
    final full = Offset.zero & imageSize;
    final target = contained(imageSize, viewport);
    final panel = c.panel;
    final transition = c.transition;
    var destination = target;
    if (panel != null && !c.reducedMotion) {
      final focus = Rect.fromLTWH(
        target.left + panel.focus.left * target.width,
        target.top + panel.focus.top * target.height,
        panel.focus.width * target.width,
        panel.focus.height * target.height,
      );
      final zoom = (size.width / focus.width).clamp(
        1.0,
        size.height / focus.height < 1 ? 1.0 : size.height / focus.height,
      );
      final centered = Rect.fromLTWH(
        size.width / 2 + (target.left - focus.center.dx) * zoom,
        size.height / 2 + (target.top - focus.center.dy) * zoom,
        target.width * zoom,
        target.height * zoom,
      );
      destination = Rect.lerp(
        target,
        centered,
        Curves.easeInOut.transform((transition * 1.6).clamp(0, 1)),
      )!;
    }
    canvas.drawImageRect(
      page,
      full,
      destination,
      Paint()..filterQuality = FilterQuality.medium,
    );
    if (panel != null && c.panelImage != null) {
      final shot = c.panelImage!;
      final shotSize = Size(shot.width.toDouble(), shot.height.toDouble());
      final source = shotSource(
        shotSize,
        size.width / size.height,
        panel.essential,
      );
      final alpha = c.reducedMotion
          ? 1.0
          : ((transition - .4) / .6).clamp(0.0, 1.0);
      // A malformed future art revision cannot crop essential story content.
      // Production validation rejects this contained fallback at phone ratios.
      final output = contained(source.size, viewport);
      canvas.drawRect(
        viewport,
        Paint()..color = const Color(0xffeee4cf).withValues(alpha: alpha),
      );
      canvas.drawImageRect(
        shot,
        source,
        output,
        Paint()
          ..color = Colors.white.withValues(alpha: alpha)
          ..filterQuality = FilterQuality.medium,
      );
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant StoryPagePainter oldDelegate) =>
      oldDelegate.controller != controller;
}
