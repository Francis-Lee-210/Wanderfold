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
    this.rescue,
  });
  final String? watermill;
  final List<Aabb> thermals;
  final RoundDoorPressure? pressure;
  final RoundDoorTide? tide;
  final RoundDoorRescueCourse? rescue;
  final List<RoundDoorDelivery> deliveries;

  factory RoundDoorCourse.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 6 ||
        !value.containsKey('watermill') ||
        value['deliveries'] is! List ||
        value['thermals'] is! List ||
        !value.containsKey('pressure') ||
        !value.containsKey('tide') ||
        !value.containsKey('rescue')) {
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
      rescue: value['rescue'] == null
          ? null
          : RoundDoorRescueCourse.parse(value['rescue'], level),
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
  const RoundDoorTide(
    this.bounds,
    this.trigger,
    this.high,
    this.low,
    this.periodMs,
  );
  final Aabb bounds, trigger;
  final double high, low;
  final int periodMs;
  factory RoundDoorTide.parse(Object? value, LevelDocumentV2 level) {
    if (value is! Map<String, dynamic> ||
        value.length != 5 ||
        ['high', 'low', 'periodMs'].any((k) => value[k] is! int)) {
      throw const FormatException('Invalid lava tide.');
    }
    final b = courseBounds(value['bounds'], level);
    final trigger = courseBounds(value['trigger'], level);
    final high = value['high'] as int,
        low = value['low'] as int,
        period = value['periodMs'] as int;
    if (trigger.left < b.left ||
        trigger.right > b.right ||
        trigger.top != high ||
        high < b.top ||
        low <= high ||
        low > b.bottom ||
        period < 8000 ||
        period > 20000) {
      throw const FormatException('Unsafe lava tide bounds.');
    }
    return RoundDoorTide(b, trigger, high.toDouble(), low.toDouble(), period);
  }
}

class RoundDoorRescueCourse {
  const RoundDoorRescueCourse({
    required this.coopBridge,
    required this.rescueBridge,
    required this.entryGate,
    required this.protectionVent,
    required this.exitGate,
    required this.plates,
    required this.farControl,
    required this.echoes,
    required this.echoTargets,
    required this.fireShelf,
    required this.hops,
    required this.midCheckpoint,
    required this.afterScene,
  });
  final String coopBridge, rescueBridge, entryGate, protectionVent, exitGate;
  final List<double> plates, echoes, echoTargets;
  final List<(double, double, double)> hops;
  final Aabb farControl, fireShelf;
  final double midCheckpoint, afterScene;
  double get farCheckpoint => (farControl.left + farControl.right) / 2;
  factory RoundDoorRescueCourse.parse(Object? raw, LevelDocumentV2 level) {
    if (raw is! Map<String, dynamic> ||
        raw.length != 13 ||
        [
          'plates',
          'echoes',
          'echoTargets',
          'hops',
        ].any((k) => raw[k] is! List)) {
      throw const FormatException('Invalid rescue course.');
    }
    for (final key in [
      'coopBridge',
      'rescueBridge',
      'entryGate',
      'protectionVent',
      'exitGate',
    ]) {
      final bridge = key.endsWith('Bridge');
      if (!level.entities.any(
        (e) =>
            e.id == raw[key] &&
            e.kind ==
                (bridge
                    ? ComponentKind.foldingBridge
                    : key == 'protectionVent'
                    ? ComponentKind.flameVent
                    : ComponentKind.gate),
      )) {
        throw const FormatException('Rescue machinery is missing.');
      }
    }
    List<double> positions(String key, int count) {
      final rows = raw[key] as List;
      if (rows.length != count ||
          rows.any((x) => x is! int || x < 0 || x >= level.width * 32)) {
        throw const FormatException('Invalid rescue positions.');
      }
      return List.unmodifiable(rows.map((x) => (x as int).toDouble()));
    }

    final hops = <(double, double, double)>[];
    for (final row in raw['hops'] as List) {
      if (row is! List ||
          row.length != 3 ||
          row.any((n) => n is! int) ||
          row[0] < 0 ||
          row[1] <= row[0] ||
          row[1] > level.width * 32 ||
          row[1] - row[0] > 256 ||
          row[2] < 32 ||
          row[2] > 128) {
        throw const FormatException('Invalid rescue hop.');
      }
      hops.add((
        (row[0] as int).toDouble(),
        (row[1] as int).toDouble(),
        (row[2] as int).toDouble(),
      ));
    }
    for (final key in ['midCheckpoint', 'afterScene']) {
      if (raw[key] is! int ||
          !level.entities.any(
            (e) =>
                e.kind == ComponentKind.checkpoint && e.x * 32 + 16 == raw[key],
          )) {
        throw const FormatException(
          'Rescue handoff needs an authored checkpoint.',
        );
      }
    }
    final far = courseBounds(raw['farControl'], level);
    if (!level.entities.any(
      (e) =>
          e.kind == ComponentKind.checkpoint &&
          e.x * 32 + 16 == (far.left + far.right) / 2,
    )) {
      throw const FormatException('Far-bank control needs its checkpoint.');
    }
    final echoes = positions('echoes', 3),
        targets = positions('echoTargets', 3);
    if (List.generate(3, (i) => targets[i] >= echoes[i] - 128).any((v) => v)) {
      throw const FormatException('Echo must call back to the previous bank.');
    }
    return RoundDoorRescueCourse(
      coopBridge: raw['coopBridge'],
      rescueBridge: raw['rescueBridge'],
      entryGate: raw['entryGate'],
      protectionVent: raw['protectionVent'],
      exitGate: raw['exitGate'],
      plates: positions('plates', 2),
      echoes: echoes,
      echoTargets: targets,
      fireShelf: courseBounds(raw['fireShelf'], level),
      hops: List.unmodifiable(hops),
      farControl: far,
      midCheckpoint: (raw['midCheckpoint'] as int).toDouble(),
      afterScene: (raw['afterScene'] as int).toDouble(),
    );
  }
}
