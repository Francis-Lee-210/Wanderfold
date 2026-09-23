import { canonicalJson, parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'

export interface SaveTicket {
  readonly sequence: number
  readonly expectedRevision: number | null
  readonly document: LevelDocumentV2
}
function freeze(value: unknown): void {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
}

/** Correlates acknowledgements with submitted content, independently of HTTP. */
export class SaveTracker {
  private sequence = 0
  private savedContent: string | null
  private revision: number | null
  private readonly pending = new Map<number, { content: string; expectedRevision: number | null }>()
  constructor(document: LevelDocumentV2, serverRevision: number | null = null) {
    if (serverRevision !== null && (!Number.isSafeInteger(serverRevision) || serverRevision < 0)) throw new Error('Invalid server revision.')
    this.revision = serverRevision
    this.savedContent = serverRevision === null ? null : canonicalJson(parseLevelV2(document))
  }
  get serverRevision() { return this.revision }
  get pendingCount() { return this.pending.size }
  isDirty(document: LevelDocumentV2): boolean { return canonicalJson(document) !== this.savedContent }
  begin(document: LevelDocumentV2): SaveTicket {
    const snapshot = parseLevelV2(document)
    const sequence = ++this.sequence
    this.pending.set(sequence, { content: canonicalJson(snapshot), expectedRevision: this.revision })
    const ticket = { sequence, expectedRevision: this.revision, document: snapshot }
    freeze(ticket)
    return ticket
  }
  acknowledge(sequence: number, revision: number): boolean {
    const ticket = this.pending.get(sequence)
    if (!ticket) return false
    if (!Number.isSafeInteger(revision) || revision <= (ticket.expectedRevision ?? -1)) throw new Error('Server acknowledgement did not advance the submitted revision.')
    this.pending.delete(sequence)
    if (this.revision !== null && revision <= this.revision) return false
    this.revision = revision
    this.savedContent = ticket.content
    return true
  }
  fail(sequence: number) { return this.pending.delete(sequence) }
}
