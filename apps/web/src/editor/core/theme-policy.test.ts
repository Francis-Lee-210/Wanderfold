import { describe, expect, it, vi } from 'vitest'
import { ALPINE_BACKGROUND, COMPONENT_KINDS, THEME_AUTHORING_COMPONENTS, canonicalJson, parseLevelV2 } from '@journalocracy/contracts'
import { authoringComponents, blankThemeSheet, defaultThemeProfile } from '../authoring-policy'
import { EditorModel } from './editor-model'
import { analyzeResize, fitMapContent } from './resize-analysis'

describe('theme authoring policy', () => {
  it('uses one union per pack and leaves the Paper palette unchanged', () => {
    expect(Object.values(THEME_AUTHORING_COMPONENTS).map(kinds => kinds.length)).toEqual([15, 14, 11])
    expect(authoringComponents('paper-theatre-v1')).toEqual(COMPONENT_KINDS.filter(kind => !['compassBeacon', 'colourLens', 'shadowGate'].includes(kind)))
    for (const pack of Object.keys(THEME_AUTHORING_COMPONENTS) as (keyof typeof THEME_AUTHORING_COMPONENTS)[]) {
      const editor = new EditorModel(blankThemeSheet('Union', defaultThemeProfile(pack), { width: 32, height: 64, tileSize: 32 }))
      for (const kind of authoringComponents(pack)) expect(editor.previewPlacement(kind, { x: kind === 'headlamp' ? 0 : 8, y: kind === 'fallZone' ? 0 : 12 }).valid, `${pack}: ${kind}`).toBe(true)
      const before = editor.getSnapshot()
      expect(editor.previewPlacement('quietCrystal', { x: 8, y: 12 })).toMatchObject({ valid: false, reason: expect.stringMatching(/unavailable for new placement/) })
      expect(() => editor.place('quietCrystal', { x: 8, y: 12 })).toThrow(/unavailable/)
      expect(editor.getSnapshot()).toBe(before)
    }
  })

  it('rejects mixed clipboard entities and old decorations atomically before allocating IDs', () => {
    const source = new EditorModel(blankThemeSheet())
    source.place('checkpoint', { x: 2, y: 8 }); source.place('quietCrystal', { x: 8, y: 8 })
    source.paint([{ x: 1, y: 1 }], { layer: 'back', value: 'star' })
    const ids = vi.fn(() => 'allocated')
    const target = new EditorModel(blankThemeSheet('Cave', defaultThemeProfile('glowworm-gouache-v1')), ids)
    target.setTitle('Has redo'); target.undo()
    const before = target.getSnapshot()
    expect(() => target.paste(source.copyEntities(source.getSnapshot().document.entities.map(entity => entity.id)), { x: 0, y: 2 })).toThrow(/unavailable/)
    expect(() => target.paste(source.copyRegion({ x: 0, y: 0, width: 2, height: 2 }), { x: 0, y: 0 })).toThrow(/no new Paper decorations/)
    expect(target.getSnapshot()).toBe(before); expect(ids).not.toHaveBeenCalled()
    expect(target.redo()).toBe(true)
  })

  it('blocks every decoration painting entry while allowing old content to be edited and cleared', () => {
    const source = new EditorModel(blankThemeSheet())
    const id = source.place('quietCrystal', { x: 8, y: 8 })
    source.paint([{ x: 1, y: 1 }], { layer: 'front', value: 'gear' })
    const legacy = parseLevelV2({ ...source.getSnapshot().document, assetPackId: 'round-door-gouache-v1', themeId: 'round-door-pastoral' })
    const target = new EditorModel(legacy)
    const before = target.getSnapshot()
    expect(() => target.paint([{ x: 0, y: 0 }], { layer: 'back', value: 'cloud' })).toThrow(/no new Paper decorations/)
    expect(() => target.paintRectangle({ x: 0, y: 0, width: 2, height: 2 }, { layer: 'front', value: 'gear' })).toThrow(/no new Paper decorations/)
    expect(() => target.fill({ x: 0, y: 0 }, { layer: 'back', value: 'star' })).toThrow(/no new Paper decorations/)
    expect(target.getSnapshot()).toBe(before)
    target.move([id], 1, 0); target.parameters(id, { threshold: 30 }); target.undo(); target.undo()
    expect(target.getSnapshot().document).toEqual(legacy)
    target.fill({ x: 1, y: 1 }, { layer: 'front', value: 'none' })
    expect(target.getSnapshot().document.decorations.front[33]).toBe('none')
    target.undo(); target.remove([id]); target.undo()
    expect(target.getSnapshot().document).toEqual(legacy)
  })
})

