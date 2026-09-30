import 'level_document_v2.dart';
import 'component_catalogue.dart';
import '../gameplay/movement/solid_collision_world.dart';

/// Bounded official encounters. These are part of the stage content hash, not
/// inferred from a theme or exposed as unvalidated public editor components.
class RoundDoorCourse {
  const RoundDoorCourse({
    this.watermill,
    this.deliveries = const [],
    this.thermals = const [],
    this.pressure,
    this.tide,
  });
  final String? watermill;
  final List<Aabb> thermals;
  final RoundDoorPressure? pressure;
  final RoundDoorTide? tide;
  final List<RoundDoorDelivery> deliveries;

  factory RoundDoorCourse.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 5 ||
        !value.containsKey('watermill') ||
        value['deliveries'] is! List ||
        value['thermals'] is! List ||
        !value.containsKey('pressure') ||
        !value.containsKey('tide')) {
      throw const FormatException('Invalid round-door encounters.');
    }
    final mill = value['watermill'];
    if (mill != null &&
        (mill is! String ||
            !level.entities.any(
              (e) => e.id == mill && e.kind == ComponentKind.tiltElevator,
            ))) {
      throw const FormatException('Watermill requires its authored elevator.');
    }
    final rows = value['deliveries'] as List;
    if (rows.length > 8) throw const FormatException('Too many deliveries.');
    final deliveries = rows
        .map((r) => RoundDoorDelivery.parse(r, level))
        .toList();
    if (deliveries.map((d) => d.id).toSet().length != deliveries.length) {
      throw const FormatException('Duplicate delivery.');
    }
    return RoundDoorCourse(
      watermill: mill as String?,
      thermals: List.unmodifiable(
        (value['thermals'] as List).map((r) => courseBounds(r, level)),
      ),
      pressure: value['pressure'] == null
          ? null
          : RoundDoorPressure.parse(value['pressure'], level),
      tide: value['tide'] == null
          ? null
          : RoundDoorTide.parse(value['tide'], level),
      deliveries: List.unmodifiable(deliveries),
    );
  }
}

class RoundDoorDelivery {
  const RoundDoorDelivery(
    this.id,
    this.kind,
    this.left,
    this.right,
    this.feet,
    this.periodMs,
    this.phaseMs,
  );
  final String id, kind;
  final double left, right, feet;
  final int periodMs, phaseMs;
  double get width => kind == 'barrel' ? 28 : 64;
  double get height => kind == 'barrel' ? 28 : 30;
  factory RoundDoorDelivery.parse(Object? raw, LevelDocumentV2 level) {
    if (raw is! Map<String, dynamic> ||
        raw.length != 7 ||
        raw['id'] is! String ||
        (raw['id'] as String).isEmpty ||
        !['barrel', 'cart'].contains(raw['kind']) ||
        [
          'left',
          'right',
          'feet',
          'periodMs',
          'phaseMs',
        ].any((k) => raw[k] is! int)) {
      throw const FormatException('Invalid delivery route.');
    }
    final left = raw['left'] as int,
        right = raw['right'] as int,
        feet = raw['feet'] as int,
        period = raw['periodMs'] as int,
        phase = raw['phaseMs'] as int;
    if (left < 0 ||
        right <= left + 96 ||
        right > level.width * 32 ||
        feet < 32 ||
        feet > level.height * 32 ||
        period < 2500 ||
        period > 20000 ||
        phase < 0 ||
        phase >= period) {
      throw const FormatException('Delivery outside its safe bounds.');
    }
    return RoundDoorDelivery(
      raw['id'] as String,
      raw['kind'] as String,
      left.toDouble(),
      right.toDouble(),
      feet.toDouble(),
      period,
      phase,
    );
  }
}

Aabb courseBounds(Object? raw, LevelDocumentV2 level) {
  if (raw is! List || raw.length != 4 || raw.any((v) => v is! int)) {
    throw const FormatException('Invalid encounter rectangle.');
  }
  final a = raw.cast<int>();
  if (a[0] < 0 ||
      a[1] < 0 ||
      a[2] <= a[0] ||
      a[3] <= a[1] ||
      a[2] > level.width * 32 ||
      a[3] > level.height * 32) {
    throw const FormatException('Encounter rectangle outside the map.');
  }
  return Aabb(
    left: a[0].toDouble(),
    top: a[1].toDouble(),
    right: a[2].toDouble(),
    bottom: a[3].toDouble(),
  );
}

class RoundDoorPressure {
  const RoundDoorPressure(this.plate, this.sealed, this.redirected);
  final Aabb plate;
  final String sealed, redirected;
  factory RoundDoorPressure.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 3 ||
        value['sealed'] == value['redirected'] ||
        ['sealed', 'redirected'].any(
          (k) => !level.entities.any(
            (e) => e.id == value[k] && e.kind == ComponentKind.flameVent,
          ),
        )) {
      throw const FormatException('Invalid pressure linkage.');
    }
    return RoundDoorPressure(
      courseBounds(value['plate'], level),
      value['sealed'] as String,
      value['redirected'] as String,
    );
  }
}

class RoundDoorTide {
  const RoundDoorTide(this.bounds, this.high, this.low, this.periodMs);
  final Aabb bounds;
  final double high, low;
  final int periodMs;
  factory RoundDoorTide.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 4 ||
        ['high', 'low', 'periodMs'].any((k) => value[k] is! int)) {
      throw const FormatException('Invalid lava tide.');
    }
    final b = courseBounds(value['bounds'], level);
    final high = value['high'] as int,
        low = value['low'] as int,
        period = value['periodMs'] as int;
    if (high < b.top ||
        low <= high ||
        low > b.bottom ||
        period < 8000 ||
        period > 20000) {
      throw const FormatException('Unsafe lava tide bounds.');
    }
    return RoundDoorTide(b, high.toDouble(), low.toDouble(), period);
  }
}
