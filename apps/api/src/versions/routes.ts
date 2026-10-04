import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Services } from '../services.js'
import { ApiError, exactBody, revision, uuid } from '../http/errors.js'
import { excludedAssetPack } from '../snapshots/list-filter.js'
import { versionText } from './store.js'

type Params = { id: string; versionId: string }
export async function savedVersionRoutes(app: FastifyInstance, services: Services, user: (request: FastifyRequest) => Promise<{ id: string }>) {
  app.post<{ Params: Params }>('/api/v1/drafts/:id/saved-versions', async (request, reply) => {
    const owner = await user(request)
    const body = exactBody(request.body, ['requestId', 'expectedRevision', 'name', 'notes'])
    const result = await services.versions.capture(owner.id, uuid(request.params.id), { requestId: uuid(body.requestId), expectedRevision: revision(body.expectedRevision), ...versionText(body.name, body.notes) })
    return reply.code(result.created ? 201 : 200).send(result.version)
  })
  app.get<{ Params: Params }>('/api/v1/drafts/:id/saved-versions', async request => {
    const owner = await user(request)
    const query = request.query as Record<string, unknown>
    const limit = Number(query.limit ?? 10)
    if (Object.keys(query).some(key => !['limit', 'cursor', 'excludeAssetPack'].includes(key)) || !Number.isInteger(limit) || limit < 1 || limit > 20) throw new ApiError(400, 'INVALID_QUERY', 'Use a Saved Versions page size of 1–20')
    return services.versions.list(owner.id, uuid(request.params.id), limit, query.cursor === undefined ? undefined : uuid(query.cursor), excludedAssetPack(query.excludeAssetPack))
  })
  app.get<{ Params: Params }>('/api/v1/drafts/:id/saved-versions/:versionId', async request => services.versions.get((await user(request)).id, uuid(request.params.id), uuid(request.params.versionId)))
  app.post<{ Params: Params }>('/api/v1/drafts/:id/saved-versions/:versionId/restore', async request => {
    const owner = await user(request)
    const body = exactBody(request.body, ['requestId', 'expectedRevision'])
    return services.versions.restore(owner.id, uuid(request.params.id), uuid(request.params.versionId), { requestId: uuid(body.requestId), expectedRevision: revision(body.expectedRevision) })
  })
}
