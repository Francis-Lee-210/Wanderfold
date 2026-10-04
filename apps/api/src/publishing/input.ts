import { CHANNELS, COMMUNITY_REPORT_CATEGORIES, PUBLICATION_DIFFICULTIES } from '@journalocracy/contracts'
import type { ChannelSource } from '@journalocracy/contracts'
import { excludedAssetPack } from '../snapshots/list-filter.js'
import { ApiError, exactBody, revision, uuid } from '../http/errors.js'

export function versionNumber(value: string) {
  if (!/^[1-9][0-9]{0,2}$/.test(value) || Number(value) > 200) throw new ApiError(400, 'INVALID_VERSION', 'Expected a publication version from 1 to 200')
  return Number(value)
}

export function textField(value: unknown, name: string, minimum: number, maximum: number) {
  const forbiddenControl = typeof value === 'string' && [...value].some(character => { const code = character.charCodeAt(0); return code === 127 || (code < 32 && ![9, 10, 13].includes(code)) })
  if (typeof value !== 'string' || value.length > maximum || value.trim().length < minimum || forbiddenControl) throw new ApiError(400, 'INVALID_PUBLICATION_INPUT', `${name} must contain ${minimum}–${maximum} characters without control codes`)
  return value.trim()
}
export function choice<T extends string>(value: unknown, choices: readonly T[]): T {
  if (typeof value !== 'string' || !choices.includes(value as T)) throw new ApiError(400, 'INVALID_PUBLICATION_INPUT', 'Choose a supported value')
  return value as T
}
export function profileInput(value: unknown) {
  const body = exactBody(value, ['expectedRevision', 'displayName', 'bio'])
  return { expectedRevision: body.expectedRevision === 0 ? 0 : revision(body.expectedRevision), displayName: textField(body.displayName, 'Display name', 1, 60), bio: textField(body.bio, 'Biography', 0, 600) }
}
export function submissionInput(value: unknown) {
  const body = exactBody(value, ['expectedRevision', 'requestId', 'description', 'difficulty'])
  return { expectedRevision: revision(body.expectedRevision), requestId: uuid(body.requestId), description: textField(body.description, 'Description', 1, 1200), difficulty: choice(body.difficulty, PUBLICATION_DIFFICULTIES) }
}
export function reportInput(value: unknown) {
  const body = exactBody(value, ['category', 'details'])
  return { category: choice(body.category, COMMUNITY_REPORT_CATEGORIES), details: textField(body.details, 'Report details', 5, 1000) }
}
export function listInput(value: unknown, allowed: readonly string[] = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'INVALID_QUERY', 'Invalid list query')
  const query = value as Record<string, unknown>
  if (Object.keys(query).some(key => !['cursor', 'excludeAssetPack', ...allowed].includes(key))) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected list query')
  return { query, cursor: query.cursor === undefined ? undefined : uuid(query.cursor), excludeAssetPack: excludedAssetPack(query.excludeAssetPack) }
}
export function browseInput(value: unknown) {
  const { query, cursor, excludeAssetPack } = listInput(value, ['q', 'difficulty', 'source', 'author', 'avatars'])
  return {
    cursor,
    excludeAssetPack,
    avatars: avatarProjection(query.avatars),
    search: query.q === undefined ? undefined : textField(query.q, 'Search', 0, 80),
    difficulty: query.difficulty === undefined ? undefined : choice(query.difficulty, PUBLICATION_DIFFICULTIES),
    source: query.source === undefined ? undefined : choice(query.source, Object.keys(CHANNELS) as ChannelSource[]),
    author: query.author === undefined ? undefined : uuid(query.author),
  }
}

// Public-play clients validate exact author keys; the Web opts into portraits.
export function avatarProjection(value: unknown) {
  if (value === undefined) return false
  if (value === '1') return true
  throw new ApiError(400, 'INVALID_QUERY', 'Expected avatars=1')
}
export function avatarQuery(value: unknown) {
  const query = value as Record<string, unknown>
  if (Object.keys(query).some(key => key !== 'avatars')) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected portrait query')
  return avatarProjection(query.avatars)
}
