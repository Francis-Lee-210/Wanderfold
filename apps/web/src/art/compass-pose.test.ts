import { describe, expect, it } from 'vitest'
import { COMPONENTS, componentDefaults, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import { compassPose } from './compass-pose'

function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  return {
    id: 'device', kind, definitionVersion: 1, rotation: 0, x: 4, y: 4,
    width: COMPONENTS[kind].width[2], height: COMPONENTS[kind].height[2],
    parameters: componentDefaults(kind), binding: null, activation: null, track: [],
    ...overrides,
  }
}
function view(overrides: Partial<MechanismState> = {}): MechanismState {
  return {
    id: 'device', x: 128, y: 128, active: false, enabled: true,
    progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null,
    remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false,
    foldProgress: 0, locked: false, bridgeAngle: -.7, lockedAgeMs: 0,
    docked: false, departureReady: false, reboardRequired: false, activationBounds: null,
    ...overrides,
  }
}
describe('compass presentation pose', () => {
  it('keeps the north needle perpendicular to the board and snaps them together', () => {
    const e = entity('compassBridge')
    for (const heading of [250, 900]) {
      const pose = compassPose(e, view({ inputValue: heading, bridgeAngle: .45 }))
      expect(pose.deck).toBe(.45)
      expect(Math.sin(pose.needle) * Math.cos(pose.deck) - Math.cos(pose.needle) * Math.sin(pose.deck)).toBeCloseTo(0)
    }
    for (const heading of [0, 60, 940]) {
      expect(compassPose(e, view({ inputValue: heading, bridgeAngle: .45 }))).toMatchObject({ deck: 0, needle: 0 })
    }
    expect(compassPose(e, view({ locked: true, inputValue: 500 }))).toMatchObject({ deck: 0, needle: 0 })
  })

  it('retains east, south and west headings in older maps', () => {
    for (const [direction, angle] of [['east', Math.PI / 2], ['south', Math.PI], ['west', Math.PI * 1.5]] as const) {
      const e = entity('compassBridge', { parameters: { ...componentDefaults('compassBridge'), direction } })
      const pose = compassPose(e, view({ locked: true, bridgeAngle: 0 }))
      expect(pose.needle).toBeCloseTo(angle)
      expect(pose.deck).toBe(0)
    }
  })

  it('shows the v2 physical board and needle through a complete turn, including the target arc', () => {
    const e = entity('compassBridge', { definitionVersion: 2 })
    for (const bridgeAngle of [-.3, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 2 + .4]) {
      for (const inputValue of [0, 60, 940]) {
        expect(compassPose(e, view({ inputValue, bridgeAngle }))).toMatchObject({
          target: 0, deck: bridgeAngle, needle: bridgeAngle, showNeedle: true,
        })
      }
    }
    expect(compassPose(e, view({ locked: true, inputValue: 500, bridgeAngle: Math.PI * 2 })))
      .toMatchObject({ deck: Math.PI * 2, needle: Math.PI * 2 })
  })

})
