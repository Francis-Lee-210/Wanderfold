import { webLevelV2, importLegacyPaint } from './web-test-documents'
import { describe, expect, it } from 'vitest'
import { canonicalJson, parseLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, GridPoint, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'

function sheet(): LevelDocumentV2 {
  const document = webLevelV2()
  return { ...document, terrain: document.terrain.map(() => 'empty'), entities: [] }
}
function model(document = sheet()) { let id = 0; return new EditorModel(document, () => `spike-test-${++id}`) }
function entity(editor: EditorModel, id: string) { return editor.getSnapshot().document.entities.find(entity => entity.id === id)! }
function solid(editor: EditorModel, point: GridPoint) { editor.paint([point], { layer: 'terrain', value: 'solid' }) }
function spike(id: string, x: number, y: number, definitionVersion: 1 | 2 = 2): LevelEntity {
  return { id, kind: 'spikeUp', definitionVersion, x, y, width: 1, height: 1, rotation: 0, parameters: {}, binding: null, activation: null, track: [] }
}
const directions = [
  ['spikeUp', { x: 0, y: 1 }], ['spikeDown', { x: 0, y: -1 }],
  ['spikeLeft', { x: 1, y: 0 }], ['spikeRight', { x: -1, y: 0 }],
] as const

describe('directional spike placement', () => {
  it.each(directions)('%s keeps an exact clear cell with its base against the correct terrain face', (kind, offset) => {
    const editor = model(), point = { x: 8, y: 7 }
    solid(editor, { x: point.x + offset.x, y: point.y + offset.y })
    const before = editor.getSnapshot(), preview = editor.previewPlacement(kind, point)
    expect(preview).toMatchObject({ valid: true, entity: { ...point, kind, definitionVersion: 2, width: 1, height: 1 } })
    expect(editor.getSnapshot()).toBe(before)
    const id = editor.place(kind, point)
    if (!preview.valid) throw new Error(preview.reason)
    expect({ ...preview.entity, id }).toEqual(entity(editor, id))
    expect(editor.getSnapshot().revision).toBe(before.revision + 1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(entity(editor, id)).toMatchObject(point)
  })

  it.each(directions)('%s snaps a click on its backing tile outward to the adjacent clear cell', (kind, offset) => {
    const editor = model(), backing = { x: 8, y: 7 }
    solid(editor, backing)
    const expected = { x: backing.x - offset.x, y: backing.y - offset.y }
    const preview = editor.previewPlacement(kind, backing)
    expect(preview).toMatchObject({ valid: true, entity: expected })
    expect(entity(editor, editor.place(kind, backing))).toMatchObject(expected)
  })

  it.each(directions)('%s rejects a surface on the pointed side and preserves history', (kind, offset) => {
    const editor = model(), point = { x: 8, y: 7 }
    solid(editor, { x: point.x - offset.x, y: point.y - offset.y })
    editor.setTitle('Redo survives'); editor.undo()
    const before = editor.getSnapshot()
    expect(editor.previewPlacement(kind, point)).toMatchObject({ valid: false, reason: expect.stringMatching(/clear cell against a solid surface/) })
    expect(() => editor.place(kind, point)).toThrow(/clear cell against a solid surface/)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.redo()).toBe(true)
  })

  it('snaps only one cardinal cell and resolves equal-distance surfaces deterministically', () => {
    const editor = model()
    solid(editor, { x: 7, y: 8 }); solid(editor, { x: 9, y: 8 })
    expect(editor.previewPlacement('spikeUp', { x: 8, y: 7 })).toMatchObject({ valid: true, entity: { x: 7, y: 7 } })
    expect(editor.previewPlacement('spikeUp', { x: 8, y: 6 })).toMatchObject({ valid: false })
    expect(entity(editor, editor.place('spikeUp', { x: 8, y: 7 }))).toMatchObject({ x: 7, y: 7 })
  })

  it('rejects empty space, a distant surface and a backing face behind another obstacle', () => {
    const editor = model()
    solid(editor, { x: 8, y: 10 })
    expect(editor.previewPlacement('spikeUp', { x: 8, y: 7 })).toMatchObject({ valid: false })
    solid(editor, { x: 10, y: 5 }); solid(editor, { x: 10, y: 6 }); solid(editor, { x: 11, y: 7 })
    // The occupied request cannot snap sideways to (11,6) above a different floor.
    expect(editor.previewPlacement('spikeUp', { x: 10, y: 6 })).toMatchObject({ valid: false })
  })

  it('accepts only the upper face of one-way terrain', () => {
    for (const [kind, offset] of directions) {
      const editor = model(), point = { x: 8, y: 7 }
      editor.paint([{ x: point.x + offset.x, y: point.y + offset.y }], { layer: 'terrain', value: 'oneWay' })
      expect(editor.previewPlacement(kind, point).valid, kind).toBe(kind === 'spikeUp')
      if (kind === 'spikeUp') expect(entity(editor, editor.place(kind, point))).toMatchObject(point)
    }
  })

  it('never treats map edges as surfaces or wraps row-major backing indices', () => {
    const editor = model()
    solid(editor, { x: 0, y: 8 }); solid(editor, { x: 31, y: 6 })
    for (const [kind, point] of [
      ['spikeLeft', { x: 31, y: 7 }], ['spikeRight', { x: 0, y: 7 }],
      ['spikeDown', { x: 8, y: 0 }], ['spikeUp', { x: 8, y: 17 }],
    ] as const) expect(editor.previewPlacement(kind, point)).toMatchObject({ valid: false })
    expect(editor.previewPlacement('spikeDown', { x: 8, y: -1 })).toMatchObject({ valid: false })
  })

  it('rejects decoration, region triggers and conditional or moving entity bounds as backing', () => {
    const kinds: readonly ComponentKind[] = ['fixedLamp', 'windField', 'climbWall', 'gate', 'railPlatform', 'tiltElevator', 'stabilityBridge', 'foldingBridge', 'prismBridge', 'compassBridge', 'crumblingLedge', 'slope']
    for (const kind of kinds) {
      const editor = model(kind === 'climbWall' ? { ...sheet(), assetPackId: 'alpine-gouache-v1', themeId: 'alpine-rain' } : sheet())
      const y = kind === 'climbWall' ? 3 : 9
      editor.place(kind, { x: 8, y })
      expect(editor.previewPlacement('spikeLeft', { x: 7, y }).valid, kind).toBe(false)
    }
    const editor = model()
    importLegacyPaint(editor, [{ x: 8, y: 7 }], { layer: 'front', value: 'gear' })
    expect(editor.previewPlacement('spikeLeft', { x: 7, y: 7 })).toMatchObject({ valid: false })
  })
})

describe('actual low arch collision surfaces', () => {
  it('selects visible ceiling-root cells and the authored anchor while excluding clear cells', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    expect(editor.entitiesAt({ x: 8, y: 4 }).map(entity => entity.id)).toEqual([arch])
    // Column 2 extends to row 9.25 and overlaps part of the 8..9, 9..10 cell.
    expect(editor.entitiesAt({ x: 8, y: 9 }).map(entity => entity.id)).toEqual([arch])
    expect(editor.entitiesAt({ x: 8, y: 10 })).toEqual([])
    expect(editor.entitiesAt({ x: 7, y: 4 })).toEqual([])
    expect(editor.entitiesAt({ x: 8, y: 12 }).map(entity => entity.id)).toEqual([arch])
  })

  it('rejects erasing or moving selected ceiling-root mass while it supports a spike, preserving redo', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    const id = editor.place('spikeLeft', { x: 7, y: 4 })
    editor.select(editor.entitiesAt({ x: 8, y: 4 }).map(entity => entity.id))
    editor.setTitle('Redo after mass edit'); editor.undo()
    const before = editor.getSnapshot()
    expect(before.selectedIds).toEqual([arch])
    expect(() => editor.erase([{ x: 8, y: 4 }])).toThrow(/Move or delete the attached spike/)
    expect(() => editor.move(before.selectedIds, 2, 0)).toThrow(/Move or delete the attached spike/)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.redo()).toBe(true)
    expect(entity(editor, id)).toMatchObject({ x: 7, y: 4 })
    const supported = editor.getSnapshot()
    // One stroke removes both visible backing and its neighbouring spike.
    expect(editor.erase([{ x: 7, y: 4 }, { x: 8, y: 4 }])).toBe(true)
    expect(editor.getSnapshot().document.entities).toEqual([])
    editor.undo(); expect(editor.getSnapshot().document).toEqual(supported.document)
  })

  it('erases visible mass without a spike atomically and restores the complete arch on undo', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    const before = editor.getSnapshot()
    expect(editor.erase([{ x: 8, y: 10 }])).toBe(false)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.erase([{ x: 8, y: 4 }], 'front')).toBe(false)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.erase([{ x: 8, y: 4 }])).toBe(true)
    expect(editor.getSnapshot().document.entities).toEqual([])
    expect(editor.getSnapshot().revision).toBe(before.revision + 1)
    expect(editor.getSnapshot().undoLabel).toBe('Erase stroke')
    editor.undo(); expect(entity(editor, arch)).toEqual(before.document.entities[0])
    expect(editor.entitiesAt({ x: 8, y: 4 }).map(entity => entity.id)).toEqual([arch])
    editor.redo(); expect(editor.getSnapshot().document.entities).toEqual([])
  })

  it('attaches left/right spikes to full exposed column sides extending above the footprint', () => {
    const editor = model()
    editor.place('lowArch', { x: 8, y: 12 })
    for (const [kind, point] of [['spikeLeft', { x: 7, y: 4 }], ['spikeRight', { x: 13, y: 5 }]] as const) {
      expect(editor.previewPlacement(kind, point)).toMatchObject({ valid: true, entity: point })
      expect(entity(editor, editor.place(kind, point))).toMatchObject(point)
    }
  })

  it('accepts an exposed internal column step only when its side aligns exactly to the grid', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    editor.editEntity(arch, { width: 12 })
    // At x=9, column 0 ends at 5.6875 and column 1 at 7.5625.
    // The full 6..7 base is exposed with no collision in the spike's 8..9 cell.
    expect(editor.previewPlacement('spikeLeft', { x: 8, y: 6 })).toMatchObject({ valid: true, entity: { x: 8, y: 6 } })
    expect(entity(editor, editor.place('spikeLeft', { x: 8, y: 6 }))).toMatchObject({ x: 8, y: 6 })
    const before = editor.getSnapshot()
    expect(() => editor.editEntity(arch, { width: 11 })).toThrow(/Move or delete/)
    expect(editor.getSnapshot()).toBe(before)
  })

  it('rejects the decorative bounding box and fractional/partial column faces', () => {
    const editor = model()
    editor.place('lowArch', { x: 8, y: 12 })
    expect(editor.previewPlacement('spikeLeft', { x: 7, y: 12 })).toMatchObject({ valid: false })
    expect(editor.previewPlacement('spikeLeft', { x: 7, y: 6 })).toMatchObject({ valid: false })
    // Left edge ends at 5.6875; a full base at rows 5..6 is not covered.
    const clipboard = { version: 1 as const, width: 1, height: 1, terrain: null, decorations: null, channels: [], links: [], entities: [{ ...spike('partial', 0, 0), kind: 'spikeLeft' as const }] }
    const before = editor.getSnapshot()
    expect(() => editor.paste(clipboard, { x: 7, y: 5 })).toThrow(/clear cell/)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.previewPlacement('spikeDown', { x: 8, y: 6 })).toMatchObject({ valid: false })
  })

  it('rejects apparently empty authored cells inside the arch ceiling-root collision', () => {
    const editor = model()
    editor.place('lowArch', { x: 8, y: 12 })
    solid(editor, { x: 10, y: 4 })
    expect(editor.previewPlacement('spikeUp', { x: 10, y: 3 })).toMatchObject({ valid: false })
    expect(() => editor.place('spikeUp', { x: 10, y: 3 })).toThrow(/clear cell/)
  })

  it('rolls back arch deletion, movement, width and height edits that remove support', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    editor.editEntity(arch, { height: 6 })
    const id = editor.place('spikeRight', { x: 13, y: 7 })
    editor.setTitle('Redo arch'); editor.undo()
    const before = editor.getSnapshot()
    for (const edit of [() => editor.remove([arch]), () => editor.move([arch], 2, 0), () => editor.editEntity(arch, { width: 4 }), () => editor.editEntity(arch, { height: 1 })]) {
      expect(edit).toThrow(/Move or delete the attached spike/)
      expect(editor.getSnapshot()).toBe(before)
    }
    expect(editor.previewMove([arch], 2, 0)).toMatchObject({ valid: false, reason: expect.stringMatching(/Move or delete/) })
    expect(editor.redo()).toBe(true)
    expect(editor.remove([arch, id])).toBe(true)
    editor.undo(); expect(entity(editor, id)).toMatchObject({ x: 13, y: 7 })
  })
})

