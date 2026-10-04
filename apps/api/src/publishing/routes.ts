import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Services } from '../services.js'
import { exactBody, uuid } from '../http/errors.js'
import { avatarQuery, listInput, versionNumber } from './input.js'

type Identity = (request: FastifyRequest) => Promise<{ id: string }>
type IdParams = { Params: { id: string } }
type VersionParams = { Params: { id: string; number: string } }

export async function publishingRoutes(app: FastifyInstance, services: Services, identity: Identity) {
  const { publishing, playtestThrottle } = services
  const write = async (request: FastifyRequest, scope: string, limit = 30, seconds = 60) => {
    const current = await identity(request)
    await playtestThrottle.check(`community-${scope}`, current.id, limit, seconds, 'community')
    return current.id
  }
  const readPublic = async (request: FastifyRequest) => {
    await playtestThrottle.check('community-read', request.ip, 180, 60, 'community')
  }
  app.get('/api/v1/author-profile', async request => publishing.profile((await identity(request)).id))
  app.put('/api/v1/author-profile', { bodyLimit: 8192 }, async request => publishing.saveProfile(await write(request, 'profile'), request.body))
  app.get('/api/v1/author/publications', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.ownPublications(user.id, query.cursor, query.excludeAssetPack) })
  app.get<IdParams>('/api/v1/drafts/:id/publication', async request => publishing.forDraft((await identity(request)).id, uuid(request.params.id)))
  app.post<IdParams>('/api/v1/drafts/:id/submissions', { bodyLimit: 8192 }, async (request, reply) => {
    const result = await publishing.submit(await write(request, 'submit', 30, 3600), uuid(request.params.id), request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.get<IdParams>('/api/v1/author/publications/:id/submissions', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.submissions(user.id, uuid(request.params.id), query.cursor, query.excludeAssetPack) })
  app.get<IdParams>('/api/v1/submissions/:id', async request => publishing.inspect((await identity(request)).id, uuid(request.params.id)))
  app.post<IdParams>('/api/v1/submissions/:id/withdraw', { bodyLimit: 128 }, async request => {
    exactBody(request.body, [])
    return publishing.withdraw(await write(request, 'withdraw'), uuid(request.params.id))
  })
  app.patch<IdParams>('/api/v1/author/publications/:id/visibility', { bodyLimit: 256 }, async request => publishing.visibility(await write(request, 'visibility'), uuid(request.params.id), request.body))
  app.get<IdParams>('/api/v1/publications/:id/events', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.events(user.id, uuid(request.params.id), query.cursor, query.excludeAssetPack) })

  app.get('/api/v1/community/publications', async request => { await readPublic(request); return publishing.browse(request.query) })
  app.get<IdParams>('/api/v1/community/authors/:id', async request => { await readPublic(request); return publishing.publicAuthor(uuid(request.params.id)) })
  app.get<IdParams>('/api/v1/community/publications/:id', async request => { await readPublic(request); return publishing.publicVersion(uuid(request.params.id), undefined, avatarQuery(request.query)) })
  app.get<IdParams>('/api/v1/community/publications/:id/versions', async request => { await readPublic(request); const query = listInput(request.query); return publishing.publicHistory(uuid(request.params.id), query.cursor, query.excludeAssetPack) })
  app.get<VersionParams>('/api/v1/community/publications/:id/versions/:number', async request => { await readPublic(request); return publishing.publicVersion(uuid(request.params.id), versionNumber(request.params.number), avatarQuery(request.query)) })
  app.post<VersionParams>('/api/v1/community/publications/:id/versions/:number/reports', { bodyLimit: 8192 }, async (request, reply) => {
    const result = await publishing.report(await write(request, 'report', 20, 86400), uuid(request.params.id), versionNumber(request.params.number), request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.get('/api/v1/community/my-reports', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.reports(user.id, query.cursor, false, query.excludeAssetPack) })

  app.get('/api/v1/moderation/submissions', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.reviewQueue(user.id, query.cursor, query.excludeAssetPack) })
  app.get('/api/v1/moderation/blocked-publications', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.blockedPublications(user.id, query.cursor, query.excludeAssetPack) })
  app.post<IdParams>('/api/v1/moderation/submissions/:id/decision', { bodyLimit: 8192 }, async request => publishing.decide(await write(request, 'decision'), uuid(request.params.id), request.body))
  app.patch<IdParams>('/api/v1/moderation/publications/:id/visibility', { bodyLimit: 8192 }, async request => publishing.visibility(await write(request, 'moderation'), uuid(request.params.id), request.body, true))
  app.get('/api/v1/moderation/reports', async request => { const user = await identity(request); const query = listInput(request.query); return publishing.reports(user.id, query.cursor, true, query.excludeAssetPack) })
  app.post<IdParams>('/api/v1/moderation/reports/:id/resolution', { bodyLimit: 8192 }, async request => publishing.resolveReport(await write(request, 'resolution'), uuid(request.params.id), request.body))
}
