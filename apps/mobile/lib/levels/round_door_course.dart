import 'level_document_v2.dart';
import 'component_catalogue.dart';

/// Bounded official encounters. These are part of the stage content hash, not
/// inferred from a theme or exposed as unvalidated public editor components.
class RoundDoorCourse {
  const RoundDoorCourse({this.watermill, this.deliveries = const []});
  final String? watermill;
  final List<RoundDoorDelivery> deliveries;

  factory RoundDoorCourse.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 2 ||
        !value.containsKey('watermill') ||
        value['deliveries'] is! List) {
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
