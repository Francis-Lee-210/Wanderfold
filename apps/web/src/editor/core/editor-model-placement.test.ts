import { describe, expect, it } from 'vitest'
import { canonicalJson, COMPONENTS, markedShoreBounds } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { RecoveryStore } from './recovery'
import { blankSheet } from '../view/browser-draft'
import { blankThemeSheet } from '../authoring-policy'

function model(alpine = false) {
  let next = 0
  const document = alpine ? blankThemeSheet('Placement', { assetPackId: 'alpine-gouache-v1', themeId: 'alpine-rain' }, { width: 32, height: 18, tileSize: 32 }) : blankSheet()
  return new EditorModel(document, () => `size-${++next}`)
}

describe('configured placement transactions', () => {
  it('previews and places a resized fall region without changing its catalogue default', () => {
    const editor = model(), before = editor.getSnapshot()
    expect(editor.previewPlacement('fallZone', { x: 1, y: 1 })).toMatchObject({ valid: false, entity: { width: 24, height: 64 } })
    const size = { width: 6, height: 10 }, preview = editor.previewPlacement('fallZone', { x: 4, y: 3 }, size)
    expect(preview.valid).toBe(true); expect(editor.getSnapshot()).toBe(before)
    const id = editor.place('fallZone', { x: 4, y: 3 }, size), placed = editor.getSnapshot().document.entities[0]
    expect({ ...preview.entity, id, binding: placed.binding }).toEqual(placed)
    expect(editor.getSnapshot().selectedIds).toEqual([id])
    expect(COMPONENTS.fallZone.height[2]).toBe(64)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(editor.getSnapshot().document.entities).toEqual([placed])
  })
  it.each([
    ['windField', { x: 6, y: 2 }, { width: 4, height: 5 }, null],
    ['railPlatform', { x: 22, y: 6 }, { width: 6, height: 1 }, null],
    ['prismBridge', { x: 6, y: 6 }, { width: 10, height: 3 }, { x: 3, y: 7, width: 3, height: 2 }],
  ] as const)('derives %s activation and track from chosen dimensions', (kind, point, size, activation) => {
    const editor = model(), preview = editor.previewPlacement(kind, point, size)
    expect(preview.valid).toBe(true)
    const id = editor.place(kind, point, size), placed = editor.getSnapshot().document.entities.find(e => e.id === id)!
    expect({ ...preview.entity, id, binding: placed.binding }).toEqual(placed)
    expect(placed.activation).toEqual(activation)
    if (kind === 'railPlatform') {
      expect(placed.track).toEqual([{ x: 22, y: 6 }, { x: 26, y: 6 }])
      expect(markedShoreBounds(placed)).toEqual({ x: 22, y: 2, width: 6, height: 5 })
    }
    if (kind === 'windField') {
      expect(markedShoreBounds(placed)).toEqual({ x: 6, y: 2, width: 4, height: 5 })
      expect(editor.getSnapshot().document.channels.find(channel => channel.id === placed.binding)?.source).toBe('tiltX')
    }
  })
  it('uses the same clamped dimensions for preview and commit', () => {
    const editor = model(true), size = { width: 99, height: 0 }, preview = editor.previewPlacement('rockfall', { x: 1, y: 1 }, size)
    expect(preview).toMatchObject({ valid: true, entity: { width: 12, height: 3 } })
    const id = editor.place('rockfall', { x: 1, y: 1 }, size)
    expect(editor.getSnapshot().document.entities.find(e => e.id === id)).toMatchObject({ width: 12, height: 3 })
  })
  it('rejects invalid size and actual body/track placement atomically while preserving selection and redo', () => {
    const editor = model(true), selected = editor.place('checkpoint', { x: 2, y: 2 })
    editor.setTitle('Pending redo'); editor.undo(); const before = editor.getSnapshot()
    for (const size of [{ width: 3.5, height: 3 }, { width: 2, height: NaN }]) {
      expect(editor.previewPlacement('rockfall', { x: 4, y: 4 }, size)).toMatchObject({ valid: false, reason: expect.stringMatching(/whole grid cells/) })
      expect(() => editor.place('rockfall', { x: 4, y: 4 }, size)).toThrow(/whole grid cells/)
    }
    expect(editor.previewPlacement('fallZone', { x: 30, y: 16 }, { width: 4, height: 5 }).valid).toBe(false)
    expect(() => editor.place('fallZone', { x: 30, y: 16 }, { width: 4, height: 5 })).toThrow()
    const blocked = model(); blocked.paint([{ x: 23, y: 4 }], { layer: 'terrain', value: 'solid' })
    const blockedBefore = blocked.getSnapshot()
    expect(blocked.previewPlacement('railPlatform', { x: 24, y: 4 }, { width: 8, height: 1 })).toMatchObject({ valid: false, reason: expect.stringMatching(/adjacent track cell/) })
    expect(() => blocked.place('railPlatform', { x: 24, y: 4 }, { width: 8, height: 1 })).toThrow(/adjacent track cell/)
    expect(blocked.getSnapshot()).toBe(blockedBefore)
    expect(editor.getSnapshot()).toBe(before); expect(before.selectedIds).toEqual([selected])
    expect(editor.redo()).toBe(true)
  })
  it('keeps configured regions editable through recovery, JSON reopening and history', () => {
    const editor = model(true), id = editor.place('climbWall', { x: 4, y: 2 }, { width: 3, height: 10 })
    editor.editEntity(id, { height: 12 }); editor.parameters(id, { speed: 80 })
    const entries = new Map<string, string>(), store = new RecoveryStore({ getItem: k => entries.get(k) ?? null, setItem: (k, v) => { entries.set(k, v) }, removeItem: k => { entries.delete(k) } }, 'fictional-owner', 'placement')
    store.save(editor.getSnapshot().document, 1, 1000)
    const recovered = new EditorModel(store.load().record!.document), json = new EditorModel(JSON.parse(canonicalJson(recovered.getSnapshot().document)))
    json.select([id]); json.editEntity(id, { width: 2 }); json.parameters(id, { speed: 90 })
    expect(json.getSnapshot().selectedIds).toEqual([id])
    expect(json.getSnapshot().document.entities[0]).toMatchObject({ id, width: 2, height: 12, parameters: { speed: 90 } })
    json.undo(); json.undo(); expect(json.getSnapshot().document).toEqual(recovered.getSnapshot().document)
  })
})
