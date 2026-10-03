import { describe, expect, it } from 'vitest'
import { COMPONENTS, COMPONENT_KINDS, componentDefaults, createLevelV2, markedShoreBounds } from '@journalocracy/contracts'
import type { ComponentKind, LevelEntity } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { entityResizeEdges, moveTrackPoint, resizeEntity, spaceGeometryHandles } from './entity-geometry'
import { analyzeResize, fitMapContent } from './resize-analysis'
import { blankSheet } from '../view/browser-draft'

function entity(kind: ComponentKind): LevelEntity { const d = COMPONENTS[kind]; return { id: kind, kind, definitionVersion: d.version, x: 7, y: 8, width: d.width[2], height: d.height[2], rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] } }
describe('catalogue geometry handles', () => {
  it('derives all 23 variable kinds and their applicable axes from the catalogue', () => {
    expect(COMPONENT_KINDS.filter(kind => entityResizeEdges(entity(kind)).length)).toHaveLength(23)
    for (const kind of COMPONENT_KINDS) {
      const d = COMPONENTS[kind], edges = entityResizeEdges(entity(kind))
      expect(edges.length, kind).toBe(d.width[0] === d.width[1] ? d.height[0] === d.height[1] ? 0 : 2 : d.height[0] === d.height[1] ? 2 : 4)
      expect(edges.every(edge => ['top', 'left', 'right', 'bottom'].includes(edge)), kind).toBe(true)
    }
  })
  it('keeps opposite edges fixed and clamps both axes without flipping', () => {
    const slope = entity('slope'), box = resizeEntity(slope, 'top-left', -2, -1)
    expect(box).toEqual({ x: slope.x - 2, y: slope.y - 1, width: slope.width + 2, height: slope.height + 1 })
    const minimum = resizeEntity(slope, 'top-left', 100, 100)
    expect(minimum.x! + minimum.width!).toBe(slope.x + slope.width)
    expect(minimum.y! + minimum.height!).toBe(slope.y + slope.height)
    expect(minimum.width).toBe(COMPONENTS.slope.width[0]); expect(minimum.height).toBe(COMPONENTS.slope.height[0])
  })
  it('separates every 24px hit target by at least 32px at tiny sizes', () => {
    const positions = spaceGeometryHandles(Array.from({ length: 10 }, (_, index) => ({ key: String(index), anchor: { x: 20, y: 20 }, direction: { x: index % 3 - 1, y: index % 3 ? 1 : -1 } })))
    for (let i = 0; i < positions.length; i++) for (let j = i + 1; j < positions.length; j++) expect(Math.hypot(positions[i].position.x - positions[j].position.x, positions[i].position.y - positions[j].position.y)).toBeGreaterThanOrEqual(32)
  })
})
describe('atomic component geometry', () => {
  it.each(['railPlatform', 'ferryPlatform', 'tiltElevator', 'pressureLift'] as const)('syncs %s start and perpendicular coordinates while preserving later world travel points', kind => {
    const model = new EditorModel(blankSheet()), id = model.place(kind, { x: 8, y: 8 })
    const old = model.getSnapshot().document.entities[0], axis = COMPONENTS[kind].track, travel = axis === 'horizontal' ? 'x' : 'y', across = axis === 'horizontal' ? 'y' : 'x'
    const patch = { x: 7, y: 7, width: 4 }
    const before = model.getSnapshot(), preview = model.previewEntityGeometry(id, patch)
    expect(preview.valid).toBe(true); expect(model.getSnapshot()).toBe(before)
    model.editEntity(id, patch)
    const changed = model.getSnapshot().document.entities[0]
    expect(changed.track[0]).toEqual({ x: 7, y: 7 })
    expect(changed.track.slice(1).map(p => p[travel])).toEqual(old.track.slice(1).map(p => p[travel]))
    expect(changed.track.every(p => p[across] === 7)).toBe(true)
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    model.undo(); expect(model.getSnapshot().document).toEqual(before.document)
  })
  it('preserves multi-point routes and constrains each point to the declared axis', () => {
    const model = new EditorModel(blankSheet()), id = model.place('railPlatform', { x: 5, y: 8 })
    model.editEntity(id, { track: [{ x: 5, y: 8 }, { x: 12, y: 8 }, { x: 18, y: 8 }, { x: 24, y: 8 }] })
    const before = model.getSnapshot(), item = before.document.entities[0]
    model.editEntity(id, moveTrackPoint(item, 2, -1, 10))
    expect(model.getSnapshot().document.entities[0].track).toEqual([{ x: 5, y: 8 }, { x: 12, y: 8 }, { x: 17, y: 8 }, { x: 24, y: 8 }])
    model.editEntity(id, moveTrackPoint(model.getSnapshot().document.entities[0], 0, 1, 8))
    expect(model.getSnapshot().document.entities[0]).toMatchObject({ x: 6, y: 8 })
  })
  it('validates new endpoint body widths and rejects invalid edits without losing redo', () => {
    const model = new EditorModel(blankSheet()), id = model.place('railPlatform', { x: 5, y: 8 })
    model.editEntity(id, { track: [{ x: 5, y: 8 }, { x: 29, y: 8 }] }); model.setTitle('Redo'); model.undo()
    const before = model.getSnapshot()
    expect(model.previewEntityGeometry(id, { width: 4 }).valid).toBe(false)
    expect(() => model.editEntity(id, { width: 4 })).toThrow()
    expect(model.getSnapshot()).toBe(before); expect(model.redo()).toBe(true)
  })
  it('uses spike attachment validation in both previews and commit', () => {
    const model = new EditorModel(blankSheet()), arch = model.place('lowArch', { x: 8, y: 12 })
    const spike = model.place('spikeLeft', { x: 7, y: 4 })
    expect(model.getSnapshot().document.entities.find(e => e.id === spike)).toMatchObject({ x: 7, y: 4 })
    const before = model.getSnapshot()
    expect(model.previewEntityGeometry(arch, { x: 9, width: 4 }).valid).toBe(false)
    expect(() => model.editEntity(arch, { x: 9, width: 4 })).toThrow(/attached spike/)
    expect(model.getSnapshot()).toBe(before)
  })
  it('keeps unchanged geometry out of history', () => {
    const model = new EditorModel(blankSheet()), id = model.place('railPlatform', { x: 5, y: 8 }), before = model.getSnapshot()
    expect(model.editEntity(id, { width: 3 })).toBe(false); expect(model.getSnapshot()).toBe(before)
  })
  it('allows full logical Shore above the map while map fitting and crop check only the body/path', () => {
    const model = new EditorModel(blankSheet()), id = model.place('railPlatform', { x: 5, y: 0 })
    const item = model.getSnapshot().document.entities.find(e => e.id === id)!
    expect(markedShoreBounds(item)).toEqual({ x: 5, y: -4, width: 3, height: 5 })
    expect(analyzeResize(model.getSnapshot().document, { originX: 0, originY: 0, width: 16, height: 12 }).blockers).toEqual([])
    expect(fitMapContent(model.getSnapshot().document, 0).originY).toBe(0)
  })
  it('upgrades all four legacy kinds once, preserves original data in Undo, and never upgrades parsing', () => {
    const model = new EditorModel(blankSheet())
    for (const [index, kind] of (['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'] as const).entries()) model.place(kind, { x: index * 7 + 2, y: 8 })
    const original = { ...model.getSnapshot().document, entities: model.getSnapshot().document.entities.map(item => ({ ...item, definitionVersion: 1 as const, activation: { x: item.x, y: item.y - 2, width: item.width, height: 2 } })) }
    const reopened = new EditorModel(original), before = reopened.getSnapshot()
    expect(reopened.getSnapshot().document).toEqual(original)
    expect(reopened.upgradeMovingMechanisms()).toBe(true)
    expect(reopened.getSnapshot().revision).toBe(1); expect(reopened.getSnapshot().undoLabel).toBe('Update moving mechanisms')
    expect(reopened.getSnapshot().document.entities.every(item => item.definitionVersion === 2 && item.activation === null)).toBe(true)
    const upgraded = reopened.getSnapshot(); expect(reopened.upgradeMovingMechanisms()).toBe(false); expect(reopened.getSnapshot()).toBe(upgraded)
    reopened.undo(); expect(reopened.getSnapshot().document).toEqual(before.document)
    reopened.redo(); expect(reopened.getSnapshot().document).toEqual(upgraded.document)
    expect(createLevelV2().schemaVersion).toBe(2)
  })
})
