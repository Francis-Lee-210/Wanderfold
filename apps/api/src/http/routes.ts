import type { FastifyInstance, FastifyRequest } from 'fastify'
import cors from '@fastify/cors'
import { avatarPath, isAvatarId } from '@journalocracy/contracts'
import { fromNodeHeaders } from 'better-auth/node'
import type { Services } from '../services.js'
import { ApiError, exactBody, revision, uuid } from './errors.js'
import { savedVersionRoutes } from '../versions/routes.js'
import { playtestRoutes } from '../playtests/routes.js'
import { publishingRoutes } from '../publishing/routes.js'
import { publicPlayRoutes } from '../public-play/routes.js'
import { accountView } from '../auth/identity.js'
import { excludedAssetPack } from '../snapshots/list-filter.js'
import { communityRoutes } from '../community/routes.js'

export async function productRoutes(app: FastifyInstance, services: Services) {
  const { config, auth, drafts } = services
  // With required email verification Better Auth answers a known, an unknown
  // and an existing address with the same accepted reply, and it only writes
  // mail for the address that needs it. Turning this request's capture failure
  // into an error reply would therefore report whether an account exists, or
  // already existed, so these routes keep the accepted reply and let the
  // verified failure reach operators through the /api/v1/ready health surface
  // and the request log instead.
  const mailRoutes = ['/api/auth/sign-up/email', '/api/auth/sign-up/identity', '/api/auth/sign-in/identity', '/api/auth/sign-in/email', '/api/auth/account/email', '/api/auth/send-verification-email', '/api/auth/request-password-reset']
  const exposedAuthPaths = new Set([
    '/sign-up/email', '/sign-in/email', '/sign-out', '/verify-email', '/send-verification-email', '/request-password-reset', '/reset-password',
    '/sign-up/identity', '/sign-in/identity', '/account/username', '/account/email', '/account/password', '/confirm-email',
  ])
  await app.register(cors, { origin: [config.webOrigin, config.authUrl], credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'X-Swaybound-Account', 'Authorization'] })
  app.addHook('onRequest', async (request, reply) => {
    reply.headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' })
    if (request.headers.host !== new URL(config.authUrl).host) throw new ApiError(403, 'HOST_NOT_ALLOWED', 'Use the configured API host')
    if (request.method !== 'GET' && request.method !== 'OPTIONS' && ![config.webOrigin, config.authUrl].includes(request.headers.origin ?? '')) throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'Use the configured application origin')
  })

  const authHeaders = (request: FastifyRequest) => {
    const headers = fromNodeHeaders(request.headers)
    // Fastify trusts only the explicitly configured proxy CIDRs. Always
    // overwrite the client-supplied authentication IP header with its result.
    headers.set('x-swaybound-client-ip', request.ip)
    return headers
  }
  const user = async (request: FastifyRequest) => {
    const session = await auth.api.getSession({ headers: authHeaders(request) })
    if (!session) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue')
    const current = await services.database.user.findUnique({ where: { id: session.user.id } })
    if (!current) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue')
    if (current.emailEnabled && !current.emailVerified) throw new ApiError(403, 'EMAIL_UNVERIFIED', 'Verify your email first')
    // A browser tab may hold an old account's map after another tab changes
    // their shared session cookie. This is a precondition, never authority.
    const expectedAccount = request.headers['x-swaybound-account']
    if (expectedAccount !== undefined && expectedAccount !== session.user.id) throw new ApiError(409, 'SESSION_CHANGED', 'The signed-in account changed. Return to account access before continuing.')
    return current
  }

  app.route({ method: ['GET', 'POST'], url: '/api/auth/*', handler: async (request, reply) => {
    const path = new URL(request.url, config.authUrl).pathname.slice('/api/auth'.length)
    if (!exposedAuthPaths.has(path) && !/^\/reset-password\/[A-Za-z0-9_-]+$/.test(path)) throw new ApiError(404, 'NOT_FOUND', 'Authentication route not found')
    // Preserve the old email-login URL while sharing the identity endpoint's
    // session/revocation race check and combined login throttle.
    const legacyEmailLogin = path === '/sign-in/email' && request.method === 'POST'
    const scopedPasswordReset = path === '/reset-password' && request.method === 'POST'
    const scopedResetRequest = path === '/request-password-reset' && request.method === 'POST'
    const legacyInput = request.body && typeof request.body === 'object' ? request.body as Record<string, unknown> : {}
    const authBody = legacyEmailLogin ? { identifier: legacyInput.email, password: legacyInput.password, ...(legacyInput.callbackURL === undefined ? {} : { callbackURL: legacyInput.callbackURL }) } : request.body
    const authUrl = new URL(request.url, config.authUrl)
    if (legacyEmailLogin) authUrl.pathname = '/api/auth/sign-in/identity'
    if (scopedPasswordReset) authUrl.pathname = '/api/auth/reset-identity-password'
    if (scopedResetRequest) authUrl.pathname = '/api/auth/request-identity-password-reset'
    const { result: response, flush: flushRequestMail } = await services.mail.withRequest(() => auth.handler(new Request(authUrl, { method: request.method, headers: authHeaders(request), ...(authBody === undefined ? {} : { body: JSON.stringify(authBody) }) })))
    // Better Auth may swallow mail callback errors, so confirm durable mail
    // persistence. Its outcome never changes the reply: it is identical for
    // every address, so a per-request error would expose account existence.
    if (request.method === 'POST' && mailRoutes.includes(`/api/auth${path}`)) {
      try { await flushRequestMail() }
      catch { request.log.error({ code: 'MAIL_DELIVERY_UNAVAILABLE', requestId: request.id }, 'Mail persistence failed; the reply was kept account-neutral') }
    }
    reply.code(response.status)
    for (const [key, value] of response.headers) if (key !== 'set-cookie') reply.header(key, value)
    const cookies = response.headers.getSetCookie()
    if (cookies.length) reply.header('set-cookie', cookies)
    return reply.send(await response.text())
  } })

  app.get('/api/v1/me', async (request) => {
    const current = await user(request)
    return accountView(services.database, config, current.id)
  })
  app.patch('/api/v1/me/avatar', async request => {
    const current = await user(request)
    const body = exactBody(request.body, ['avatarId'])
    if (!isAvatarId(body.avatarId)) throw new ApiError(400, 'INVALID_AVATAR', 'Choose an avatar from the collection')
    await services.database.user.update({ where: { id: current.id }, data: { image: body.avatarId === 'app-icon' ? null : avatarPath(body.avatarId) } })
    return accountView(services.database, config, current.id)
  })
  app.get('/api/v1/drafts', async (request) => {
    const current = await user(request)
    const query = request.query as Record<string, unknown>
    if (Object.keys(query).some((key) => !['state', 'limit', 'cursor', 'excludeAssetPack'].includes(key))) throw new ApiError(400, 'INVALID_QUERY', 'Unexpected list query')
    const state = query.state ?? 'active'
    const limit = Number(query.limit ?? 20)
    if (!['active', 'archived'].includes(String(state)) || !Number.isInteger(limit) || limit < 1 || limit > 50) throw new ApiError(400, 'INVALID_QUERY', 'Invalid list state or page size')
    return drafts.list(current.id, state === 'archived', limit, query.cursor === undefined ? undefined : uuid(query.cursor), excludedAssetPack(query.excludeAssetPack))
  })
  app.post('/api/v1/drafts', async (request, reply) => {
    const current = await user(request)
    const body = exactBody(request.body, ['requestId', 'document'])
    const result = await drafts.create(current.id, uuid(body.requestId), body.document)
    return reply.code(result.created ? 201 : 200).send(result.draft)
  })
  app.get<{ Params: { id: string } }>('/api/v1/drafts/:id', async (request) => drafts.get((await user(request)).id, uuid(request.params.id)))
  app.put<{ Params: { id: string } }>('/api/v1/drafts/:id', async (request) => {
    const current = await user(request)
    const body = exactBody(request.body, ['expectedRevision', 'document'])
    return drafts.save(current.id, uuid(request.params.id), revision(body.expectedRevision), body.document)
  })
  app.patch<{ Params: { id: string } }>('/api/v1/drafts/:id/archive', async (request) => {
    const current = await user(request)
    const body = exactBody(request.body, ['expectedRevision', 'archived'])
    if (typeof body.archived !== 'boolean') throw new ApiError(400, 'INVALID_REQUEST', 'Expected an archive state')
    return drafts.archive(current.id, uuid(request.params.id), revision(body.expectedRevision), body.archived)
  })
  await savedVersionRoutes(app, services, user)
  await playtestRoutes(app, services, user)
  await publishingRoutes(app, services, user)
  await publicPlayRoutes(app, services, user)
  await communityRoutes(app, services, user)
}
