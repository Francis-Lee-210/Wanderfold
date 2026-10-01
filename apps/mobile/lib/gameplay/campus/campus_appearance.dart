/// Local artwork choices supplied by the official campaign route only.
/// These are not map themes: public maps and device labs retain their renderer.
class CampusAppearance {
  const CampusAppearance(
    this.backdrop,
    this.material, {
    this.clockBridge = false,
  });

  final String backdrop;
  final String material;
  final bool clockBridge;

  static const stages = <String, CampusAppearance>{
    'firstlight-quay': CampusAppearance('courtyard', 'concrete'),
    'sway-channel': CampusAppearance('harbour', 'brick'),
    'windridge-walk': CampusAppearance('hiwa', 'concrete'),
    'prism-crossing': CampusAppearance('courtyard', 'brick'),
    'north-garden': CampusAppearance(
      'clocktower',
      'limestone',
      clockBridge: true,
    ),
    'prism-observatory': CampusAppearance('hiwa', 'limestone'),
    'chime-relay': CampusAppearance('workshop', 'steel'),
    'echo-workshop': CampusAppearance('workshop', 'steel'),
    'quiet-gallery': CampusAppearance('library', 'limestone'),
    'colour-garden': CampusAppearance('courtyard', 'brick'),
    'shadow-theatre': CampusAppearance('theatre', 'theatre'),
    'wind-and-colour': CampusAppearance('hiwa', 'concrete'),
    'needle-walk': CampusAppearance('city', 'concrete'),
    'resonant-isles': CampusAppearance('harbour', 'brick'),
    'homeward-light': CampusAppearance('city', 'limestone'),
  };

  static CampusAppearance? forStage(String id) => stages[id];

  Set<String> get assetIds => {
    'student-locomotion-v1',
    'student-actions-v1',
    'campus-materials-v1',
    'campus-props-v1',
    'campus-mechanisms-v1',
    if (clockBridge) 'campus-clock-v1',
    if (const {'workshop', 'library', 'theatre'}.contains(backdrop))
      'interiors-backdrops-v1'
    else
      '$backdrop-backdrop-v1',
  };
}
