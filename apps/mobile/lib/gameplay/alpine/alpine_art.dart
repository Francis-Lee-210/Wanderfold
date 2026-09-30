/// Only the current region's original sheets are decoded. Offline composition
/// inputs remain outside the runtime export.
class AlpineArt {
  static Set<String> assetsFor(String zone) {
    if (zone == 'camp') {
      return {
        'snow-mountains-v1',
        'camp-plate-v1',
        'traveller-ground-v3',
        'camp-npc-v3',
        'camp-hospitality-v4',
      };
    }
    if (zone == 'summit') {
      return {
        'snow-mountains-v1',
        'summit-plate-v1',
        'summit-daylight-v2',
        'summit-sky-v1',
        'summit-traveller-v1',
        'traveller-ground-v3',
        'traveller-storm-birds-v1',
      };
    }
    final rain = zone == 'foothills';
    return {
      'traveller-ground-v3',
      if (zone == 'foothills' || zone == 'snowline') 'alpine-loose-rocks-v2',
      'alpine-boardwalk-v1',
      'alpine-footholds-v2',
      if (zone != 'cliff') 'alpine-crumble-frames-v1',
      if (zone == 'cliff') 'alpine-hazard-rock-v1',
      if (rain) ...{
        'rain-mountains-v1',
        'rain-surfaces-v1',
        'rain-props-v2',
        'stage-painted-rain-v1-preview',
      } else ...{
        'snow-mountains-v1',
        'snow-surfaces-v1',
        'alpine-props-v2',
        'traveller-alpine-v1',
        if (zone == 'snowline') 'stage-painted-snow-v1-preview',
        if (zone == 'upper') 'stage-painted-upper-v1-preview',
        if (zone == 'cliff') 'stage-painted-cliff-v1-preview',
      },
      if (zone == 'upper') ...{
        'alpine-snowball-v1',
        'traveller-storm-birds-v1',
      },
    };
  }
}
