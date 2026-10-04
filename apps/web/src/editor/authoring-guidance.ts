import { COMPONENTS, THEME_AUTHORING_COMPONENTS } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2 } from '@journalocracy/contracts'
import { authoringComponents } from './authoring-policy'

export const PAPER_AUTHORING_COMPONENTS = authoringComponents('paper-theatre-v1')

/** These limits follow cavern_mechanics.dart; rotation does not change them. */
export function componentDirectionGuidance(kind: ComponentKind, definitionVersion = COMPONENTS[kind].version): string | null {
  switch (kind) {
    case 'slope': return 'Choose Left high or Right high in Behaviour. Slopes support both directions.'
    case 'lightSwarm': return 'The light colony flies right from its starting position. Flight to right changes the distance; a leftward flight is not available.'
    case 'sideCurrent': return 'This current pushes right. Push right changes its positive force; a leftward current is not available.'
    case 'slideZone': return definitionVersion === 2 ? 'Choose Left, Right or Both in Behaviour. Centre tilt before starting or reversing, then hold an allowed direction. Neutral slows the traveller; a low ceiling keeps the crouched posture until clear.' : 'This reach starts a rightward slide with positive tilt after returning to neutral. Slide speed changes the speed; a leftward slide is not available.'
    default: return null
  }
}

export function themeAuthoringGuidance(assetPackId: LevelDocumentV2['assetPackId']): string {
  if (assetPackId === 'paper-theatre-v1') {
    return 'Paper Theatre keeps its existing component palette and decoration tools for this update. Theme artwork does not change movement or add physical hazards.'
  }
  if (assetPackId === 'pixel-ruins-v1') {
    return 'Pixel Ruins is retired. Existing maps remain readable and editable; choose a supported theme to use its reviewed new-placement palette.'
  }
  const sceneLabel = assetPackId === 'glowworm-gouache-v1' ? 'Cave and outdoor' : assetPackId === 'alpine-gouache-v1' ? 'Alpine' : 'Round Door'
  return `${sceneLabel} scenes share a reviewed palette of ${THEME_AUTHORING_COMPONENTS[assetPackId].length} component choices. Existing imported components remain selectable and editable. Theme artwork does not change movement or add physical hazards.${assetPackId === 'alpine-gouache-v1' ? ' The official mountain composition stays in Alpine Ascent.' : ''}`
}
