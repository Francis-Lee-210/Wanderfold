/// Stable ordering also preserves the four orchard NPC starting locations.
enum Cameo { bear, ursula, francis, pebble }

extension CameoAppearance on Cameo {
  double get height => switch (this) {
    Cameo.bear => 62,
    Cameo.ursula => 31,
    Cameo.francis => 65,
    Cameo.pebble => 30,
  };
}

const cameoArtRoot = 'assets/art/easter-eggs';
const cameoCharacterAssets = {
  'cameo-bear',
  'cameo-ursula',
  'cameo-francis',
  'cameo-pebble',
  'cameo-pebble-idle',
  'cameo-ursula-rest',
};
const cameoMeetingAssets = {
  ...cameoCharacterAssets,
  'cameo-meeting-table',
  'cameo-planning-board',
  'cameo-ursula-yarn',
};
const cameoBanquetAssets = {
  ...cameoCharacterAssets,
  'cameo-ursula-paw',
  'cameo-pebble-flight',
};
