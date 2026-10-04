import { describe, expect, it } from 'vitest'
import { COMPONENTS, COMPONENT_KINDS, THEME_AUTHORING_COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS } from '@journalocracy/contracts'
import { authoringComponents } from './authoring-policy'
import { componentDirectionGuidance, PAPER_AUTHORING_COMPONENTS, themeAuthoringGuidance } from './authoring-guidance'

describe('actual authoring direction and theme scope', () => {
  it('explains bidirectional slopes and each implemented rightward limit', () => {
    expect(componentDirectionGuidance('slope')).toMatch(/Left high or Right high.*both directions/)
    for (const kind of ['lightSwarm', 'sideCurrent'] as const) expect(componentDirectionGuidance(kind)).toMatch(/right.*leftward.*not available/)
    expect(componentDirectionGuidance('slideZone', 1)).toMatch(/right.*leftward.*not available/)
    expect(componentDirectionGuidance('slideZone', 2)).toMatch(/Left, Right or Both.*before starting or reversing/)
    expect(componentDirectionGuidance('checkpoint')).toBeNull()
    expect(COMPONENTS.lightSwarm.parameters.travel).toMatchObject({ min: 32 })
    expect(COMPONENTS.sideCurrent.parameters.force).toMatchObject({ min: 200 })
  })
  it('describes each reviewed palette and checks excluded choices against the actual authoring list', () => {
    const themes = [
      ['glowworm-gouache-v1', [
        'playerSpawn', 'goal', 'checkpoint', 'slope', 'headlamp', 'lightSwarm', 'fixedLamp',
        'glowThread', 'crumblingLedge', 'lowArch', 'foldingBridge', 'prismBridge', 'ferryPlatform',
        'gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock', ...UNIVERSAL_TRAVERSAL_COMPONENTS,
      ], ['avalanche', 'pressureLift']],
      ['alpine-gouache-v1', [
        'playerSpawn', 'goal', 'checkpoint', 'slope', 'headlamp', 'crumblingLedge', 'rockfall', 'avalanche',
        'blizzard', 'climbWall', 'piton', 'foldingBridge', 'prismBridge', 'ferryPlatform',
        'gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock', ...UNIVERSAL_TRAVERSAL_COMPONENTS,
      ], ['lightSwarm', 'pressureLift']],
      ['round-door-gouache-v1', [
        'playerSpawn', 'goal', 'checkpoint', 'crumblingLedge', 'rockfall', 'gate', 'foldingBridge', 'prismBridge', 'ferryPlatform',
        'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock', ...UNIVERSAL_TRAVERSAL_COMPONENTS,
      ], ['headlamp', 'lightSwarm', 'pressureLift']],
    ] as const
    for (const [pack, expected, excluded] of themes) {
      const palette = authoringComponents(pack)
      const guidance = themeAuthoringGuidance(pack)
      expect(palette).toEqual(THEME_AUTHORING_COMPONENTS[pack])
      expect(palette).toEqual(expected)
      expect(guidance).toContain(`share a reviewed palette of ${expected.length} component choices`)
      expect(guidance).toMatch(/Existing imported components remain selectable and editable/)
      expect(guidance).toMatch(/does not change movement or add physical hazards/)
      for (const kind of excluded) {
        expect(palette).not.toContain(kind)
        expect(guidance).not.toContain(COMPONENTS[kind].label)
      }
    }
    expect(themeAuthoringGuidance('alpine-gouache-v1')).not.toMatch(/horizontal|9 curated/)
    expect(themeAuthoringGuidance('alpine-gouache-v1')).toMatch(/official mountain composition stays in Alpine Ascent/)
  })

  it('preserves the existing Paper palette and marks Pixel Ruins retired', () => {
    expect(PAPER_AUTHORING_COMPONENTS).toEqual(authoringComponents('paper-theatre-v1'))
    expect(PAPER_AUTHORING_COMPONENTS).toEqual(COMPONENT_KINDS.filter(kind => !['compassBeacon', 'colourLens', 'shadowGate'].includes(kind)))
    expect(themeAuthoringGuidance('paper-theatre-v1')).toMatch(/keeps its existing component palette and decoration tools/)
    expect(themeAuthoringGuidance('pixel-ruins-v1')).toMatch(/Pixel Ruins is retired/)
    expect(themeAuthoringGuidance('pixel-ruins-v1')).toMatch(/Existing maps remain readable and editable/)
  })
})
