import Fastify, { type FastifyServerOptions } from 'fastify'
import type { Services } from './services.js'
import { productRoutes } from './http/routes.js'
import { ApiError } from './http/errors.js'
import { webRoutes } from './http/web.js'
import { ResendMail } from './mail/resend.js'

const healthResponseSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['status'],
  properties: {
    status: { type: 'string', const: 'ok' },
  },
} as const

export function buildApp(options: FastifyServerOptions = {}, services?: Services) {
  const app = Fastify({ bodyLimit: 2 * 1024 * 1024, ...options, trustProxy: services?.config.trustedProxies.length ? services.config.trustedProxies : false })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ApiError) {
      if (error.status === 429 && error.details && typeof error.details === 'object' && 'retryAfter' in error.details && typeof error.details.retryAfter === 'number') reply.header('Retry-After', error.details.retryAfter)
      return reply.code(error.status).send({ code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) })
    }
    const status = typeof error === 'object' && error !== null && 'statusCode' in error && typeof error.statusCode === 'number' && error.statusCode < 500 ? error.statusCode : 500
    if (status === 500) app.log.error({ code: 'REQUEST_FAILED', requestId: request.id }, 'Request failed')
    return reply.code(status).send({ code: status === 413 ? 'BODY_TOO_LARGE' : status === 500 ? 'INTERNAL_ERROR' : 'INVALID_REQUEST', message: status === 500 ? 'The request could not be completed' : 'Invalid request' })
  })

  if (services) {
    if (services.config.staticDirectory) app.register(async (web) => webRoutes(web, services.config.staticDirectory!))
    app.register(async (routes) => productRoutes(routes, services))
    app.addHook('onReady', async () => { await services.database.user.findFirst({ select: { username: true, emailEnabled: true } }); await services.database.emailChange.findFirst({ select: { userId: true } }); await services.database.draft.findFirst({ select: { id: true } }); await services.database.savedVersion.findFirst({ select: { id: true } }); await services.database.savedVersionRestore.findFirst({ select: { id: true } }); await services.database.playtestSession.findFirst({ select: { id: true } }); await services.database.publication.findFirst({ select: { id: true } }); await services.database.communityReport.findFirst({ select: { id: true } }); await services.database.publicationPlayGrant.findFirst({ select: { id: true } }); await services.database.publicationPlayResult.findFirst({ select: { id: true } }); await services.database.forumPost.findFirst({ select: { id: true } }); await services.database.forumComment.findFirst({ select: { id: true } }); await services.database.mapVote.findFirst({ select: { publicationId: true } }); await services.database.playerMapReview.findFirst({ select: { id: true } }); await services.database.communityContentReport.findFirst({ select: { id: true } }); await services.database.communityRankingSnapshot.findFirst({ select: { id: true } }) })
    app.addHook('onClose', async () => {
      try { if (services.mail instanceof ResendMail) await services.mail.stop(); else await services.mail.flush() } finally { await services.database.$disconnect() }
    })
    if (services.mail instanceof ResendMail) {
      const mail = services.mail
      app.addHook('onReady', async () => {
        await services.database.mailOutbox.findFirst({ select: { id: true } })
        mail.start(event => app.log.info(event, 'Transactional email delivery'))
      })
    }
    app.get('/api/v1/ready', async (_request, reply) => {
      await services.database.$queryRaw`SELECT 1`
      if (services.config.production) return { status: 'ready', mail: services.mail.healthy ? 'available' : 'degraded' }
      return services.mail.healthy ? { status: 'ready' } : reply.code(503).send({ status: 'mail_unavailable' })
    })
  }

  app.get(
    '/api/v1/health',
    {
      schema: {
        response: {
          200: healthResponseSchema,
        },
      },
    },
    async () => ({ status: 'ok' }),
  )

  return app
}
