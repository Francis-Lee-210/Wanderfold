import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { alpineModulesReady, subscribeAlpineModules } from '../../art/alpine-modules'

type Subscribe = (changed: (error?: Error) => void) => () => void
interface PaintJob {
  paint: () => void; ready: () => boolean; subscribe: Subscribe; signal: AbortSignal
  resolve: () => void; reject: (error: Error) => void; cancel: () => void
}
const cancelled = () => new DOMException('Preview no longer visible.', 'AbortError')

/** Completed static canvases are snapshots. Only one unfinished illustration
 * may drive the shared bounded mountain cache, preventing mutual eviction. */
export class StaticPreviewPaintQueue {
  private jobs: PaintJob[] = []
  private active: PaintJob | null = null
  enqueue(paint: () => void, ready: () => boolean, subscribe: Subscribe, signal: AbortSignal) {
    if (signal.aborted) return Promise.reject(cancelled())
    return new Promise<void>((resolve, reject) => {
      const job: PaintJob = { paint, ready, subscribe, signal, resolve, reject, cancel: () => {
        const index = this.jobs.indexOf(job)
        if (index >= 0) { this.jobs.splice(index, 1); signal.removeEventListener('abort', job.cancel); reject(cancelled()) }
      } }
      signal.addEventListener('abort', job.cancel, { once: true })
      this.jobs.push(job); this.next()
    })
  }
  private next() {
    if (this.active) return
    const job = this.jobs.shift()
    if (!job) return
    this.active = job
    let finished = false, unsubscribe = () => {}
    const finish = (error?: Error) => {
      if (finished) return
      finished = true; unsubscribe(); job.signal.removeEventListener('abort', abort)
      this.active = null
      if (error) job.reject(error); else job.resolve()
      this.next()
    }
    const abort = () => finish(cancelled())
    const changed = (error?: Error) => {
      if (finished) return
      if (error) { finish(error); return }
      try { job.paint(); if (job.ready()) finish() } catch (failure) { finish(failure instanceof Error ? failure : new Error('Artwork preview unavailable.')) }
    }
    job.signal.removeEventListener('abort', job.cancel)
    job.signal.addEventListener('abort', abort, { once: true })
    try { unsubscribe = job.subscribe(changed) } catch (error) { finish(error instanceof Error ? error : new Error('Artwork preview unavailable.')); return }
    if (finished) { unsubscribe(); return }
    if (job.signal.aborted) abort(); else changed()
  }
}

const previews = new StaticPreviewPaintQueue()
export function paintAlpinePreview(map: LevelDocumentV2, paint: () => void, signal: AbortSignal) {
  return previews.enqueue(paint, () => alpineModulesReady(map), subscribeAlpineModules, signal)
}
