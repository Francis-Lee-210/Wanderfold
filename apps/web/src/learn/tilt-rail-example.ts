import { COMPONENTS, componentDefaults, createLevelV2, parseLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'

export const TILT_RAIL_EXAMPLE_ID = 'practice-tilt-rail'

/** An explicit practice document; callers replace it through the editor's Undo transaction. */
export function createTiltRailExample(): LevelDocumentV2 {
  const sheet = createLevelV2('Practice · Tilt rail')
  const entity = (id: string, kind: ComponentKind, x: number, y: number): LevelEntity => ({
    id, kind, definitionVersion: COMPONENTS[kind].version, x, y,
    width: COMPONENTS[kind].width[2], height: COMPONENTS[kind].height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: null, activation: null, track: [],
  })
  return parseLevelV2({
    ...sheet,
    assetPackId: 'glowworm-gouache-v1',
    themeId: 'glowworm-outdoor',
    terrain: sheet.terrain.map((_, index) => Math.floor(index / sheet.dimensions.width) === 17 ? 'solid' : 'empty'),
    entities: [
      entity('practice-start', 'playerSpawn', 5, 16),
      entity('practice-exit', 'goal', 29, 16),
      { ...entity(TILT_RAIL_EXAMPLE_ID, 'railPlatform', 10, 16),
        // This teaching route demonstrates the authored stationary shore.
        definitionVersion: 1,
        binding: 'practice-tilt', parameters: { speed: 96 },
        activation: { x: 4, y: 15, width: 4, height: 2 },
        track: [{ x: 10, y: 16 }, { x: 20, y: 16 }],
      },
    ],
    channels: [{ id: 'practice-tilt', source: 'tiltX', fallback: 'slider' }],
    links: [],
  }, 'playable')
}
