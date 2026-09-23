/// Five stars on a bounded 4 by 4 field. Every supported seed has a distinct
/// pattern, with no location data and no effect on the level's geometry.
List<({double x, double y})> regionConstellation(int seed) {
  RangeError.checkValueInInterval(seed, 0, 1000, 'seed');
  // There are 4,368 ways to choose five cells from sixteen. The coprime stride
  // spreads nearby seeds across that space without introducing random state.
  var rank = (seed * 37 + 734) % 4368;
  var remaining = 5;
  final stars = <({double x, double y})>[];
  for (var cell = 0; cell < 16 && remaining > 0; cell++) {
    final count = _combinations(15 - cell, remaining - 1);
    if (rank < count) {
      stars.add((x: (cell % 4 + .5) / 4, y: (cell ~/ 4 + .5) / 4));
      remaining--;
    } else {
      rank -= count;
    }
  }
  return List.unmodifiable(stars);
}

int _combinations(int available, int chosen) {
  if (chosen > available) return 0;
  var count = 1;
  for (var index = 1; index <= chosen; index++) {
    count = count * (available - index + 1) ~/ index;
  }
  return count;
}
