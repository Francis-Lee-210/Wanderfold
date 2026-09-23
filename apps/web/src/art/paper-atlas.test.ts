import { describe, expect, it } from 'vitest'
import { spikeHasSolidBacking } from './paper-atlas'

describe('paper spike attachment', () => {
  it('requires a solid behind the tip in each direction', () => {
    for (const [direction, backing] of [['spikeUp', 7], ['spikeDown', 1], ['spikeLeft', 5], ['spikeRight', 3]] as const) {
      const terrain = Array<string>(9).fill('empty')
      terrain[backing] = 'solid'
      expect(spikeHasSolidBacking(terrain, 3, 1, 1, direction)).toBe(true)
      terrain[backing] = 'oneWay'
      expect(spikeHasSolidBacking(terrain, 3, 1, 1, direction)).toBe(false)
      terrain[backing] = 'empty'
      expect(spikeHasSolidBacking(terrain, 3, 1, 1, direction)).toBe(false)
    }
  })
  it('never attaches embedded spikes or wraps across the map boundary', () => {
    const terrain = Array<string>(9).fill('solid')
    expect(spikeHasSolidBacking(terrain, 3, 1, 1, 'spikeUp')).toBe(false)
    terrain[2] = 'empty'
    expect(spikeHasSolidBacking(terrain, 3, 2, 0, 'spikeLeft')).toBe(false)
    terrain[0] = 'empty'
    expect(spikeHasSolidBacking(terrain, 3, 0, 0, 'spikeDown')).toBe(false)
  })
})
