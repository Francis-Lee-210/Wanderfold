import { COMPONENTS } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'

/** Web policy only. Shared parsing, canonical bytes and Mobile capabilities stay unchanged. */
export const WEB_EXCLUDED_ASSET_PACK = 'paper-theatre-v1' as const
export const MOBILE_ONLY_COMPONENTS: readonly ComponentKind[] = [
  'prismWheel', 'echoBellows', 'pitchBloom', 'proximityWard',
  'ambientBloom', 'pressureLift', 'regionStar', 'sideCurrent', 'quietCrystal',
]
export type WebDocument = LevelDocumentV1 | LevelDocumentV2
export interface WebAvailability {
  readonly available: boolean
  readonly reason: 'mobile-only-theme' | 'mobile-only-components' | null
  readonly message: string
  readonly legacyDecorations: boolean
  readonly unsupportedKinds: readonly ComponentKind[]
}

export function webDocumentAssetPack(document: WebDocument): LevelDocumentV2['assetPackId'] {
  return document.schemaVersion === 1 ? WEB_EXCLUDED_ASSET_PACK : document.assetPackId
}
export function getWebAvailability(document: WebDocument): WebAvailability {
  const paper = webDocumentAssetPack(document) === WEB_EXCLUDED_ASSET_PACK
  const unsupportedKinds = document.schemaVersion === 2
    ? [...new Set(document.entities.filter(entity => MOBILE_ONLY_COMPONENTS.includes(entity.kind)).map(entity => entity.kind))]
    : []
  const legacyDecorations = document.schemaVersion === 2 && [...document.decorations.back, ...document.decorations.front].some(value => value !== 'none')
  return {
    available: !paper && !unsupportedKinds.length,
    reason: paper ? 'mobile-only-theme' : unsupportedKinds.length ? 'mobile-only-components' : null,
    message: paper ? 'This theme is available only on Mobile.' : unsupportedKinds.length
      ? `This map contains components available only on Mobile: ${unsupportedKinds.map(kind => COMPONENTS[kind].label).join(', ')}. Open it on Mobile to edit or play.`
      : '',
    legacyDecorations,
    unsupportedKinds,
  }
}
export function assertWebAvailable(document: WebDocument): void {
  const availability = getWebAvailability(document)
  if (!availability.available) throw new Error(availability.message)
}
