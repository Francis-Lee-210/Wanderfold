import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createLevelV2, type LevelDocumentV2 } from '@journalocracy/contracts'
import { terrainLayout } from './terrain-layout'

describe('theme terrain presentation', () => {
  it('replaces buried caps with slope edges in the authored hills', () => {
    const level = JSON.parse(readFileSync('../mobile/assets/levels/glowworm-outside.region.json', 'utf8')) as LevelDocumentV2
    const before = JSON.stringify(level), layout = terrainLayout(level)
    expect(layout.slopes).toHaveLength(6)
    for (const slope of layout.slopes) {
      expect(layout.edges.filter(e => e.y === e.endY && e.x < slope.endX && e.endX > slope.x)).toHaveLength(0)
    }
    expect(JSON.stringify(level)).toBe(before)
  })
  it('keeps a floating platform finite with empty space underneath', () => {
    const base = createLevelV2(), terrain: LevelDocumentV2['terrain'][number][] = base.terrain.map(() => 'empty')
    terrain[5 * base.dimensions.width + 8] = 'solid'
    const layout = terrainLayout({ ...base, terrain, entities: [] })
    expect(layout.blocks).toEqual([{ x: 256, y: 160, width: 32, height: 32 }])
    expect(layout.edges).toEqual([{ x: 256, endX: 288, y: 160, endY: 160, ledge: false }])
  })
})
