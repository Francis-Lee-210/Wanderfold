import { COMPONENT_KINDS } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2 } from '@journalocracy/contracts'
import { ALPINE_AUTHORING_COMPONENTS } from './alpine-authoring'

// compassBeacon remains readable from imports but is not a new palette choice.
export const STANDARD_AUTHORING_COMPONENTS = COMPONENT_KINDS.filter(kind => kind !== 'compassBeacon')

/** These limits follow cavern_mechanics.dart; rotation does not change them. */
export function componentDirectionGuidance(kind: ComponentKind): string | null {
  switch (kind) {
    case 'slope': return 'Choose Left high or Right high in Behaviour. Slopes support both directions.'
    case 'lightSwarm': return 'The light colony flies right from its starting position. Flight to right changes the distance; a leftward flight is not available.'
    case 'sideCurrent': return 'This current pushes right. Push right changes its positive force; a leftward current is not available.'
    case 'slideZone': return 'This reach starts a rightward slide with positive tilt after returning to neutral. Slide speed changes the speed; a leftward slide is not available.'
    default: return null
  }
}

export function themeAuthoringGuidance(assetPackId: LevelDocumentV2['assetPackId']): string {
  return assetPackId === 'alpine-gouache-v1'
    ? `Alpine offers ${ALPINE_AUTHORING_COMPONENTS.length} curated components for horizontal routes. Imported components remain selectable and editable; the official mountain composition stays in Alpine Ascent.`
    : `This theme offers the standard ${STANDARD_AUTHORING_COMPONENTS.length} component choices. Theme artwork does not change movement or add physical hazards.`
}
