import type { DraftSummary, ServerDraft } from './api'

type Reader = (id: string, signal: AbortSignal) => Promise<ServerDraft>
interface Pending { key: string; summary: DraftSummary; generation: number; resolve: (record: ServerDraft) => void; reject: (error: Error) => void }

export const savedPreviewKey = (owner: string, row: DraftSummary) => `${owner}:${row.id}:${row.revision}:${row.contentHash}`
const cancelled = () => new DOMException('Preview request is no longer current.', 'AbortError')

/** Private, account-scoped, in-memory previews; at most two requests and twenty maps. */
export class SavedPreviewCache {
  private readonly records = new Map<string, ServerDraft>()
  private readonly pending = new Map<string, Promise<ServerDraft>>()
  private readonly queue: Pending[] = []
  private readonly controllers = new Set<AbortController>()
  private generation = 0
  private active = 0
  readonly owner: string
  private readonly read: Reader
  private readonly limit: number
  constructor(owner: string, read: Reader, limit = 20) { this.owner = owner; this.read = read; this.limit = limit }
  get size() { return this.records.size }
  load(summary: DraftSummary): Promise<ServerDraft> {
    const key = savedPreviewKey(this.owner, summary), cached = this.records.get(key)
    if (cached) { this.records.delete(key); this.records.set(key, cached); return Promise.resolve(cached) }
    const pending = this.pending.get(key)
    if (pending) return pending
    const promise = new Promise<ServerDraft>((resolve, reject) => { this.queue.push({ key, summary, generation: this.generation, resolve, reject }) })
    this.pending.set(key, promise); this.pump()
    return promise
  }
  clear() {
    this.generation++; this.records.clear(); this.pending.clear()
    for (const item of this.queue.splice(0)) item.reject(cancelled())
    for (const controller of this.controllers) controller.abort()
  }
  private pump() {
    while (this.active < 2 && this.queue.length) {
      const item = this.queue.shift()!, controller = new AbortController()
      this.active++; this.controllers.add(controller)
      void (async () => this.read(item.summary.id, controller.signal))().then(record => {
        if (item.generation !== this.generation) throw cancelled()
        if (record.id !== item.summary.id || record.revision < item.summary.revision || (record.revision === item.summary.revision && record.contentHash !== item.summary.contentHash)) throw new Error('The saved revision changed. Refresh your stages to load its preview.')
        const key = savedPreviewKey(this.owner, record)
        this.records.delete(key); this.records.set(key, record)
        while (this.records.size > this.limit) this.records.delete(this.records.keys().next().value!)
        item.resolve(record)
      }).catch(error => { item.reject(error instanceof Error || error instanceof DOMException ? error : new Error('Saved map preview unavailable.')) }).finally(() => {
        this.active--; this.controllers.delete(controller)
        if (item.generation === this.generation) this.pending.delete(item.key)
        this.pump()
      })
    }
  }
}
