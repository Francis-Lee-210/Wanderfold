import { describe, expect, it, vi } from 'vitest'
import { ALPINE_BACKGROUND, CHANNELS, COMPONENTS, THEME_AUTHORING_COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, canonicalJson, componentDefaults, createLevelV2, parseLevelV2 } from '@journalocracy/contracts'
import type { LevelEntity } from '@journalocracy/contracts'
import { authoringComponents, blankThemeSheet, defaultThemeProfile } from '../authoring-policy'
import { EditorModel } from './editor-model'
import { analyzeResize, fitMapContent } from './resize-analysis'

function legacyDocument(kind: 'quietCrystal' | 'rhythmLock' | 'lowArch') {
  const document = blankThemeSheet(), definition = COMPONENTS[kind], source = definition.sources[0]
  const entity: LevelEntity = { id: 'legacy-component', kind, definitionVersion: definition.version, x: 8, y: 8, width: definition.width[2], height: definition.height[2], rotation: 0, parameters: componentDefaults(kind), binding: source ? 'legacy-source' : null, activation: source ? { x: 6, y: 7, width: 3, height: 2 } : null, track: [] }
  const back = [...document.decorations.back]; back[33] = 'star'
  return parseLevelV2({ ...document, entities: [entity], channels: source ? [{ id: 'legacy-source', source, fallback: CHANNELS[source].fallback }] : [], decorations: { ...document.decorations, back } })
}

describe('theme authoring policy', () => {
  it('uses one union per surviving pack and offers no Paper or Pixel placement', () => {
    expect(Object.values(THEME_AUTHORING_COMPONENTS).map(kinds => kinds.length)).toEqual([28, 29, 23])
    expect(authoringComponents('paper-theatre-v1')).toEqual([])
    expect(authoringComponents('pixel-ruins-v1')).toEqual([])
    expect(blankThemeSheet().assetPackId).toBe('glowworm-gouache-v1')
    for (const pack of Object.keys(THEME_AUTHORING_COMPONENTS) as (keyof typeof THEME_AUTHORING_COMPONENTS)[]) {
      const editor = new EditorModel(blankThemeSheet('Union', defaultThemeProfile(pack), { width: 32, height: 64, tileSize: 32 }))
      editor.paint([{ x: 8, y: 63 }], { layer: 'terrain', value: 'solid' })
      expect(authoringComponents(pack)).toEqual(expect.arrayContaining([...UNIVERSAL_TRAVERSAL_COMPONENTS]))
      const spikePoints = { spikeUp: { x: 8, y: 29 }, spikeDown: { x: 8, y: 31 }, spikeLeft: { x: 7, y: 30 }, spikeRight: { x: 9, y: 30 } }
      for (const kind of authoringComponents(pack)) {
        const spikePoint = spikePoints[kind as keyof typeof spikePoints]
        if (spikePoint) {
          const spikeEditor = new EditorModel(blankThemeSheet('Attached spike', defaultThemeProfile(pack), { width: 32, height: 64, tileSize: 32 }))
          spikeEditor.paint([{ x: 8, y: 30 }], { layer: 'terrain', value: 'solid' })
          expect(spikeEditor.previewPlacement(kind, spikePoint).valid, `${pack}: ${kind}`).toBe(true)
        } else {
          expect(editor.previewPlacement(kind, { x: kind === 'headlamp' ? 0 : 8, y: kind === 'fallZone' ? 0 : 12 }).valid, `${pack}: ${kind}`).toBe(true)
        }
      }
      const before = editor.getSnapshot()
      expect(editor.previewPlacement('quietCrystal', { x: 8, y: 12 })).toMatchObject({ valid: false, reason: expect.stringMatching(/unavailable for new placement/) })
      expect(() => editor.place('quietCrystal', { x: 8, y: 12 })).toThrow(/unavailable/)
      expect(editor.getSnapshot()).toBe(before)
    }
  })

  it('rejects mixed clipboard entities and old decorations atomically before allocating IDs', () => {
    // Read historical data directly; the retired component cannot be placed.
    const legacy = legacyDocument('quietCrystal')
    const source = new EditorModel({ ...legacy, entities: [...legacy.entities, { id: 'legacy-checkpoint', kind: 'checkpoint', definitionVersion: 1, x: 2, y: 8, width: 1, height: 1, rotation: 0, parameters: {}, binding: null, activation: null, track: [] }] })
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
    const document = legacyDocument('rhythmLock'), id = document.entities[0].id
    const front = [...document.decorations.front]; front[33] = 'gear'
    const legacy = parseLevelV2({ ...document, assetPackId: 'round-door-gouache-v1', themeId: 'round-door-pastoral', decorations: { ...document.decorations, front } })
    const target = new EditorModel(legacy)
    const before = target.getSnapshot()
    expect(() => target.paint([{ x: 0, y: 0 }], { layer: 'back', value: 'cloud' })).toThrow(/no new Paper decorations/)
    expect(() => target.paintRectangle({ x: 0, y: 0, width: 2, height: 2 }, { layer: 'front', value: 'gear' })).toThrow(/no new Paper decorations/)
    expect(() => target.fill({ x: 0, y: 0 }, { layer: 'back', value: 'star' })).toThrow(/no new Paper decorations/)
    expect(target.getSnapshot()).toBe(before)
    target.move([id], 1, 0); target.parameters(id, { beats: 4 }); target.undo(); target.undo()
    expect(target.getSnapshot().document).toEqual(legacy)
    target.fill({ x: 1, y: 1 }, { layer: 'front', value: 'none' })
    expect(target.getSnapshot().document.decorations.front[33]).toBe('none')
    target.undo(); target.remove([id]); target.undo()
    expect(target.getSnapshot().document).toEqual(legacy)
  })

  it('rejects Paper imports and unavailable non-Paper documents without changing history or redo', () => {
    const editor = new EditorModel(blankThemeSheet())
    editor.setTitle('Redo'); editor.undo(); const before = editor.getSnapshot()
    expect(() => editor.replace(createLevelV2())).toThrow(/available only on Mobile/)
    expect(() => editor.replace(legacyDocument('quietCrystal'))).toThrow(/components available only on Mobile/)
    expect(() => editor.setAssetPack('paper-theatre-v1')).toThrow(/available only on Mobile/)
    expect(() => editor.previewThemeChange({ assetPackId: 'paper-theatre-v1' })).toThrow(/available only on Mobile/)
    expect(editor.getSnapshot()).toBe(before); expect(editor.redo()).toBe(true)
  })
})

