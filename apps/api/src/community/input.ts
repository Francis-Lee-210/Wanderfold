import { excludedAssetPack } from '../snapshots/list-filter.js'
import { ApiError, exactBody, revision, uuid } from '../http/errors.js'

export function communityText(value: unknown, label: string, minimum: number, maximum: number) {
  const controls = typeof value === 'string' && [...value].some(character => {
    const code = character.charCodeAt(0)
    return code === 127 || (code < 32 && ![9, 10, 13].includes(code))
  })
  if (typeof value !== 'string' || value.length > maximum || value.trim().length < minimum || controls) {
    throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', `${label} must contain ${minimum}–${maximum} characters`)
  }
  return value.trim()
}

function listQuery(value: unknown, allowed: readonly string[] = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'INVALID_QUERY', 'Invalid list query')
  const query = value as Record<string, unknown>
  if (Object.keys(query).some(key => !['cursor', 'limit', 'excludeAssetPack', ...allowed].includes(key))) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected list query')
  if (query.limit !== undefined && typeof query.limit !== 'string' && typeof query.limit !== 'number') throw new ApiError(400, 'INVALID_QUERY', 'Page size must be between 1 and 50')
  const limit = query.limit === undefined ? 20 : Number(query.limit)
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ApiError(400, 'INVALID_QUERY', 'Page size must be between 1 and 50')
  return { limit, query, excludeAssetPack: excludedAssetPack(query.excludeAssetPack) }
}

export function pageInput(value: unknown) {
  const { limit, query, excludeAssetPack } = listQuery(value)
  return { limit, cursor: query.cursor === undefined ? undefined : uuid(query.cursor), ...(excludeAssetPack ? { excludeAssetPack } : {}) }
}

export function postPageInput(value: unknown) {
  const { limit, query, excludeAssetPack } = listQuery(value, ['q', 'author', 'publication'])
  return {
    limit,
    ...(excludeAssetPack ? { excludeAssetPack } : {}),
    cursor: query.cursor === undefined ? undefined : uuid(query.cursor),
    search: query.q === undefined ? undefined : communityText(query.q, 'Search', 0, 80) || undefined,
    author: query.author === undefined ? undefined : communityText(query.author, 'Public author name', 0, 60) || undefined,
    publication: query.publication === undefined ? undefined : uuid(query.publication),
  }
}

export function floorPageInput(value: unknown) {
  const { limit, query } = listQuery(value, ['aroundFloor', 'afterFloor'])
  const references = ['cursor', 'aroundFloor', 'afterFloor'].filter(key => query[key] !== undefined)
  if (references.length > 1) throw new ApiError(400, 'INVALID_QUERY', 'Choose one floor reference')
  if (!references.length) return { limit, afterFloor: 0 }
  const key = references[0]
  const raw = query[key]
  const floor = typeof raw === 'string' && /^(0|[1-9]\d*)$/.test(raw) ? Number(raw) : NaN
  if (!Number.isSafeInteger(floor) || floor < (key === 'afterFloor' ? 0 : 1) || floor > 2147483646) {
    throw new ApiError(400, key === 'aroundFloor' ? 'INVALID_QUERY' : 'INVALID_CURSOR', 'Invalid floor reference')
  }
  return { limit, afterFloor: key === 'aroundFloor' ? Math.max(0, floor - Math.floor(limit / 2) - 1) : floor }
}

export function postInput(value: unknown) {
  const body = exactBody(value, ['requestId', 'title', 'body', 'linkedPublicationId', 'linkedVersionId'])
  const linkedPublicationId = body.linkedPublicationId === null ? null : uuid(body.linkedPublicationId)
  const linkedVersionId = body.linkedVersionId === null ? null : uuid(body.linkedVersionId)
  if ((linkedPublicationId === null) !== (linkedVersionId === null)) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Choose both a public map and a version')
  return { requestId: uuid(body.requestId), title: communityText(body.title, 'Title', 1, 120), body: communityText(body.body, 'Post', 1, 10000), linkedPublicationId, linkedVersionId }
}

export function commentInput(value: unknown) {
  const body = exactBody(value, ['requestId', 'body', 'replyToCommentId'])
  return { requestId: uuid(body.requestId), body: communityText(body.body, 'Comment', 1, 3000), replyToCommentId: body.replyToCommentId === null ? null : uuid(body.replyToCommentId) }
}

export function editInput(value: unknown) {
  const body = exactBody(value, ['expectedRevision', 'title', 'body'])
  return { expectedRevision: revision(body.expectedRevision), ...(body.title === undefined ? {} : { title: communityText(body.title, 'Title', 1, 120) }), ...(body.body === undefined ? {} : { body: communityText(body.body, 'Body', 1, 10000) }) }
}

export function commentEditInput(value: unknown) {
  const body = exactBody(value, ['expectedRevision', 'body'])
  return { expectedRevision: revision(body.expectedRevision), body: communityText(body.body, 'Comment', 1, 3000) }
}

export function playerReviewInput(value: unknown) {
  const body = exactBody(value, ['expectedRevision', 'rating', 'body'])
  if (!Number.isInteger(body.rating) || Number(body.rating) < 1 || Number(body.rating) > 5) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Rating must be between 1 and 5')
  const expectedRevision = body.expectedRevision === 0 ? 0 : revision(body.expectedRevision)
  return { expectedRevision, rating: Number(body.rating), body: communityText(body.body, 'Review', 1, 2000) }
}

export function reportInput(value: unknown) {
  const body = exactBody(value, ['reason', 'details'])
  if (typeof body.reason !== 'string' || !['spam', 'harassment', 'inappropriate', 'other'].includes(body.reason)) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Choose a supported report reason')
  return { reason: body.reason, details: communityText(body.details, 'Details', 5, 1000) }
}

export function resolutionInput(value: unknown) {
  const body = exactBody(value, ['status', 'resolution'])
  if (!['dismissed', 'action_taken'].includes(String(body.status))) throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Choose a report resolution')
  return { status: String(body.status), resolution: communityText(body.resolution, 'Resolution', 5, 1000) }
}
