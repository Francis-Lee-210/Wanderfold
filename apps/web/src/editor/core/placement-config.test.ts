import { describe, expect, it } from 'vitest'
import { COMPONENTS } from '@journalocracy/contracts'
import { defaultPlacementSize, normalizePlacementSize, placementSizeFeedback } from './placement-config'

describe('preplacement size configuration', () => {
  it('retains large catalogue defaults until the author chooses dimensions', () => {
    expect(defaultPlacementSize('fallZone')).toEqual({ width: 24, height: 64 })
    expect(normalizePlacementSize('fallZone')).toEqual(defaultPlacementSize('fallZone'))
    expect(COMPONENTS.fallZone.height[2]).toBe(64)
  })
  it('clamps explicit whole-cell dimensions to the existing component bounds', () => {
    expect(normalizePlacementSize('rockfall', { width: 0, height: 1000 })).toEqual({ width: 1, height: 64 })
    expect(normalizePlacementSize('piton', { width: 8, height: 8 })).toEqual({ width: 1, height: 1 })
  })
  it.each([NaN, Infinity, .5, Number.MAX_SAFE_INTEGER + 1])('rejects non-cell size %s', value => {
    expect(() => normalizePlacementSize('fallZone', { width: 4, height: value })).toThrow(/whole grid cells/)
  })
  it('distinguishes a dimensional fit from actual placement validation', () => {
    const map = { width: 32, height: 18 }
    expect(placementSizeFeedback('fallZone', defaultPlacementSize('fallZone'), map)).toMatch(/exceed.*Choose a smaller supported size or enlarge/)
    expect(placementSizeFeedback('fallZone', { width: 4, height: 10 }, map)).toMatch(/fit within.*dimensions.*preview checks position, terrain, activation area and track/)
  })
})
