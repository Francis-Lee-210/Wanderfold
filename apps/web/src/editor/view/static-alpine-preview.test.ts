import { expect, it, vi } from 'vitest'
import { StaticPreviewPaintQueue } from './static-alpine-preview'

function changes() {
  const listeners = new Set<(error?: Error) => void>()
  return { listeners, subscribe: (changed: (error?: Error) => void) => { listeners.add(changed); return () => { listeners.delete(changed) } }, emit: (error?: Error) => { for (const listener of [...listeners]) listener(error) } }
}

it('finishes multiple Alpine snapshots in order without redrawing completed canvases after cache eviction', async () => {
  const queue = new StaticPreviewPaintQueue(), cache = changes(), paints = [vi.fn(), vi.fn(), vi.fn(), vi.fn()]
  let decoded = -1
  const jobs = paints.map((paint, index) => queue.enqueue(paint, () => decoded === index, cache.subscribe, new AbortController().signal))
  expect(paints.map(paint => paint.mock.calls.length)).toEqual([1, 0, 0, 0])
  for (let index = 0; index < paints.length; index++) {
    // The tiny fake cache holds one scene. Decoding the next scene evicts the
    // previous scene, as the real 24MB cache does with multiple thumbnails.
    expect(cache.listeners.size).toBe(1)
    decoded = index; cache.emit(); await jobs[index]
  }
  expect(cache.listeners.size).toBe(0)
  expect(paints.map(paint => paint.mock.calls.length)).toEqual([2, 2, 2, 2])
  decoded = -1; cache.emit(); cache.emit()
  expect(paints.map(paint => paint.mock.calls.length)).toEqual([2, 2, 2, 2])
  // An explicit geometry change can request a fresh snapshot after eviction.
  const redraw = vi.fn(), next = queue.enqueue(redraw, () => decoded === 0, cache.subscribe, new AbortController().signal)
  decoded = 0; cache.emit(); await next
  expect(redraw).toHaveBeenCalledTimes(2); expect(cache.listeners.size).toBe(0)
})

it('aborts queued and active previews, ignores late events, and continues the remaining card', async () => {
  const queue = new StaticPreviewPaintQueue(), cache = changes()
  const active = new AbortController(), queued = new AbortController(), final = new AbortController()
  const firstPaint = vi.fn(), skippedPaint = vi.fn(), finalPaint = vi.fn()
  let ready = false
  const first = queue.enqueue(firstPaint, () => false, cache.subscribe, active.signal)
  const skipped = queue.enqueue(skippedPaint, () => true, cache.subscribe, queued.signal)
  const last = queue.enqueue(finalPaint, () => ready, cache.subscribe, final.signal)
  const firstFailure = expect(first).rejects.toMatchObject({ name: 'AbortError' })
  const skippedFailure = expect(skipped).rejects.toMatchObject({ name: 'AbortError' })
  const oldListener = [...cache.listeners][0]
  queued.abort(); active.abort(); await Promise.all([firstFailure, skippedFailure])
  expect(skippedPaint).not.toHaveBeenCalled(); expect(finalPaint).toHaveBeenCalledOnce()
  oldListener(); expect(firstPaint).toHaveBeenCalledOnce()
  ready = true; cache.emit(); await last
  expect(cache.listeners.size).toBe(0)
})

it('releases a failed preview and permits a new attempt without retaining its subscription', async () => {
  const queue = new StaticPreviewPaintQueue(), cache = changes(), paint = vi.fn()
  const attempt = queue.enqueue(paint, () => false, cache.subscribe, new AbortController().signal)
  const failure = expect(attempt).rejects.toThrow('Synthetic module failure')
  cache.emit(new Error('Synthetic module failure')); await failure
  expect(cache.listeners.size).toBe(0)
  await queue.enqueue(paint, () => true, cache.subscribe, new AbortController().signal)
  expect(cache.listeners.size).toBe(0); expect(paint).toHaveBeenCalledTimes(2)
})
