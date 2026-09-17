import 'dart:convert';

/// Canonical ordering for the bounded integer data in Swaybound maps. This is
/// deliberately not a general ECMAScript floating-point JSON implementation.
String canonicalLevelJson(Object? value) => jsonEncode(_ordered(value, {}, 0));

Object? _ordered(Object? value, Set<Object> ancestors, int depth) {
  if (depth > 64) throw const FormatException('JSON nesting exceeds 64');
  if (value == null || value is bool) return value;
  if (value is num) {
    if (!value.isFinite) throw const FormatException('Nonfinite number');
    return value == value.truncateToDouble() ? value.toInt() : value;
  }
  if (value is String) {
    final units = value.codeUnits;
    for (var index = 0; index < units.length; index++) {
      final unit = units[index];
      if (unit >= 0xd800 && unit <= 0xdbff) {
        if (++index == units.length ||
            units[index] < 0xdc00 ||
            units[index] > 0xdfff) {
          throw const FormatException('Unpaired surrogate');
        }
      } else if (unit >= 0xdc00 && unit <= 0xdfff) {
        throw const FormatException('Unpaired surrogate');
      }
    }
    return value;
  }
  if (!ancestors.add(value)) throw const FormatException('Cyclic JSON');
  try {
    if (value is List) {
      return [for (final child in value) _ordered(child, ancestors, depth + 1)];
    }
    if (value is Map) {
      if (value.keys.any((key) => key is! String)) {
        throw const FormatException('Non-string key');
      }
      final keys = value.keys.cast<String>().toList()..sort();
      return {
        for (final key in keys)
          _ordered(key, ancestors, depth + 1) as String: _ordered(
            value[key],
            ancestors,
            depth + 1,
          ),
      };
    }
    throw const FormatException('Non-JSON value');
  } finally {
    ancestors.remove(value);
  }
}

/// Validated JSON is detached and recursively frozen before crossing modules.
Object? freezeLevelJson(Object? value) {
  if (value is Map) {
    return Map<String, Object?>.unmodifiable(
      value.map(
        (key, child) => MapEntry(key as String, freezeLevelJson(child)),
      ),
    );
  }
  if (value is List) {
    return List<Object?>.unmodifiable(value.map(freezeLevelJson));
  }
  if (value is num && value == value.truncateToDouble()) return value.toInt();
  return value;
}

bool boundedInteger(Object? value, num min, num max) =>
    value is num &&
    value.isFinite &&
    value == value.truncateToDouble() &&
    value >= min &&
    value <= max;
