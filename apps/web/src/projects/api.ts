import { DEFAULT_AVATAR_ID, isAvatarId, canonicalHash, parseLevelV1, parseLevelV2 } from '@journalocracy/contracts'
import type { AvatarId, LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'

export function configuredApiOrigin(value: unknown, production = false): string {
  // Relative URLs keep the deployed bundle on its own HTTPS origin and avoid
  // baking a staging hostname into the production artifact.
  if (production) {
    if (value !== undefined && value !== '') throw new Error('Production uses the page origin; omit VITE_API_ORIGIN.')
    return ''
  }
  if (value === undefined) return 'http://127.0.0.1:3000'
  let url: URL
  try { url = new URL(String(value)) } catch { throw new Error('VITE_API_ORIGIN must be an HTTP loopback origin.') }
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.username || url.password || url.pathname !== '/' || url.search || url.hash || url.port === '0') throw new Error('VITE_API_ORIGIN must be an HTTP loopback origin.')
  return url.origin
}
export const API_ORIGIN = configuredApiOrigin(import.meta.env.VITE_API_ORIGIN, import.meta.env.PROD)
export const ACCESS_CHANGED_EVENT = 'swaybound-access-changed'
export interface Account { avatarId?: AvatarId; id: string; name: string; username?: string | null; email: string | null; emailVerified: boolean; pendingEmail?: string | null; role: 'author' | 'admin' }
export interface DraftSummary { id: string; title: string; schemaVersion: 1 | 2; revision: number; contentHash: string; archivedAt: string | null; createdAt: string; updatedAt: string }
export interface ServerDraft extends DraftSummary { document: LevelDocumentV1 | LevelDocumentV2 }
export class RequestError extends Error {
  readonly status: number
  readonly code: string
  readonly retryAt: number | null
  constructor(status: number, code: string, message: string, retryAt: number | null = null) { super(message); this.status = status; this.code = code; this.retryAt = retryAt }
}
function retryTime(response: Response): number | null {
  const value = response.headers.get('X-Retry-After') ?? response.headers.get('Retry-After')
  if (!value) return null
  if (/^\d+$/.test(value)) {
    const seconds = Number(value)
    return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400 ? Date.now() + seconds * 1000 : null
  }
  const date = Date.parse(value)
  return Number.isFinite(date) && date > Date.now() && date <= Date.now() + 86400000 ? date : null
}
type Transport = typeof fetch
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The server returned an invalid response.')
  return value as Record<string, unknown>
}
function summary(value: unknown): DraftSummary {
  const record = object(value)
  if (typeof record.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(record.id) || typeof record.title !== 'string' || record.title.length > 80 || (record.schemaVersion !== 1 && record.schemaVersion !== 2) || !Number.isInteger(record.revision) || Number(record.revision) < 1 || typeof record.contentHash !== 'string' || !/^[a-f0-9]{64}$/.test(record.contentHash) || ![record.createdAt, record.updatedAt].every(date => typeof date === 'string' && Number.isFinite(Date.parse(date))) || !(record.archivedAt === null || (typeof record.archivedAt === 'string' && Number.isFinite(Date.parse(record.archivedAt))))) throw new Error('The server returned invalid draft metadata.')
  return { id: record.id, title: record.title, schemaVersion: record.schemaVersion as 1 | 2, revision: Number(record.revision), contentHash: record.contentHash, archivedAt: record.archivedAt as string | null, createdAt: record.createdAt as string, updatedAt: record.updatedAt as string }
}
export async function readServerDraft(value: unknown): Promise<ServerDraft> {
  const metadata = summary(value); const raw = object(value).document
  const document = metadata.schemaVersion === 1 ? parseLevelV1(raw) : parseLevelV2(raw, 'draft')
  if (await canonicalHash(document) !== metadata.contentHash) throw new Error('The downloaded map does not match its content hash. Your editor has not been replaced.')
  if (document.schemaVersion === 2 && document.title !== metadata.title) throw new Error('The map title does not match its metadata.')
  return { ...metadata, document }
}