describe('attachment across editor transactions', () => {
  it('previews and commits a snapped single-spike move without allocating IDs or mutating state', () => {
    let allocations = 0
    const editor = new EditorModel(sheet(), () => `allocation-${++allocations}`)
    solid(editor, { x: 5, y: 8 }); solid(editor, { x: 10, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 }), before = editor.getSnapshot()
    const allocated = allocations, preview = editor.previewMove([id], 5, -1)
    expect(preview).toMatchObject({ valid: true, entities: [{ id, x: 10, y: 7 }] })
    expect(editor.getSnapshot()).toBe(before); expect(allocations).toBe(allocated)
    expect(editor.move([id], 5, -1)).toBe(true)
    if (!preview.valid) throw new Error(preview.reason)
    expect(preview.entities).toEqual([entity(editor, id)])
    expect(editor.getSnapshot().revision).toBe(before.revision + 1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(entity(editor, id)).toMatchObject({ x: 10, y: 7 })
  })

  it('rejects unsupported coordinate moves and retains selection, revision and the redo branch', () => {
    const editor = model(); solid(editor, { x: 5, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 })
    editor.setTitle('Redo move'); editor.undo()
    const before = editor.getSnapshot()
    expect(editor.previewMove([id], 4, 0)).toMatchObject({ valid: false, reason: expect.stringMatching(/clear cell/) })
    expect(() => editor.move([id], 4, 0)).toThrow(/clear cell/)
    expect(() => editor.move([id], -6, 0)).toThrow(/inside this map/)
    expect(editor.previewMove([id], .5, 0)).toMatchObject({ valid: false })
    expect(editor.getSnapshot()).toBe(before); expect(editor.redo()).toBe(true)
  })

  it('keeps history and redo when snapping a move returns the spike to its current cell', () => {
    const editor = model(); solid(editor, { x: 5, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 })
    editor.setTitle('Redo after snap'); editor.undo()
    const before = editor.getSnapshot()
    expect(editor.previewMove([id], 0, -1)).toMatchObject({ valid: true, entities: [{ id, x: 5, y: 7 }] })
    expect(editor.move([id], 0, -1)).toBe(false)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.redo()).toBe(true)
  })

  it('preserves exact relative offsets for joint support/spike movement and paste', () => {
    const editor = model(), arch = editor.place('lowArch', { x: 8, y: 12 })
    const id = editor.place('spikeLeft', { x: 7, y: 4 })
    const before = editor.getSnapshot(), preview = editor.previewMove([arch, id], 3, 1)
    expect(preview).toMatchObject({ valid: true, entities: [{ id: arch, x: 11, y: 13 }, { id, x: 10, y: 5 }] })
    editor.move([arch, id], 3, 1)
    if (!preview.valid) throw new Error(preview.reason)
    expect(preview.entities).toEqual(editor.getSnapshot().document.entities)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    const clipboard = editor.copyEntities([arch, id])
    const pasted = editor.paste(clipboard, { x: 18, y: 4 })
    expect(entity(editor, pasted[0])).toMatchObject({ kind: 'lowArch', x: 19, y: 12 })
    expect(entity(editor, pasted[1])).toMatchObject({ kind: 'spikeLeft', x: 18, y: 4 })
  })

  it('does not independently snap members of a group to satisfy attachment', () => {
    const editor = model()
    solid(editor, { x: 5, y: 8 }); solid(editor, { x: 10, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 }), lamp = editor.place('fixedLamp', { x: 5, y: 4 })
    expect(editor.previewMove([id], 5, -1)).toMatchObject({ valid: true, entities: [{ x: 10, y: 7 }] })
    const before = editor.getSnapshot()
    expect(editor.previewMove([id, lamp], 5, -1)).toMatchObject({ valid: false })
    expect(() => editor.move([id, lamp], 5, -1)).toThrow(/clear cell/)
    expect(editor.getSnapshot()).toBe(before)
  })

  it('pastes regions with their terrain support atomically and rejects spike-only unsupported paste', () => {
    const editor = model(); solid(editor, { x: 5, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 })
    const alone = editor.copyEntities([id]), before = editor.getSnapshot()
    expect(() => editor.paste(alone, { x: 12, y: 7 })).toThrow(/clear cell/)
    expect(editor.getSnapshot()).toBe(before)
    const region = editor.copyRegion({ x: 5, y: 7, width: 1, height: 2 })
    const [pasted] = editor.paste(region, { x: 12, y: 7 })
    expect(entity(editor, pasted)).toMatchObject({ x: 12, y: 7 })
    expect(editor.getSnapshot().document.terrain[8 * 32 + 12]).toBe('solid')
    expect(editor.getSnapshot().revision).toBe(before.revision + 1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(entity(editor, pasted)).toMatchObject({ x: 12, y: 7 })
    solid(editor, { x: 16, y: 8 })
    const [supported] = editor.paste(alone, { x: 16, y: 7 })
    expect(entity(editor, supported)).toMatchObject({ x: 16, y: 7 })
  })

  it('rolls back support erasure, rectangle painting, fill and region paste while allowing joint erasure', () => {
    const editor = model(); solid(editor, { x: 5, y: 8 })
    const id = editor.place('spikeUp', { x: 5, y: 7 })
    const empty = editor.copyRegion({ x: 12, y: 7, width: 1, height: 1 })
    editor.setTitle('Redo support'); editor.undo()
    const before = editor.getSnapshot()
    for (const edit of [
      () => editor.erase([{ x: 5, y: 8 }]),
      () => editor.paintRectangle({ x: 5, y: 8, width: 1, height: 1 }, { layer: 'terrain', value: 'empty' }),
      () => editor.fill({ x: 5, y: 8 }, { layer: 'terrain', value: 'empty' }),
      () => editor.paste(empty, { x: 5, y: 8 }),
      () => editor.paint([{ x: 5, y: 7 }], { layer: 'terrain', value: 'solid' }),
    ]) {
      expect(edit).toThrow(/Move or delete the attached spike/)
      expect(editor.getSnapshot()).toBe(before)
    }
    expect(editor.redo()).toBe(true)
    expect(editor.erase([{ x: 5, y: 7 }, { x: 5, y: 8 }])).toBe(true)
    expect(editor.getSnapshot().document.entities).toEqual([])
    editor.undo(); expect(entity(editor, id)).toMatchObject({ x: 5, y: 7 })
  })

  it('blocks boundary cropping that removes backing but preserves valid rebasing', () => {
    const editor = model(); solid(editor, { x: 4, y: 4 })
    const id = editor.place('spikeRight', { x: 5, y: 4 }), before = editor.getSnapshot()
    expect(() => editor.resize({ originX: 5, originY: 0, width: 32, height: 18 })).toThrow(/Move or delete/)
    expect(editor.getSnapshot()).toBe(before)
    editor.resize({ originX: -3, originY: -2, width: 35, height: 20 })
    expect(entity(editor, id)).toMatchObject({ x: 8, y: 6 })
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
  })

  it.each(directions)('protects existing embedded %s backing without migrating the imported spike', (kind, offset) => {
    for (const definitionVersion of [1, 2] as const) {
      const original = sheet(), terrain = [...original.terrain]
      terrain[7 * 32 + 8] = 'solid'
      const document = { ...original, terrain, entities: [{ ...spike('embedded', 8, 7, definitionVersion), kind }] }
      const editor = model(document)
      editor.setTitle('Embedded redo'); editor.undo()
      const before = editor.getSnapshot()
      for (const edit of [
        () => editor.paint([{ x: 8, y: 7 }], { layer: 'terrain', value: 'empty' }),
        () => editor.fill({ x: 8, y: 7 }, { layer: 'terrain', value: 'empty' }),
        () => editor.paintRectangle({ x: 8, y: 7, width: 1, height: 1 }, { layer: 'terrain', value: 'oneWay' }),
      ]) {
        expect(edit).toThrow(/Move or delete the attached spike/)
        expect(editor.getSnapshot()).toBe(before)
      }
      expect(editor.redo()).toBe(true)
      expect(entity(editor, 'embedded')).toEqual(document.entities[0])
      // A new correct directional backing permits deliberately clearing the old
      // embedded cell, preserving the component identity and version.
      solid(editor, { x: 8 + offset.x, y: 7 + offset.y })
      const supported = editor.getSnapshot()
      expect(editor.paint([{ x: 8, y: 7 }], { layer: 'terrain', value: 'empty' })).toBe(true)
      expect(entity(editor, 'embedded')).toEqual(document.entities[0])
      editor.undo(); expect(editor.getSnapshot().document).toEqual(supported.document)
      expect(editor.erase([{ x: 8, y: 7 }])).toBe(true)
      expect(editor.getSnapshot().document.entities).toEqual([])
      editor.undo(); expect(entity(editor, 'embedded')).toEqual(document.entities[0])
    }
  })

  it.each([1, 2] as const)('keeps imported V%s floating/embedded spikes unchanged until geometry is edited', definitionVersion => {
    const original = sheet(), terrain = [...original.terrain]; terrain[4 * 32 + 4] = 'solid'
    const document = { ...original, terrain, entities: [spike('floating', 8, 6, definitionVersion), spike('embedded', 4, 4, definitionVersion)] }
    expect(parseLevelV2(document)).toEqual(document)
    const editor = model(document)
    expect(canonicalJson(editor.getSnapshot().document)).toBe(canonicalJson(document))
    editor.setTitle('Old map'); editor.paint([{ x: 16, y: 3 }], { layer: 'terrain', value: 'solid' })
    expect(entity(editor, 'floating')).toEqual(document.entities[0]); expect(entity(editor, 'embedded')).toEqual(document.entities[1])
    const before = editor.getSnapshot()
    expect(() => editor.move(['floating'], 2, 0)).toThrow(/clear cell/)
    expect(() => editor.move(['embedded'], 2, 0)).toThrow(/clear cell/)
    expect(() => editor.paste(editor.copyEntities(['floating']), { x: 20, y: 6 })).toThrow(/clear cell/)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.move(['floating'], 0, 0)).toBe(false)
    expect(editor.getSnapshot()).toBe(before)
    editor.resize({ originX: -2, originY: -1, width: 34, height: 19 })
    expect(entity(editor, 'floating')).toMatchObject({ x: 10, y: 7, definitionVersion })
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    expect(editor.replace(document)).toBe(true)
    expect(editor.getSnapshot().document).toEqual(document)
    solid(editor, { x: 12, y: 7 })
    editor.move(['floating'], 4, 0)
    expect(entity(editor, 'floating')).toMatchObject({ x: 12, y: 6, definitionVersion })
  })
})
