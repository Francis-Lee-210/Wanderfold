import 'package:flutter/foundation.dart';

/// The Android playtest follow-up leaves the verified iOS presentation intact.
/// Within Android, layout depends on constraints and text scale, never a model.
bool get adaptiveAndroidMenus =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.android;
