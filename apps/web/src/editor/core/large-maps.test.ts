import { webLevelV2, importLegacyPaint } from './web-test-documents'
import { describe, expect, it } from 'vitest'
import { type LevelDocumentV2 } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { rectangleCells } from './grid'
import { analyzeResize } from './resize-analysis'
import { fitViewport, gridPoint, TILE, zoomViewport } from '../view/viewport'

function map(width: number, height: number): LevelDocumentV2 {
  return { ...webLevelV2(), dimensions: { width, height, tileSize: 32 }, entities: [], terrain: Array(width * height).fill('empty'), decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') } }
}
describe('resource-bounded authoring', () => {
  it.each([[512, 32], [1024, 16], [16, 1024], [1365, 12]])('edits, exports, undoes and fits %i × %i maps', (width, height) => {
    const model = new EditorModel(map(width, height)), point = { x: width - 1, y: height - 1 }
    importLegacyPaint(model, [point], { layer: 'back', value: 'star' })
    expect(model.getSnapshot().document.decorations.back.at(-1)).toBe('star')
    expect(model.undo()).toBe(true)
    expect(model.getSnapshot().document.decorations.back.at(-1)).toBe('none')
    expect(model.redo()).toBe(true)
    const fitted = fitViewport({ width: 800, height: 600 }, width, height)
    expect(width * TILE * fitted.scale).toBeLessThanOrEqual(736.001)
    expect(height * TILE * fitted.scale).toBeLessThanOrEqual(536.001)
    const centre = { x: 400, y: 300 }, before = gridPoint(centre, fitted)
    expect(gridPoint(centre, zoomViewport(fitted, 1.25, centre))).toEqual(before)
  })
  it('rejects an oversized resize or rectangle without publishing any edit', () => {
    const model = new EditorModel(map(512, 32)), before = model.getSnapshot()
    expect(() => model.resize(512, 33)).toThrow(/16,384/)
    expect(() => analyzeResize(before.document, 512, 33)).toThrow(/16,384/)
    expect(model.getSnapshot()).toBe(before)
    expect(() => rectangleCells({ x: 0, y: 0, width: 1365, height: 1024 })).toThrow(/16,384/)
    expect(() => rectangleCells({ x: 0, y: 0, width: Number.MAX_SAFE_INTEGER, height: 2 })).toThrow()
    expect(rectangleCells({ x: 0, y: 0, width: 1024, height: 16 })).toHaveLength(16384)
  })
  it('allows dimensions beyond either historical cap and preserves all three layers', () => {
    const model = new EditorModel(map(32, 18))
    model.paint([{ x: 2, y: 2 }], { layer: 'terrain', value: 'solid' })
    importLegacyPaint(model, [{ x: 3, y: 2 }], { layer: 'back', value: 'cloud' })
    importLegacyPaint(model, [{ x: 4, y: 2 }], { layer: 'front', value: 'star' })
    model.resize(512, 32)
    const changed = model.getSnapshot().document
    expect(changed.terrain[2 * 512 + 2]).toBe('solid')
    expect(changed.decorations.back[2 * 512 + 3]).toBe('cloud')
    expect(changed.decorations.front[2 * 512 + 4]).toBe('star')
    expect(model.undo()).toBe(true)
    expect(model.getSnapshot().document.dimensions).toEqual({ width: 32, height: 18, tileSize: 32 })
  })
})