describe('atomic theme conversion and Alpine compatibility', () => {
  it('previews retained components and paint loss without changes, then applies as one undo', () => {
    const editor = new EditorModel(blankThemeSheet())
    editor.resize(64, 18); editor.place('quietCrystal', { x: 8, y: 8 })
    editor.paint([{ x: 40, y: 1 }], { layer: 'terrain', value: 'solid' })
    editor.paint([{ x: 1, y: 1 }], { layer: 'back', value: 'star' })
    const before = editor.getSnapshot()
    const preview = editor.previewThemeChange(defaultThemeProfile('alpine-gouache-v1'))
    expect(editor.getSnapshot()).toBe(before)
    expect(preview.resize).toMatchObject({ width: 32, height: 18, cropped: { terrain: 1, back: 0, front: 0 }, blockerCount: 0 })
    expect(preview.retainedComponents.map(entity => entity.kind)).toEqual(['quietCrystal'])
    expect(preview.retainedDecorationCells).toBe(1)
    editor.applyThemeChange(preview)
    expect(editor.getSnapshot().revision).toBe(before.revision + 1)
    expect(editor.getSnapshot().document).toMatchObject({ assetPackId: 'alpine-gouache-v1', themeId: 'alpine-rain', alpineBackground: ALPINE_BACKGROUND, dimensions: { width: 32, height: 18 } })
    expect(editor.getSnapshot().document.entities).toEqual(before.document.entities)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); editor.setTheme('round-door-volcanic')
    expect(editor.getSnapshot().document).not.toHaveProperty('alpineBackground')
  })

  it('rejects structural loss and stale conversion without touching selection, history or redo', () => {
    const editor = new EditorModel(blankThemeSheet())
    editor.resize(64, 18); const id = editor.place('railPlatform', { x: 40, y: 8 })
    editor.select([id]); const before = editor.getSnapshot()
    const blocked = editor.previewThemeChange(defaultThemeProfile('alpine-gouache-v1'))
    expect(blocked.resize.blockerCount).toBeGreaterThan(0)
    expect(() => editor.applyThemeChange(blocked)).toThrow(/strand structural/)
    expect(editor.getSnapshot()).toBe(before)
    const preview = editor.previewThemeChange(defaultThemeProfile('glowworm-gouache-v1'))
    editor.setTitle('Another change'); const after = editor.getSnapshot()
    expect(() => editor.applyThemeChange(preview)).toThrow(/changed since this preview/)
    expect(editor.getSnapshot()).toBe(after)
  })

  it('keeps old Alpine sizes and absent background until adoption, clears optional metadata on import', () => {
    const legacy = blankThemeSheet('Legacy', { assetPackId: 'alpine-gouache-v1', themeId: 'alpine-storm' }, { width: 64, height: 18, tileSize: 32 })
    const editor = new EditorModel(legacy)
    editor.setTheme('alpine-cliff'); editor.resize(80, 20)
    expect(editor.getSnapshot().document).not.toHaveProperty('alpineBackground')
    expect(editor.getSnapshot().document.dimensions.width).toBe(80)
    const before = canonicalJson(editor.getSnapshot().document)
    editor.applyThemeChange(editor.previewThemeChange({ assetPackId: 'alpine-gouache-v1', themeId: 'alpine-cliff', alpineBackground: ALPINE_BACKGROUND }))
    expect(editor.getSnapshot().document.dimensions).toEqual({ width: 32, height: 20, tileSize: 32 })
    expect(() => editor.resize(64, 20)).toThrow(/32 columns/)
    expect(() => analyzeResize(editor.getSnapshot().document, 32, 513)).toThrow()
    expect(fitMapContent(editor.getSnapshot().document).width).toBe(32)
    editor.resize(32, 512)
    editor.undo(); editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    editor.redo(); editor.replace(legacy)
    expect(editor.getSnapshot().document).not.toHaveProperty('alpineBackground')
    expect(editor.getSnapshot().document).toEqual(legacy)
  })
})