describe('atomic theme conversion and Alpine compatibility', () => {
  it('previews retained components and paint loss without changes, then applies as one undo', () => {
    const editor = new EditorModel(legacyDocument('lowArch'))
    editor.resize(64, 18)
    editor.paint([{ x: 40, y: 1 }], { layer: 'terrain', value: 'solid' })
    const before = editor.getSnapshot()
    const preview = editor.previewThemeChange(defaultThemeProfile('alpine-gouache-v1'))
    expect(editor.getSnapshot()).toBe(before)
    expect(preview.resize).toMatchObject({ width: 32, height: 18, cropped: { terrain: 1, back: 0, front: 0 }, blockerCount: 0 })
    expect(preview.retainedComponents.map(entity => entity.kind)).toEqual(['lowArch'])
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

  it.each([[false, 1], [true, 1], [false, 2], [true, 2]] as const)('rebases a newly supported legacy spike during theme conversion (embedded=%s, version=%s) in one Undo edit', (embedded, definitionVersion) => {
    const original = blankThemeSheet('Legacy spike', defaultThemeProfile('glowworm-gouache-v1'), { width: 64, height: 24, tileSize: 32 })
    const terrain = [...original.terrain]
    if (embedded) terrain[10 * 64 + 12] = 'solid'
    const editor = new EditorModel({ ...original, terrain, entities: [{ id: 'legacy-spike', kind: 'spikeUp', definitionVersion, x: 12, y: 10, width: 1, height: 1, rotation: 0, parameters: {}, binding: null, activation: null, track: [] }] })
    editor.select(['legacy-spike'])
    const before = editor.getSnapshot()
    const preview = editor.previewThemeChange(defaultThemeProfile('alpine-gouache-v1'), { originX: 4, originY: 2, width: 32, height: 20 })
    expect(preview.resize.blockers).toEqual([])
    expect(preview.retainedComponents).toEqual([])
    expect(editor.getSnapshot()).toBe(before) // Dismissing the preview has no transaction.

    expect(editor.applyThemeChange(preview)).toBe(true)
    const converted = editor.getSnapshot()
    expect(converted.revision).toBe(before.revision + 1)
    expect(converted.document.entities[0]).toEqual({ ...before.document.entities[0], x: 8, y: 8 })
    expect(converted.document.terrain[8 * 32 + 8]).toBe(embedded ? 'solid' : 'empty')
    expect(converted.selectedIds).toEqual(['legacy-spike'])
    // A document-wide rebase must not permit a separate unattached spike move.
    expect(() => editor.move(['legacy-spike'], 1, 0)).toThrow()
    expect(editor.getSnapshot()).toBe(converted)
    expect(editor.undo()).toBe(true)
    expect(editor.getSnapshot().document).toBe(before.document)
    expect(editor.undo()).toBe(false)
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
