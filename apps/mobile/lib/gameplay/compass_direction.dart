/// Human bearings for the heading channel's clockwise, 0..1000 circle.
/// North is one direction, including both representations of the wrap point.
String compassDirection(int heading) => switch (heading % 1000) {
  0 => 'north',
  125 => 'north-east',
  250 => 'east',
  375 => 'south-east',
  500 => 'south',
  625 => 'south-west',
  750 => 'west',
  875 => 'north-west',
  final value => '${(value * .36).round()}°',
};
