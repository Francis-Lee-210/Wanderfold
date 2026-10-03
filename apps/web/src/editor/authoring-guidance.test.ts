import { describe, expect, it } from 'vitest'
import { COMPONENTS, COMPONENT_KINDS } from '@journalocracy/contracts'
import { componentDirectionGuidance, STANDARD_AUTHORING_COMPONENTS, themeAuthoringGuidance } from './authoring-guidance'

describe('actual authoring direction and theme scope', () => {
  it('explains bidirectional slopes and each implemented rightward limit', () => {
    expect(componentDirectionGuidance('slope')).toMatch(/Left high or Right high.*both directions/)
    for (const kind of ['lightSwarm', 'sideCurrent', 'slideZone'] as const) expect(componentDirectionGuidance(kind)).toMatch(/right.*leftward.*not available/)
    expect(componentDirectionGuidance('checkpoint')).toBeNull()
    expect(COMPONENTS.lightSwarm.parameters.travel).toMatchObject({ min: 32 })
    expect(COMPONENTS.sideCurrent.parameters.force).toMatchObject({ min: 200 })
  })
  it('reports the existing curated and standard choices without claiming all are reliable', () => {
    expect(themeAuthoringGuidance('alpine-gouache-v1')).toMatch(/9 curated components.*Imported components remain selectable and editable/)
    expect(STANDARD_AUTHORING_COMPONENTS).toEqual(COMPONENT_KINDS.filter(kind => kind !== 'compassBeacon'))
    expect(STANDARD_AUTHORING_COMPONENTS).not.toContain('compassBeacon')
    expect(STANDARD_AUTHORING_COMPONENTS).toContain('compassBridge')
    for (const pack of ['paper-theatre-v1', 'pixel-ruins-v1', 'glowworm-gouache-v1'] as const) {
      expect(themeAuthoringGuidance(pack)).toContain(`standard ${STANDARD_AUTHORING_COMPONENTS.length} component choices`)
      expect(themeAuthoringGuidance(pack)).toMatch(/does not change movement or add physical hazards/)
    }
  })
})
