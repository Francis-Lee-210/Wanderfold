import type { FastifyInstance, FastifyRequest } from 'fastify'
import { PLAYTEST_LIMITS, playtestToken, PlaytestValidationError } from '@journalocracy/contracts'
import type { Services } from '../services.js'
import { excludedAssetPack } from '../snapshots/list-filter.js'
import { ApiError, exactBody, revision, uuid } from '../http/errors.js'

type Owner = (request: FastifyRequest) => Promise<{ id: string }>
export async function playtestRoutes(app: FastifyInstance, services: Services, owner: Owner) {
  const { playtests, playtestThrottle, config } = services
  const token = (value: unknown) => { try { return playtestToken(value) } catch (error) { if (error instanceof PlaytestValidationError) throw new ApiError(400, 'INVALID_PLAYTEST_CREDENTIAL', error.message); throw error } }
  app.post('/api/v1/playtest-sessions', { bodyLimit: 1024 }, async (request, reply) => {
    const current = await owner(request)
    await playtestThrottle.check('create', current.id, 20)
    const body = exactBody(request.body, ['draftId', 'expectedRevision', 'requestId'])
    const result = await playtests.create(current.id, uuid(body.draftId), revision(body.expectedRevision), uuid(body.requestId))
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.get<{ Params: { id: string } }>('/api/v1/drafts/:id/playtest-sessions', async request => {
    const current = await owner(request)
    const query = request.query as Record<string, unknown>
    if (Object.keys(query).some(key => !['cursor', 'excludeAssetPack'].includes(key))) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected playtest list query')
    return playtests.list(current.id, uuid(request.params.id), query.cursor === undefined ? undefined : uuid(query.cursor), excludedAssetPack(query.excludeAssetPack))
  })
  app.get<{ Params: { id: string } }>('/api/v1/playtest-sessions/:id', async request => playtests.get((await owner(request)).id, uuid(request.params.id)))
  app.post<{ Params: { id: string } }>('/api/v1/playtest-sessions/:id/revoke', { bodyLimit: 128 }, async request => {
    const current = await owner(request); exactBody(request.body, [])
    return playtests.revoke(current.id, uuid(request.params.id))
  })
  app.post('/api/v1/playtest-sessions/resolve', { bodyLimit: 256 }, async request => {
    // Actual socket IP, never forwarded/claimed client identifiers.
    await playtestThrottle.check('resolve-minute', request.ip, config.playtestResolveLimit)
    await playtestThrottle.check('resolve-hour', request.ip, config.playtestResolveLimit * 6, 3600)
    if (request.body === null || typeof request.body !== 'object' || Array.isArray(request.body)) throw new ApiError(400, 'INVALID_PLAYTEST_CREDENTIAL', 'Enter exactly one PIN or QR token')
    const body = request.body as Record<string, unknown>
    if (Object.hasOwn(body, 'pin')) {
      exactBody(body, ['pin'])
      if (typeof body.pin !== 'string' || !/^\d{6}$/.test(body.pin)) throw new ApiError(400, 'INVALID_PLAYTEST_CREDENTIAL', 'Enter a six-digit PIN')
      return playtests.resolve({ pin: body.pin })
    }
    exactBody(body, ['token'])
    return playtests.resolve({ token: token(body.token) })
  })
  app.post<{ Params: { id: string } }>('/api/v1/playtest-sessions/:id/results', { bodyLimit: PLAYTEST_LIMITS.resultBytes }, async (request, reply) => {
    await playtestThrottle.check('report', request.ip, 60)
    const header = request.headers.authorization
    if (!header?.startsWith('Bearer ')) throw new ApiError(401, 'RESULT_CREDENTIAL_REQUIRED', 'A playtest result credential is required')
    const result = await playtests.report(uuid(request.params.id), token(header.slice(7)), request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
}
