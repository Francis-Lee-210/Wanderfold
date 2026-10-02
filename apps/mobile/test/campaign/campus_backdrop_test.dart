import 'dart:convert';

import 'package:flutter/painting.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:journalocracy_mobile/gameplay/campus/campus_backdrop.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('phone safe areas retain the composition while painted bleed fills the screen', () async {
    final manifest = jsonDecode(
      await rootBundle.loadString('assets/art/campus-comic/manifest.json'),
    ) as Map;
    final sprites = manifest['sprites'] as Map;
    for (final entry in sprites.entries.where(
      (e) => (e.key as String).startsWith('backdrop-'),
    )) {
      final rect = entry.value['rect'] as List;
      final source = Size(
        (rect[2] as num).toDouble(),
        (rect[3] as num).toDouble(),
      );
      // Panoramas are authored near 19.5:9, rather than thin cropped strips.
      expect(source.aspectRatio, inInclusiveRange(2.1, 2.2), reason: entry.key);
      for (final profile in [
        (const Size(736, 414), EdgeInsets.zero),
        (const Size(844, 390), const EdgeInsets.fromLTRB(47, 0, 47, 21)),
        (const Size(960, 432), const EdgeInsets.fromLTRB(59, 0, 59, 21)),
        (const Size(1008, 432), const EdgeInsets.fromLTRB(59, 0, 59, 21)),
      ]) {
        for (final padding in [EdgeInsets.zero, profile.$2]) {
          final size = profile.$1;
          final viewport = Offset.zero & size;
          final safe = padding.deflateRect(viewport);
          final target = CampusBackdrop.fit(source, viewport, padding);
          expect(
            target.width / target.height,
            closeTo(source.aspectRatio, 1e-9),
          );
          final composition = Rect.fromCenter(
            center: target.center,
            width: target.width * CampusBackdrop.compositionFraction,
            height: target.height * CampusBackdrop.compositionFraction,
          );
          expect(composition.left, greaterThanOrEqualTo(safe.left - 1e-9));
          expect(composition.top, greaterThanOrEqualTo(safe.top - 1e-9));
          expect(composition.right, lessThanOrEqualTo(safe.right + 1e-9));
          expect(composition.bottom, lessThanOrEqualTo(safe.bottom + 1e-9));
          expect(target.left, lessThanOrEqualTo(viewport.left));
          expect(target.top, lessThanOrEqualTo(viewport.top));
          expect(target.right, greaterThanOrEqualTo(viewport.right));
          expect(target.bottom, greaterThanOrEqualTo(viewport.bottom));
          expect(target.isEmpty, isFalse);
        }
      }
    }
  });

  test('camera travel cannot pan a landmark outside its fitted panel', () {
    const source = Size(1844, 853);
    const viewport = Rect.fromLTWH(0, 0, 934, 432);
    const padding = EdgeInsets.fromLTRB(52, 0, 52, 23);
    final initial = CampusBackdrop.fit(source, viewport, padding);
    for (final offset in [const Offset(700, -120), const Offset(4000, 1500)]) {
      expect(
        CampusBackdrop.fit(source, viewport.shift(offset), padding),
        initial.shift(offset),
      );
    }
  });

  test('zero-size layouts have no drawable background', () {
    expect(
      CampusBackdrop.fit(
        Size.zero,
        const Rect.fromLTWH(0, 0, 934, 432),
        EdgeInsets.zero,
      ),
      Rect.zero,
    );
    expect(
      CampusBackdrop.fit(const Size(1844, 853), Rect.zero, EdgeInsets.zero),
      Rect.zero,
    );
  });
}
