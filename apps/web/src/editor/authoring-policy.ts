import { ALPINE_BACKGROUND, COMPONENTS, LEVEL_THEMES, THEME_AUTHORING_COMPONENTS, createLevelV2, parseLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, DecorationKind, LevelDocumentV2, LevelThemeId } from '@journalocracy/contracts'

export const AUTHORING_PACKS = [
  ['glowworm-gouache-v1', 'Glowworm gouache'],
  ['alpine-gouache-v1', 'Alpine gouache'],
  ['round-door-gouache-v1', 'Round door gouache'],
] as const
export type AuthoringPack = typeof AUTHORING_PACKS[number][0]
export interface ThemeProfile {
  assetPackId: LevelDocumentV2['assetPackId']
  themeId?: LevelThemeId
  alpineBackground?: LevelDocumentV2['alpineBackground']
}

export function authoringComponents(pack: LevelDocumentV2['assetPackId']): readonly ComponentKind[] {
  return pack in THEME_AUTHORING_COMPONENTS ? THEME_AUTHORING_COMPONENTS[pack as keyof typeof THEME_AUTHORING_COMPONENTS] : []
}
export function authoringDecorations(pack: LevelDocumentV2['assetPackId']): readonly DecorationKind[] {
  return pack === 'paper-theatre-v1' ? [] : ['none']
}
export function assertNewComponent(document: LevelDocumentV2, kind: ComponentKind) {
  if (!authoringComponents(document.assetPackId).includes(kind)) throw new Error(`${COMPONENTS[kind].label} is unavailable for new placement in this theme.`)
}
export function assertNewDecoration(document: LevelDocumentV2, value: DecorationKind) {
  if (!authoringDecorations(document.assetPackId).includes(value)) throw new Error('This theme offers no new Paper decorations. Use None to clear existing decoration.')
}
export function themeProfile(document: LevelDocumentV2): ThemeProfile {
  return { assetPackId: document.assetPackId, ...(document.themeId ? { themeId: document.themeId } : {}), ...(document.alpineBackground ? { alpineBackground: document.alpineBackground } : {}) }
}
export function defaultThemeProfile(assetPackId: AuthoringPack): ThemeProfile {
  if (!AUTHORING_PACKS.some(([id]) => id === assetPackId)) throw new Error('Choose a theme available on Web.')
  const themeId = assetPackId === 'glowworm-gouache-v1' ? 'glowworm-outdoor' : assetPackId === 'alpine-gouache-v1' ? 'alpine-rain' : 'round-door-pastoral'
  return { assetPackId, ...(themeId ? { themeId } : {}), ...(assetPackId === 'alpine-gouache-v1' ? { alpineBackground: ALPINE_BACKGROUND } : {}) }
}
export function sceneChoices(pack: LevelDocumentV2['assetPackId']): readonly LevelThemeId[] {
  return (Object.keys(LEVEL_THEMES) as LevelThemeId[]).filter(id => LEVEL_THEMES[id].assetPackId === pack)
}
export function packLabel(pack: LevelDocumentV2['assetPackId']) { return AUTHORING_PACKS.find(([id]) => id === pack)?.[1] ?? 'Retired theme' }

/** Creation defaults; clearing a sheet can pass its current dimensions and exact profile. */
export function blankThemeSheet(title = 'Untitled fold', profile: ThemeProfile = defaultThemeProfile('glowworm-gouache-v1'), dimensions = { width: 32, height: profile.assetPackId === 'alpine-gouache-v1' ? 64 : 18, tileSize: 32 as const }): LevelDocumentV2 {
  if (profile.assetPackId === 'paper-theatre-v1') throw new Error('This theme is available only on Mobile.')
  const count = dimensions.width * dimensions.height
  return parseLevelV2({ ...createLevelV2(title), ...profile, dimensions, terrain: Array(count).fill('empty'), decorations: { back: Array(count).fill('none'), front: Array(count).fill('none') }, channels: [], entities: [], links: [] })
}
