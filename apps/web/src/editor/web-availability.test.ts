import { describe, expect, it } from 'vitest'
import { ASSET_PACKS, COMPONENTS, LEVEL_THEMES, canonicalJson, componentDefaults, createEmptyLevelV1, createLevelV2, upgradeV1ToV2 } from '@journalocracy/contracts'
import { AUTHORING_PACKS, authoringComponents, blankThemeSheet, defaultThemeProfile } from './authoring-policy'
import { assertWebAvailable, getWebAvailability, MOBILE_ONLY_COMPONENTS, webDocumentAssetPack } from './web-availability'
import { EditorModel } from './core/editor-model'

describe('Web-only map availability', () => {
  it('keeps shared Paper identity and V1 upgrades while retiring both Web document versions', () => {
    expect(ASSET_PACKS[0]).toBe('paper-theatre-v1')
    const v1 = createEmptyLevelV1(), v2 = upgradeV1ToV2(v1)
    for (const document of [v1, v2, createLevelV2()]) {
      const before = canonicalJson(document)
      expect(webDocumentAssetPack(document)).toBe('paper-theatre-v1')
      expect(getWebAvailability(document)).toMatchObject({ available: false, reason: 'mobile-only-theme' })
      expect(() => assertWebAvailable(document)).toThrow('This theme is available only on Mobile.')
      expect(canonicalJson(document)).toBe(before)
    }
  })

  it('offers only the three unchanged component unions and defaults to Glowworm outdoors', () => {
    expect(AUTHORING_PACKS.map(([pack]) => authoringComponents(pack).length)).toEqual([28, 29, 23])
    expect(authoringComponents('paper-theatre-v1')).toEqual([])
    expect(authoringComponents('pixel-ruins-v1')).toEqual([])
    expect(blankThemeSheet()).toMatchObject({ assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor' })
    for (const [scene, metadata] of Object.entries(LEVEL_THEMES)) {
      const document = { ...blankThemeSheet('Available', defaultThemeProfile(metadata.assetPackId as typeof AUTHORING_PACKS[number][0])), themeId: scene as keyof typeof LEVEL_THEMES }
      expect(getWebAvailability(document).available, scene).toBe(true)
    }
  })

  it.each(Object.keys(LEVEL_THEMES))('keeps the latest-main Sway ferry available in %s', scene => {
    const metadata = LEVEL_THEMES[scene as keyof typeof LEVEL_THEMES]
    const model = new EditorModel({ ...blankThemeSheet('Ferry', defaultThemeProfile(metadata.assetPackId)), themeId: scene as keyof typeof LEVEL_THEMES })
    const id = model.place('ferryPlatform', { x: 4, y: 8 })
    const document = model.getSnapshot().document
    expect(authoringComponents(document.assetPackId)).toContain('ferryPlatform')
    expect(getWebAvailability(document)).toMatchObject({ available: true, unsupportedKinds: [] })
    expect(document.entities.find(entity => entity.id === id)?.definitionVersion).toBe(2)
    const restored = new EditorModel(blankThemeSheet())
    restored.replace(document)
    expect(canonicalJson(restored.getSnapshot().document)).toBe(canonicalJson(document))
  })

  it.each(MOBILE_ONLY_COMPONENTS)('preserves a non-Paper legacy %s entry but rejects editing and playing it', kind => {
    const definition = COMPONENTS[kind]
    const document = { ...blankThemeSheet(), entities: [{ id: 'legacy', kind, definitionVersion: definition.version, x: 8, y: 8, width: definition.width[2], height: definition.height[2], rotation: 0 as const, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }] }
    const before = canonicalJson(document)
    expect(getWebAvailability(document)).toMatchObject({ available: false, reason: 'mobile-only-components', unsupportedKinds: [kind] })
    expect(() => assertWebAvailable(document)).toThrow(definition.label)
    expect(canonicalJson(document)).toBe(before)
  })

  it('preserves legacy decoration arrays and flags their Mobile-only appearance', () => {
    const document = blankThemeSheet(), back = [...document.decorations.back]
    back[33] = 'star'
    const legacy = { ...document, decorations: { ...document.decorations, back } }
    const before = canonicalJson(legacy)
    expect(getWebAvailability(legacy)).toMatchObject({ available: true, legacyDecorations: true })
    expect(canonicalJson(legacy)).toBe(before)
    expect(getWebAvailability({ ...document, assetPackId: 'pixel-ruins-v1' }).available).toBe(true)
  })

  it('rejects import and Paper theme change before replacing a draft, selection or undo history', () => {
    const model = new EditorModel(blankThemeSheet()), id = model.place('checkpoint', { x: 4, y: 8 })
    model.select([id]); model.setTitle('Has redo'); model.undo()
    const before = model.getSnapshot()
    expect(() => model.replace(createLevelV2())).toThrow(/only on Mobile/)
    expect(() => model.setAssetPack('paper-theatre-v1')).toThrow(/only on Mobile/)
    expect(() => model.previewThemeChange({ assetPackId: 'paper-theatre-v1' })).toThrow(/only on Mobile/)
    expect(model.getSnapshot()).toBe(before)
    expect(model.redo()).toBe(true)
  })
})
