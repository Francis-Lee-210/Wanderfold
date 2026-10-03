import type { LevelDocumentV2 } from '@journalocracy/contracts'

/** Only legacy documents infer a cave from a headlamp. New scenes are explicit. */
export function isCaveScene(level: LevelDocumentV2) {
  if (level.themeId === 'glowworm-cave') return true
  if (level.themeId === 'glowworm-outdoor') return false
  return level.entities.some(entity => entity.kind === 'headlamp')
}