/** Cookies are HttpOnly and managed by Better Auth on the local API. */
export class LocalApi {
  private readonly transport: Transport
  private readonly owner: string | undefined
  constructor(transport: Transport = (...args) => fetch(...args), owner?: string) { this.transport = transport; this.owner = owner }
  forAccount(owner: string) { return new LocalApi(this.transport, owner) }
  async request(path: string, body?: unknown, method = 'POST', signal?: AbortSignal): Promise<unknown> {
    const timeout = AbortSignal.timeout(15000)
    let response: Response
    try {
      response = await this.transport(`${API_ORIGIN}${path}`, { method: body === undefined ? 'GET' : method, credentials: 'include', cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(this.owner ? { 'X-Swaybound-Account': this.owner } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
    } catch { throw new RequestError(0, 'CONNECTION_FAILED', 'Could not reach the server. Your map remains in the editor. Check your connection and retry.') }
    const value: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const error = value && typeof value === 'object' ? value as Record<string, unknown> : {}
      const code = typeof error.code === 'string' ? error.code : 'REQUEST_FAILED'
      if (this.owner && (response.status === 401 || ['EMAIL_UNVERIFIED', 'MODERATOR_REQUIRED', 'SESSION_CHANGED'].includes(code))) {
        window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT))
      }
      throw new RequestError(response.status, code, typeof error.message === 'string' ? error.message : 'The server could not complete this request.', response.status === 429 ? retryTime(response) : null)
    }
    return value
  }
  async me(signal?: AbortSignal): Promise<Account | null> {
    try {
      const value = object(await this.request('/api/v1/me', undefined, 'GET', signal))
      const nullableString = (item: unknown) => item === null || typeof item === 'string'
      if (![value.id, value.name].every(item => typeof item === 'string') || !nullableString(value.email) || typeof value.emailVerified !== 'boolean' || !nullableString(value.username ?? null) || !nullableString(value.pendingEmail ?? null) || !['author', 'admin'].includes(String(value.role)) || (value.email === null && value.emailVerified)) throw new Error('Invalid account response.')
      if (value.avatarId !== undefined && !isAvatarId(value.avatarId)) throw new Error('Invalid account avatar.')
      return { ...value, avatarId: value.avatarId ?? DEFAULT_AVATAR_ID, username: value.username ?? null, pendingEmail: value.pendingEmail ?? null } as unknown as Account
    } catch (error) { if (error instanceof RequestError && error.status === 401) return null; throw error }
  }
  async list(archived = false, cursor?: string) {
    const result = object(await this.request(`/api/v1/drafts?state=${archived ? 'archived' : 'active'}&excludeAssetPack=paper-theatre-v1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`))
    if (!Array.isArray(result.drafts) || !(result.nextCursor === null || typeof result.nextCursor === 'string')) throw new Error('Invalid project list response.')
    return { drafts: result.drafts.map(summary), nextCursor: result.nextCursor as string | null }
  }
  async get(id: string, signal?: AbortSignal) { return readServerDraft(await this.request(`/api/v1/drafts/${encodeURIComponent(id)}`, undefined, 'GET', signal)) }
  async create(document: LevelDocumentV1 | LevelDocumentV2, requestId: string) { return readServerDraft(await this.request('/api/v1/drafts', { requestId, document })) }
  async save(id: string, expectedRevision: number, document: LevelDocumentV2) { return readServerDraft(await this.request(`/api/v1/drafts/${encodeURIComponent(id)}`, { expectedRevision, document }, 'PUT')) }
  async archive(draft: DraftSummary, archived: boolean) { return readServerDraft(await this.request(`/api/v1/drafts/${encodeURIComponent(draft.id)}/archive`, { expectedRevision: draft.revision, archived }, 'PATCH')) }
  async setAvatar(avatarId: AvatarId): Promise<void> {
    await this.request('/api/v1/me/avatar', { avatarId }, 'PATCH')
  }
  auth(path: string, body: Record<string, unknown>) { return this.request(`/api/auth/${path}`, body) }
}
export const localApi = new LocalApi()
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'The request could not be completed.' }
