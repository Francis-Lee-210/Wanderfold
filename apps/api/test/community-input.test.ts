import { describe, expect, it } from 'vitest'
import { floorPageInput, pageInput, postPageInput } from '../src/community/input.js'

describe('community forum filtering input', () => {
  it('accepts bounded public discovery filters together with the existing page controls', () => {
    expect(postPageInput({ q: '  纸张 %_\\  ', author: '  Public name  ', publication: '9aff22d3-15d7-4418-8c33-7f4c85122ce1', limit: '5' })).toEqual({
      limit: 5, cursor: undefined, search: '纸张 %_\\', author: 'Public name', publication: '9aff22d3-15d7-4418-8c33-7f4c85122ce1',
    })
  })

  it('rejects oversized, repeated and private discovery fields', () => {
    for (const query of [{ q: 'x'.repeat(81) }, { author: 'x'.repeat(61) }, { q: ['one', 'two'] }, { author: ['one', 'two'] }, { publication: ['9aff22d3-15d7-4418-8c33-7f4c85122ce1'] }, { limit: ['20'] }, { publication: '' }, { q: '\u0000' }, { authorUserId: 'private' }]) {
      expect(() => postPageInput(query)).toThrow()
    }
    expect(postPageInput({ q: ' ', author: '\t', limit: '50' })).toMatchObject({ limit: 50, search: undefined, author: undefined })
  })
})

describe('community floor pagination input', () => {
  it('accepts the returned decimal cursor and explicit floor references', () => {
    expect(floorPageInput({})).toEqual({ limit: 20, afterFloor: 0 })
    expect(floorPageInput({ cursor: '20' })).toEqual({ limit: 20, afterFloor: 20 })
    expect(floorPageInput({ afterFloor: '0', limit: '5' })).toEqual({ limit: 5, afterFloor: 0 })
    expect(floorPageInput({ aroundFloor: '30' })).toEqual({ limit: 20, afterFloor: 19 })
    expect(floorPageInput({ aroundFloor: '1' })).toEqual({ limit: 20, afterFloor: 0 })
  })

  it.each(['', ' ', 'NaN', 'Infinity', '-1', '1.5', '1e2', '0x10', '+1', '01', '9007199254740992', '2147483647'])('rejects malformed floor reference %j', value => {
    for (const key of ['cursor', 'aroundFloor', 'afterFloor']) expect(() => floorPageInput({ [key]: value })).toThrow('Invalid floor reference')
  })

  it('rejects ambiguous, repeated and non-query-string floor references', () => {
    for (const query of [{ cursor: '2', afterFloor: '2' }, { cursor: '2', aroundFloor: '2' }, { aroundFloor: '2', afterFloor: '2' }]) {
      expect(() => floorPageInput(query)).toThrow('Choose one floor reference')
    }
    for (const value of [null, 2, NaN, ['1', '2'], { floor: '2' }]) expect(() => floorPageInput({ cursor: value })).toThrow('Invalid floor reference')
    expect(() => floorPageInput({ cursor: '0' })).toThrow('Invalid floor reference')
    expect(() => floorPageInput({ aroundFloor: '0' })).toThrow('Invalid floor reference')
    expect(() => floorPageInput({ floor: '2' })).toThrow('Unexpected list query')
  })

  it('keeps UUID cursors strict for other community lists', () => {
    const cursor = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
    expect(pageInput({ cursor })).toEqual({ limit: 20, cursor })
    expect(() => pageInput({ cursor: '20' })).toThrow()
    expect(() => pageInput({ cursor: '' })).toThrow()
    expect(() => pageInput({ afterFloor: '20' })).toThrow('Unexpected list query')
  })
})
