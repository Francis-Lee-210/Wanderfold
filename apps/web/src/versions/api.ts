import { canonicalHash, parseLevelV1, parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'
import { readServerDraft } from '../projects/api'
import type { LocalApi } from '../projects/api'

export interface SavedVersionSummary {
  id: string; draftId: string; name: string; notes: string; draftTitle: string
  schemaVersion: 1 | 2; contentHash: string; sourceRevision: number; createdAt: string
}
export interface SavedVersion extends SavedVersionSummary { document: LevelDocumentV1 | LevelDocumentV2 }
export interface CaptureRequest { requestId: string; expectedRevision: number; name: string; notes: string }
export interface RestoreRequest { requestId: string; expectedRevision: number }
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Saved Versions response.')
  return value as Record<string, unknown>
}
function summary(value: unknown, draftId: string): SavedVersionSummary {
  const row = object(value)
  if (!uuid(row.id) || row.draftId !== draftId || typeof row.name !== 'string' || !row.name.trim() || row.name.length > 80 || typeof row.notes !== 'string' || row.notes.length > 1000 || typeof row.draftTitle !== 'string' || row.draftTitle.length > 80 || ![1, 2].includes(Number(row.schemaVersion)) || typeof row.schemaVersion !== 'number' || !Number.isSafeInteger(row.sourceRevision) || Number(row.sourceRevision) < 1 || typeof row.contentHash !== 'string' || !/^[a-f0-9]{64}$/.test(row.contentHash) || typeof row.createdAt !== 'string' || !Number.isFinite(Date.parse(row.createdAt))) throw new Error('Invalid Saved Version metadata.')
  return { id: row.id, draftId, name: row.name, notes: row.notes, draftTitle: row.draftTitle, schemaVersion: row.schemaVersion as 1 | 2, contentHash: row.contentHash, sourceRevision: Number(row.sourceRevision), createdAt: row.createdAt }
}
async function version(value: unknown, draftId: string): Promise<SavedVersion> {
  const row = summary(value, draftId)
  const raw = object(value).document
  const document = row.schemaVersion === 1 ? parseLevelV1(raw) : parseLevelV2(raw, 'draft')
  if (await canonicalHash(document) !== row.contentHash || (document.schemaVersion === 2 && document.title !== row.draftTitle)) throw new Error('The Saved Version does not match its fixed content hash or title.')
  return { ...row, document }
}
const path = (draftId: string) => `/api/v1/drafts/${encodeURIComponent(draftId)}/saved-versions`
export class SavedVersionsApi {
  private readonly api: Pick<LocalApi, 'request' | 'create' | 'get'>
  constructor(api: Pick<LocalApi, 'request' | 'create' | 'get'>) { this.api = api }
  async list(draftId: string, cursor?: string) {
    const result = object(await this.api.request(`${path(draftId)}?limit=10&excludeAssetPack=paper-theatre-v1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`))
    if (!Array.isArray(result.versions) || result.versions.length > 10 || !(result.nextCursor === null || uuid(result.nextCursor))) throw new Error('Invalid Saved Versions page.')
    const versions = result.versions.map(row => summary(row, draftId))
    if (new Set(versions.map(row => row.id)).size !== versions.length || (result.nextCursor !== null && versions.at(-1)?.id !== result.nextCursor)) throw new Error('Invalid Saved Versions page identity.')
    return { versions, nextCursor: result.nextCursor as string | null }
  }
  async get(draftId: string, id: string) {
    const result = await version(await this.api.request(`${path(draftId)}/${encodeURIComponent(id)}`), draftId)
    if (result.id !== id) throw new Error('The server returned a different Saved Version.')
    return result
  }
  async capture(draftId: string, request: CaptureRequest) {
    const result = await version(await this.api.request(path(draftId), request), draftId)
    if (result.sourceRevision !== request.expectedRevision || result.name !== request.name.trim() || result.notes !== request.notes.trim()) throw new Error('The server did not acknowledge this Saved Version request.')
    return result
  }
  async restore(draftId: string, saved: SavedVersionSummary, request: RestoreRequest) {
    const response = object(await this.api.request(`${path(draftId)}/${encodeURIComponent(saved.id)}/restore`, request))
    const draft = await readServerDraft(response.draft)
    if (typeof response.replayed !== 'boolean' || draft.id !== draftId || draft.archivedAt !== null || draft.revision !== request.expectedRevision + 1 || draft.contentHash !== saved.contentHash || draft.schemaVersion !== saved.schemaVersion || draft.title !== saved.draftTitle) throw new Error('The restore acknowledgement does not match the selected Saved Version.')
    return draft
  }
  current(draftId: string) { return this.api.get(draftId) }
  async duplicate(saved: SavedVersion, requestId: string) {
    const copy = await this.api.create(saved.document, requestId)
    if (copy.id === saved.draftId || copy.archivedAt !== null || copy.revision !== 1 || copy.schemaVersion !== saved.schemaVersion || copy.contentHash !== saved.contentHash) throw new Error('The duplicate acknowledgement does not match the fixed map.')
    return copy
  }
}
