import type { FastifyInstance, FastifyRequest } from 'fastify'
import { PUBLIC_PLAY_LIMITS, playtestToken } from '@journalocracy/contracts'
import type { Services } from '../services.js'
import { ApiError, uuid } from '../http/errors.js'
import { versionNumber } from '../publishing/input.js'

export async function publicPlayRoutes(app: FastifyInstance, services: Services, identity: (request: FastifyRequest) => Promise<{ id: string }>) {
  app.post<{ Params: { id: string; number: string } }>('/api/v1/community/publications/:id/versions/:number/play-grants', { bodyLimit: 1024 }, async (request, reply) => {
    await services.playtestThrottle.check('public-play-start-minute', request.ip, 20, 60, 'community')
    await services.playtestThrottle.check('public-play-start-hour', request.ip, 60, 3600, 'community')
    return reply.code(201).send(await services.publicPlays.start(uuid(request.params.id), versionNumber(request.params.number), request.body))
  })
  app.post<{ Params: { id: string } }>('/api/v1/community/play-grants/:id/results', { bodyLimit: PUBLIC_PLAY_LIMITS.resultBytes }, async (request, reply) => {
    await services.playtestThrottle.check('public-play-report', request.ip, 60, 60, 'community')
    const header = request.headers.authorization
    if (!header?.startsWith('Bearer ')) throw new ApiError(401, 'RESULT_CREDENTIAL_REQUIRED', 'A public result credential is required')
    let token: string
    try { token = playtestToken(header.slice(7)) } catch { throw new ApiError(400, 'INVALID_PUBLIC_PLAY', 'Invalid public result credential') }
    const result = await services.publicPlays.report(uuid(request.params.id), token, request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.get<{ Params: { id: string } }>('/api/v1/author/publications/:id/play-results', async request => services.publicPlays.results((await identity(request)).id, uuid(request.params.id), request.query))
}
