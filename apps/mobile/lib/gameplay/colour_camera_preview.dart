import 'dart:math' as math;

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Displays the existing capture texture; it never opens or owns a camera.
class ColourCameraPreview extends StatelessWidget {
  const ColourCameraPreview({super.key, required this.preview});

  final ValueListenable<CameraController?> preview;
  static const diameter = 72.0;

  @override
  Widget build(
    BuildContext context,
  ) => ValueListenableBuilder<CameraController?>(
    valueListenable: preview,
    builder: (context, camera, _) {
      if (camera == null) return const SizedBox.shrink();
      return ValueListenableBuilder<CameraValue>(
        valueListenable: camera,
        builder: (context, value, _) {
          if (!value.isInitialized || value.hasError) {
            return const SizedBox.shrink();
          }
          // Match CameraPreview's orientation before cropping, without
          // stretching its pixels. The central half-frame is the sampled ROI.
          final orientation =
              value.previewPauseOrientation ??
              value.lockedCaptureOrientation ??
              value.deviceOrientation;
          final landscape =
              orientation == DeviceOrientation.landscapeLeft ||
              orientation == DeviceOrientation.landscapeRight;
          final aspect = landscape ? value.aspectRatio : 1 / value.aspectRatio;
          return IgnorePointer(
            child: Semantics(
              label:
                  'Live camera preview. Match the colour inside the white box.',
              image: true,
              child: ClipOval(
                child: SizedBox.square(
                  dimension: diameter,
                  child: FittedBox(
                    fit: BoxFit.cover,
                    child: SizedBox(
                      width: diameter * math.max(1, aspect),
                      height: diameter * math.max(1, 1 / aspect),
                      child: CameraPreview(
                        camera,
                        child: Center(
                          child: FractionallySizedBox(
                            widthFactor: .5,
                            heightFactor: .5,
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                border: Border.all(
                                  color: Colors.white,
                                  width: 1,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      );
    },
  );
}
