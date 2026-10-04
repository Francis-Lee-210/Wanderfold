import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Services } from '../services.js'
import { ApiError, exactBody, revision, uuid } from '../http/errors.js'
import { excludedAssetPack } from '../snapshots/list-filter.js'
import { versionNumber } from '../publishing/input.js'

type IdParams = { Params: { id: string } }
type PostParams = { Params: { id: string; postId: string } }
type VersionParams = { Params: { id: string; number: string } }
type ItemParams = { Params: { type: string; id: string } }

export async function communityRoutes(app: FastifyInstance, services: Services, identity: (request: FastifyRequest) => Promise<{ id: string }>) {
  const { community, playtestThrottle } = services
  const write = async (request: FastifyRequest, scope: string, limit = 30, seconds = 600) => {
    const current = await identity(request)
    await playtestThrottle.check(`community-${scope}`, current.id, limit, seconds, 'community')
    return current.id
  }
  const read = async (request: FastifyRequest) => playtestThrottle.check('community-read', request.ip, 180, 60, 'community')

  app.get('/api/v1/community/forum/posts', async request => { await read(request); return community.listPosts(request.query) })
  app.post('/api/v1/community/forum/posts', { bodyLimit: 65536 }, async (request, reply) => {
    const result = await community.createPost(await write(request, 'post', 5), request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.get<IdParams>('/api/v1/community/forum/posts/:id', async request => { await read(request); return community.getPost(uuid(request.params.id), undefined, excludedAssetPack((request.query as Record<string, unknown>).excludeAssetPack)) })
  app.get<IdParams>('/api/v1/community/forum/posts/:id/mine', async request => community.getPost(uuid(request.params.id), await write(request, 'forum-private-read', 180, 60), excludedAssetPack((request.query as Record<string, unknown>).excludeAssetPack)))
  app.patch<IdParams>('/api/v1/community/forum/posts/:id', { bodyLimit: 65536 }, async request => community.editPost(await write(request, 'post-edit'), uuid(request.params.id), request.body))
  app.delete<IdParams>('/api/v1/community/forum/posts/:id', async request => {
    const body = exactBody(request.body, ['expectedRevision'])
    const current = await community.deletePost(await write(request, 'post-delete'), uuid(request.params.id), revision(body.expectedRevision))
    return current
  })
  app.get<PostParams>('/api/v1/community/forum/posts/:postId/comments', async request => { await read(request); return community.listComments(uuid(request.params.postId), request.query) })
  app.get<PostParams>('/api/v1/community/forum/posts/:postId/comments/mine', async request => community.listComments(uuid(request.params.postId), request.query, await write(request, 'forum-private-read', 180, 60)))
  app.post<PostParams>('/api/v1/community/forum/posts/:postId/comments', { bodyLimit: 24576 }, async (request, reply) => {
    const result = await community.createComment(await write(request, 'comment'), uuid(request.params.postId), request.body)
    return reply.code(result.created ? 201 : 200).send(result)
  })
  app.patch<IdParams>('/api/v1/community/forum/comments/:id', { bodyLimit: 24576 }, async request => community.editComment(await write(request, 'comment-edit'), uuid(request.params.id), request.body))
  app.delete<IdParams>('/api/v1/community/forum/comments/:id', async request => { const body = exactBody(request.body, ['expectedRevision']); return community.deleteComment(await write(request, 'comment-delete'), uuid(request.params.id), revision(body.expectedRevision)) })

  app.get<IdParams>('/api/v1/community/publications/:id/feedback', async request => { await read(request); return community.feedback(uuid(request.params.id)) })
  app.get<IdParams>('/api/v1/community/publications/:id/my-feedback', async request => community.feedback(uuid(request.params.id), await write(request, 'feedback-read', 180, 60)))
  app.put<IdParams>('/api/v1/community/publications/:id/vote', { bodyLimit: 256 }, async request => {
    const userId = await write(request, 'vote', 60, 600)
    const body = exactBody(request.body, ['voted'])
    if (typeof body.voted !== 'boolean') throw new ApiError(400, 'INVALID_COMMUNITY_INPUT', 'Expected a boolean vote state')
    return community.vote(userId, uuid(request.params.id), body.voted)
  })
  app.get<VersionParams>('/api/v1/community/publications/:id/versions/:number/player-reviews', async request => { await read(request); return community.reviews(uuid(request.params.id), versionNumber(request.params.number), request.query) })
  app.get<VersionParams>('/api/v1/community/publications/:id/versions/:number/my-review', async request => community.reviews(uuid(request.params.id), versionNumber(request.params.number), request.query, await write(request, 'review-read', 180, 60)))
  app.put<VersionParams>('/api/v1/community/publications/:id/versions/:number/my-review', { bodyLimit: 24576 }, async request => community.saveReview(await write(request, 'review', 30, 600), uuid(request.params.id), versionNumber(request.params.number), request.body))
  app.delete<VersionParams>('/api/v1/community/publications/:id/versions/:number/my-review', async request => community.saveReview(await write(request, 'review-delete'), uuid(request.params.id), versionNumber(request.params.number), request.body, true))

  app.get('/api/v1/community/rankings', async request => { await read(request); return community.rankings(request.query) })
  app.post<ItemParams>('/api/v1/community/content/:type/:id/reports', { bodyLimit: 8192 }, async request => community.report(await write(request, 'content-report', 10, 86400), request.params.type, uuid(request.params.id), request.body))
  app.get('/api/v1/moderation/community-reports', async request => community.contentReports(await write(request, 'content-moderation-read', 180, 60), request.query))
  app.post<IdParams>('/api/v1/moderation/community-reports/:id/resolution', { bodyLimit: 4096 }, async request => community.resolveContentReport(await write(request, 'content-moderation'), uuid(request.params.id), request.body))
  app.patch<ItemParams>('/api/v1/moderation/community-content/:type/:id/visibility', { bodyLimit: 4096 }, async request => community.moderate(await write(request, 'content-visibility'), request.params.type, uuid(request.params.id), request.body))
}
