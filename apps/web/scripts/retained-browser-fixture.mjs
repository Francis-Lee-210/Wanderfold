import { parseLevelV2 } from '../../../packages/contracts/dist/index.js'

// Synthetic browser data only. Production snapshots never pass through this helper.
const retired = new Set(['prismWheel', 'echoBellows', 'pitchBloom', 'proximityWard', 'ambientBloom', 'pressureLift', 'regionStar', 'sideCurrent', 'quietCrystal'])
export function retainedFixtureDocument(source, title = source.title) {
  const entities = source.entities.filter(entity => !retired.has(entity.kind))
  const ids = new Set(entities.map(entity => entity.id))
  return parseLevelV2({ ...source, title, assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor', entities, links: source.links.filter(link => ids.has(link.from) && ids.has(link.to)) })
}
export function includedByAppearance(url, document) {
  return url.searchParams.get('excludeAssetPack') !== (document.schemaVersion === 1 ? 'paper-theatre-v1' : document.assetPackId)
}
