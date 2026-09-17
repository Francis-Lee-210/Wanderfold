import 'dart:math' as math;
import 'dart:typed_data';

import 'package:zxing2/qrcode.dart';

import 'protocol.dart';

/// A copied luminance frame, independent of camera buffers and Flutter widgets.
class QrFrame {
  QrFrame(this.width, this.height, this.luminance) {
    if (width < 1 ||
        height < 1 ||
        width > 640 ||
        height > 640 ||
        luminance.length != width * height) {
      throw const FormatException('Unsupported QR frame dimensions.');
    }
  }
  final int width, height;
  final Uint8List luminance;
}

/// YUV/NV21 uses the first (Y) plane; BGRA uses its four-byte pixels. Row
/// padding is respected. Sampling bounds work to at most 640 pixels per side.
QrFrame qrLuminance({
  required int width,
  required int height,
  required Uint8List bytes,
  required int rowStride,
  required int pixelStride,
  required bool bgra,
}) {
  final channels = bgra ? 4 : 1;
  if (width < 1 ||
      height < 1 ||
      width > 4096 ||
      height > 4096 ||
      pixelStride != channels ||
      rowStride > 32768 ||
      rowStride < width * pixelStride ||
      bytes.length < (height - 1) * rowStride + width * pixelStride) {
    throw const FormatException('Unsupported QR camera plane.');
  }
  final scale = math.max(1, (math.max(width, height) / 640).ceil());
  final w = (width + scale - 1) ~/ scale;
  final h = (height + scale - 1) ~/ scale;
  final pixels = Uint8List(w * h);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final offset = y * scale * rowStride + x * scale * pixelStride;
      pixels[y * w + x] = bgra
          ? (77 * bytes[offset + 2] +
                    150 * bytes[offset + 1] +
                    29 * bytes[offset]) >>
                8
          : bytes[offset];
    }
  }
  return QrFrame(w, h, pixels);
}

enum QrReadKind { notFound, unrelated, playtest }

class QrRead {
  const QrRead(this.kind, [this.credential]);
  final QrReadKind kind;
  final String? credential;
}

/// Decodes actual image pixels. A QR payload cannot choose a network host,
/// navigate to a URL, run code or bypass the playtest protocol validator.
QrRead decodePlaytestQr(QrFrame frame) {
  final pixels = Int32List(frame.luminance.length);
  for (var i = 0; i < pixels.length; i++) {
    pixels[i] = frame.luminance[i] * 0x010101;
  }
  final source = RGBLuminanceSource(frame.width, frame.height, pixels);
  String text;
  try {
    text = QRCodeReader().decode(BinaryBitmap(HybridBinarizer(source))).text;
  } on ReaderException {
    return const QrRead(QrReadKind.notFound);
  }
  try {
    if (text.length > 256 ||
        !parsePlaytestCredential(text).containsKey('token')) {
      return const QrRead(QrReadKind.unrelated);
    }
    return QrRead(QrReadKind.playtest, text.trim());
  } on PlaytestFormatException {
    return const QrRead(QrReadKind.unrelated);
  }
}
