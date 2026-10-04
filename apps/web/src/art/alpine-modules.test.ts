import { describe, expect, it, vi } from 'vitest'
import { MountainImageCache, type MountainFile } from './alpine-modules'

const file = (id: string): MountainFile => ({file:`${id}.png`,width:100,height:100})
const image = () => ({width:100,height:100,close:vi.fn()}) as unknown as ImageBitmap
const settle = () => new Promise(resolve => setTimeout(resolve,0))
describe('bounded mountain image cache', () => {
  it('reuses decoded images and evicts least recently used bitmaps within its budget', async () => {
    const decode=vi.fn(async()=>image()), changed=vi.fn(), cache=new MountainImageCache(decode,changed,80000)
    cache.ensure(new Map([['a',file('a')],['b',file('b')]])); await settle()
    const a=cache.get('a') as ImageBitmap
    cache.ensure(new Map([['a',file('a')]])); expect(decode).toHaveBeenCalledTimes(2)
    cache.ensure(new Map([['c',file('c')]])); await settle()
    expect(cache.bytes).toBe(80000); expect(cache.get('a')).toBe(a); expect(cache.get('b')).toBeUndefined()
    cache.dispose(); expect(cache.bytes).toBe(0); expect(a.close).toHaveBeenCalledOnce()
  })
  it('keeps cancelled in-flight reservations until decoding actually finishes', async () => {
    let complete!: (value:ImageBitmap)=>void
    const decode=vi.fn(()=>new Promise<ImageBitmap>(resolve=>{complete=resolve})), changed=vi.fn()
    const cache=new MountainImageCache(decode,changed,40000)
    cache.ensure(new Map([['old',file('old')]])); cache.ensure(new Map([['new',file('new')]]))
    expect(cache.bytes).toBe(40000); expect(decode).toHaveBeenCalledOnce()
    const abandoned=image(); complete(abandoned); await settle()
    expect(abandoned.close).toHaveBeenCalledOnce(); expect(cache.bytes).toBe(0)
    cache.ensure(new Map([['new',file('new')]])); expect(decode).toHaveBeenCalledTimes(2); expect(cache.bytes).toBe(40000)
    cache.dispose(); complete(image()); await settle(); expect(cache.bytes).toBe(0)
  })
  it('releases failed decodes so reload can retry without leaking reservations', async () => {
    const decode=vi.fn().mockRejectedValueOnce(new Error('Decode failed')).mockResolvedValueOnce(image()), changed=vi.fn()
    const cache=new MountainImageCache(decode,changed,40000), wanted=new Map([['a',file('a')]])
    cache.ensure(wanted); await settle(); expect(cache.bytes).toBe(0); expect(changed).toHaveBeenCalledWith(expect.any(Error))
    cache.ensure(wanted); await settle(); expect(cache.get('a')).toBeDefined(); cache.dispose()
  })
  it('reads static readiness without extending an image lifetime in the LRU', async () => {
    const cache = new MountainImageCache(async () => image(), vi.fn(), 80000)
    cache.ensure(new Map([['a', file('a')], ['b', file('b')]])); await settle()
    expect(cache.peek('a')).toBeDefined()
    cache.ensure(new Map([['c', file('c')]])); await settle()
    expect(cache.peek('a')).toBeUndefined(); expect(cache.peek('b')).toBeDefined()
    cache.dispose()
  })
})
