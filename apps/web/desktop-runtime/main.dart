import 'dart:convert';
import 'dart:js_interop';

import 'engine.dart';

@JS('globalThis.swayboundDesktopCreate')
external set desktopCreate(JSFunction callback);

/// A JSON-only boundary keeps Dart implementation objects private and allows
/// the whole desktop playtest module to be removed without changing Mobile.
void main() {
  desktopCreate = ((JSString documentJson) {
    DesktopPlaytestEngine? engine;
    String? loadError;
    try {
      engine = DesktopPlaytestEngine.parse(documentJson.toDart);
    } catch (error) {
      loadError = error.toString();
    }
    return ((JSString commandJson) {
      try {
        if (loadError != null) return jsonEncode({'error': loadError}).toJS;
        final command = jsonDecode(commandJson.toDart);
        if (command is! Map<String, Object?>) {
          throw const FormatException(
            'Playtest command must be a JSON object.',
          );
        }
        return jsonEncode(engine!.invoke(command)).toJS;
      } catch (error) {
        return jsonEncode({'error': error.toString()}).toJS;
      }
    }).toJS;
  }).toJS;
}
