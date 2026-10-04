import { describe, expect, it } from 'vitest'
import { validateLevelV2 } from '@journalocracy/contracts'
import { EditorModel } from '../editor/core/editor-model'
import { starterSheet } from '../editor/view/browser-draft'
import { createTiltRailExample, TILT_RAIL_EXAMPLE_ID } from './tilt-rail-example'
import { getWebAvailability } from '../editor/web-availability'

describe('Tilt rail teaching document', () => {
  it('has playable structure, a reachable stationary shore and a clear horizontal track', () => {
    const document = createTiltRailExample()
    expect(document.assetPackId).toBe('glowworm-gouache-v1')
    expect(document.themeId).toBe('glowworm-outdoor')
    expect(getWebAvailability(document).available).toBe(true)
    expect(validateLevelV2(document, 'playable')).toEqual([])
    const rail = document.entities.find(entity => entity.id === TILT_RAIL_EXAMPLE_ID)!
    expect(rail).toMatchObject({ kind: 'railPlatform', definitionVersion: 1, binding: 'practice-tilt', parameters: { speed: 96 }, activation: { x: 4, y: 15, width: 4, height: 2 }, track: [{ x: 10, y: 16 }, { x: 20, y: 16 }] })
    expect(document.channels).toEqual([{ id: 'practice-tilt', source: 'tiltX', fallback: 'slider' }])
    const start = document.entities.find(entity => entity.kind === 'playerSpawn')!
    expect(start.x).toBeGreaterThanOrEqual(rail.activation!.x)
    expect(start.x + start.width).toBeLessThanOrEqual(rail.activation!.x + rail.activation!.width)
    for (let x = 0; x < document.dimensions.width; x++) expect(document.terrain[17 * document.dimensions.width + x]).toBe('solid')
  })

  it('can be explicitly opened as one Undo edit without changing the existing map or history', () => {
    const model = new EditorModel(starterSheet())
    const original = model.getSnapshot().document
    model.setTitle('My route before practice')
    const existing = model.getSnapshot().document
    model.replace(createTiltRailExample())
    model.select([TILT_RAIL_EXAMPLE_ID])
    expect(model.getSnapshot().document.title).toBe('Practice · Tilt rail')
    model.undo()
    expect(model.getSnapshot().document).toBe(existing)
    model.undo()
    expect(model.getSnapshot().document).toBe(original)
    model.redo(); model.redo()
    expect(model.getSnapshot().document.title).toBe('Practice · Tilt rail')
  })
})
