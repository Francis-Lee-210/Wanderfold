import { CHANNELS, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'

/** Valid dense authoring map close to the independent canonical-byte ceiling. */
export function denseBoundaryMap(width = 1250): LevelDocumentV2 {
  const channels = Array.from({ length: 32 }, (_, index) => ({ id: `channel-${String(index).padStart(2, '0')}-${'x'.repeat(50)}`, source: 'tiltX' as const, fallback: CHANNELS.tiltX.fallback }))
  const entities: LevelEntity[] = Array.from({ length: 256 }, (_, index) => {
    const x = index * 4
    return { id: `rail-${String(index).padStart(3, '0')}-${'x'.repeat(54)}`, kind: 'railPlatform', definitionVersion: 1, x, y: 4, width: 3, height: 1, rotation: 0, parameters: componentDefaults('railPlatform'), binding: channels[index % 32].id,
      activation: { x, y: 7, width: 3, height: 2 }, track: Array.from({ length: 8 }, (_, step) => ({ x: step % 2 ? width - 3 : x, y: 4 })) }
  })
  const terrain = Array(width * 12).fill('oneWay'); terrain.fill('empty', width * 4, width * 5)
  return { ...createLevelV2(), dimensions: { width, height: 12, tileSize: 32 }, terrain, decorations: { back: Array(width * 12).fill('cloud'), front: Array(width * 12).fill('cloud') }, entities, channels, links: [] }
}
