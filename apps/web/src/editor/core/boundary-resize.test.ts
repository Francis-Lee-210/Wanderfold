import { webLevelV2, importLegacyPaint } from './web-test-documents'
import { describe, expect, it } from 'vitest'
import { V2_LIMITS, canonicalJson, type LevelDocumentV2 } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { denseBoundaryMap } from './boundary-resize.fixtures'
import { addMapSpace, analyzeResize, fitMapContent, moveBoundary, resizedCanonicalBytes } from './resize-analysis'

function blank(width = 32, height = 18): LevelDocumentV2 {
  return { ...webLevelV2(), entities: [], dimensions: { width, height, tileSize: 32 }, terrain: Array(width * height).fill('empty'), decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') } }
}
function legacyVehicle(model: EditorModel, kind: 'railPlatform' | 'tiltElevator', point: {x: number; y: number}) {
  const id = model.place(kind, point), document = model.getSnapshot().document
  model.replace({ ...document, entities: document.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, activation: { x: item.x, y: item.y - 2, width: item.width, height: 2 } } : item) })
  return id
}
describe('atomic map boundary translation', () => {
  it('moves all three layers, anchors, tracks and activation together with stable identities and links', () => {
    const model = new EditorModel(blank(64, 48))
    const ferry = model.place('railPlatform', { x: 6, y: 10 })
    model.editEntity(ferry, { track: [{ x: 6, y: 10 }, { x: 24, y: 10 }, { x: 36, y: 10 }] })
    const compass = model.place('stabilityBridge', { x: 8, y: 20 }), gate = model.place('gate', { x: 15, y: 20 })
    model.connect({ from: compass, output: 'active', to: gate, input: 'open' })
    model.paint([{ x: 2, y: 2 }], { layer: 'terrain', value: 'solid' })
    importLegacyPaint(model, [{ x: 3, y: 2 }], { layer: 'back', value: 'cloud' })
    importLegacyPaint(model, [{ x: 4, y: 2 }], { layer: 'front', value: 'star' })
    model.select([ferry])
    model.setTitle('边界 · paper ✨')
    const before = model.getSnapshot(), serialized = canonicalJson(before.document)
    const estimate = analyzeResize(before.document, { originX: -4, originY: -3, width: 68, height: 51 }).canonicalBytes
    expect(model.resize({ originX: -4, originY: -3, width: 68, height: 51 })).toBe(true)
    const after = model.getSnapshot(), value = after.document
    expect(estimate).toBe(new TextEncoder().encode(canonicalJson(value)).length)
    expect(after.revision).toBe(before.revision + 1)
    expect(after.selectedIds).toEqual([ferry]); expect(value.links).toEqual(before.document.links); expect(value.channels).toEqual(before.document.channels)
    expect(value.terrain[5 * 68 + 6]).toBe('solid'); expect(value.decorations.back[5 * 68 + 7]).toBe('cloud'); expect(value.decorations.front[5 * 68 + 8]).toBe('star')
    value.entities.forEach((entity, index) => {
      const old = before.document.entities[index]
      expect(entity).toMatchObject({ ...old, x: old.x + 4, y: old.y + 3, track: old.track.map(point => ({ x: point.x + 4, y: point.y + 3 })), activation: old.activation ? { ...old.activation, x: old.activation.x + 4, y: old.activation.y + 3 } : null })
    })
    expect(model.undo()).toBe(true); expect(canonicalJson(model.getSnapshot().document)).toBe(serialized)
    expect(model.redo()).toBe(true); expect(canonicalJson(model.getSnapshot().document)).toBe(canonicalJson(value))
  })
  it('translates equal-size nonzero-origin windows and rejects real no-ops without history changes', () => {
    const model = new EditorModel(blank()), id = model.place('checkpoint', { x: 4, y: 4 })
    const before = model.getSnapshot()
    expect(model.resize({ originX: -2, originY: -1, width: 32, height: 18 })).toBe(true)
    expect(model.getSnapshot().document.entities.find(entity => entity.id === id)).toMatchObject({ x: 6, y: 5 })
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    const current = model.getSnapshot()
    expect(model.resize({ originX: 0, originY: 0, width: 32, height: 18 })).toBe(false)
    expect(model.getSnapshot()).toBe(current)
  })
  it('counts paint lost on all four sides and rejects stranded folding, track and travelling activation footprints', () => {
    const model = new EditorModel(blank(64, 48)), fold = model.place('foldingBridge', { x: 30, y: 20 })
    const elevator = legacyVehicle(model, 'tiltElevator', { x: 4, y: 10 })
    model.editEntity(elevator, { activation: { x: 4, y: 8, width: 6, height: 2 }, track: [{ x: 4, y: 10 }, { x: 4, y: 44 }] })
    model.paint([{ x: 0, y: 0 }], { layer: 'terrain', value: 'solid' })
    importLegacyPaint(model, [{ x: 63, y: 47 }], { layer: 'front', value: 'star' })
    importLegacyPaint(model, [{ x: 20, y: 47 }], { layer: 'back', value: 'cloud' })
    const before = model.getSnapshot(), target = { originX: 2, originY: 18, width: 56, height: 28 }
    const analysis = analyzeResize(before.document, target)
    expect(analysis.cropped).toEqual({ terrain: 1, back: 1, front: 1 })
    expect(analysis.blockers).toEqual(expect.arrayContaining([
      expect.objectContaining({ entityId: fold, reason: 'Folding bridge swing exceeds proposed bounds' }),
      expect.objectContaining({ entityId: elevator, reason: 'Movement track footprint exceeds proposed bounds' }),
      expect.objectContaining({ entityId: elevator, reason: 'Travelling activation area exceeds proposed bounds' }),
    ]))
    expect(() => model.resize(target)).toThrow(/structural/)
    expect(model.getSnapshot()).toBe(before)
    expect(() => model.resize({ ...target, width: 1365, height: 1024 })).toThrow(/16,384/)
    expect(() => model.resize({ ...target, originX: Number.MAX_SAFE_INTEGER })).toThrow(/safe/)
    expect(model.getSnapshot()).toBe(before)
  })
  it('fits all paint, full bodies, folding swings, tracks, fixed rail shores and travelling elevator boarding areas with margin', () => {
    const model = new EditorModel(blank(64, 48))
    const fold = model.place('foldingBridge', { x: 40, y: 30 })
    const ferry = legacyVehicle(model, 'railPlatform', { x: 10, y: 10 })
    model.editEntity(ferry, { activation: { x: 10, y: 8, width: 5, height: 2 }, track: [{ x: 10, y: 10 }, { x: 50, y: 10 }] })
    const elevator = model.place('tiltElevator', { x: 5, y: 40 })
    const legacy = model.getSnapshot().document
    model.replace({ ...legacy, entities: legacy.entities.map(item => item.id === elevator ? { ...item, definitionVersion: 1, activation: { x: 5, y: 38, width: 3, height: 2 } } : item) })
    model.editEntity(elevator, { track: [{ x: 5, y: 40 }, { x: 5, y: 5 }] })
    const before = model.getSnapshot(), target = fitMapContent(before.document, 2)
    expect(target).toMatchObject({ originX: 3, originY: 1, width: 52, height: 42 })
    expect(analyzeResize(before.document, target).blockers).toEqual([])
    expect(model.getSnapshot()).toBe(before)
    // Isolate the fold to ensure its complete upright swing defines the top.
    const isolated = { ...blank(64, 48), entities: before.document.entities.filter(entity => entity.id === fold), channels: before.document.channels.filter(channel => before.document.entities.find(entity => entity.id === fold)?.binding === channel.id) }
    expect(fitMapContent(isolated, 0).originY).toBe(26)
    importLegacyPaint(model, [{ x: 1, y: 45 }], { layer: 'back', value: 'cloud' })
    importLegacyPaint(model, [{ x: 63, y: 1 }], { layer: 'front', value: 'star' })
    expect(fitMapContent(model.getSnapshot().document, 2)).toEqual({ originX: -1, originY: -1, width: 67, height: 49 })
  })
  it('provides explicit empty-map defaults, four-sided add-space and pure grid boundary adjustments', () => {
    expect(fitMapContent(blank(), 2)).toEqual({ originX: -2, originY: -2, width: 20, height: 16 })
    const target = { originX: 0, originY: 0, width: 32, height: 18 }
    expect(addMapSpace(target, 'left', 4)).toEqual({ ...target, originX: -4, width: 36 })
    expect(addMapSpace(target, 'right', 4)).toEqual({ ...target, width: 36 })
    expect(addMapSpace(target, 'top', 4)).toEqual({ ...target, originY: -4, height: 22 })
    expect(addMapSpace(target, 'bottom', 4)).toEqual({ ...target, height: 22 })
    expect(moveBoundary(target, 'top-left', -3, -2)).toEqual({ originX: -3, originY: -2, width: 35, height: 20 })
    expect(() => addMapSpace(target, 'left', 0)).toThrow()
    expect(() => fitMapContent(blank(512, 32), 999)).toThrow(/16,384/)
  })
  it('rejects a cell-budget-valid expansion above 512 KiB before creating dense replacement layers', () => {
    const width = 1250, model = new EditorModel(denseBoundaryMap(width))
    const before = model.getSnapshot(), target = { originX: 0, originY: 0, width: 1365, height: 12 }
    expect(resizedCanonicalBytes(before.document, { ...target, width })).toBe(new TextEncoder().encode(canonicalJson(before.document)).length)
    expect(resizedCanonicalBytes(before.document, target)).toBeGreaterThan(V2_LIMITS.bytes)
    expect(() => analyzeResize(before.document, target)).toThrow(/512 KiB/)
    expect(() => model.resize(target)).toThrow(/512 KiB/)
    expect(model.getSnapshot()).toBe(before)
    expect(model.undo()).toBe(false)
    const blocked = analyzeResize(before.document, { ...target, width: 16 })
    expect(blocked.blockers).toHaveLength(V2_LIMITS.issues)
    expect(blocked.blockerCount).toBeGreaterThan(blocked.blockers.length)
    expect(blocked.canonicalBytes).toBeNull()
  })
})
