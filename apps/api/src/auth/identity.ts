import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { BetterAuthPlugin } from 'better-auth'
import { APIError, createAuthEndpoint, createEmailVerificationToken, getSessionFromCtx } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'
import { avatarIdFromImage, isCreationPasswordValid, PASSWORD_POLICY_ERROR } from '@journalocracy/contracts'
import type { AppConfig } from '../config.js'
import type { Database } from '../database.js'
import type { Prisma, User } from '../generated/prisma/client.js'
import type { MailCapture } from '../mail/capture.js'
import { mailSubjects } from '../mail/template.js'

export const INTERNAL_EMAIL_DOMAIN = 'identity.swaybound.invalid'
const acceptedRegistration = { status: true, message: 'Account request accepted. Sign in to continue; verify your email first if you supplied one.' }
const invalidCredentials = () => new APIError('UNAUTHORIZED', { code: 'INVALID_CREDENTIALS', message: 'Incorrect username, email or password' })
const invalidCurrentPassword = () => new APIError('BAD_REQUEST', { code: 'INVALID_CURRENT_PASSWORD', message: 'The current password is incorrect' })
type PasswordService = { hash(value: string): Promise<string>; verify(value: { hash: string; password: string }): Promise<boolean> }

function body(value: unknown, required: readonly string[], optional: readonly string[] = []): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || required.some(key => !Object.hasOwn(value, key)) || Object.keys(value).some(key => ![...required, ...optional].includes(key))) {
    throw new APIError('BAD_REQUEST', { code: 'INVALID_REQUEST', message: 'Unexpected request fields' })
  }
  return value as Record<string, unknown>
}

export function normalizeUsername(value: unknown): string {
  if (typeof value !== 'string') throw new APIError('BAD_REQUEST', { code: 'INVALID_USERNAME', message: 'Choose a username with 3–30 letters, numbers, dots, underscores or hyphens, starting with a letter or number' })
  const username = value.trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9_.-]{2,29}$/.test(username)) throw new APIError('BAD_REQUEST', { code: 'INVALID_USERNAME', message: 'Choose a username with 3–30 letters, numbers, dots, underscores or hyphens, starting with a letter or number' })
  return username
}

export function isInternalEmail(value: string): boolean { return value.toLowerCase().endsWith(`@${INTERNAL_EMAIL_DOMAIN}`) }

export function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL', message: 'Enter a valid email address' })
  const email = value.trim().toLowerCase()
  // Same intentionally conventional address format as the provider's email
  // endpoint. Internal adapter addresses are never usable login/recovery IDs.
  if (email.length > 254 || !/^(?!\.)(?!.*\.\.)[a-z0-9_'+.-]*[a-z0-9_+-]@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email) || isInternalEmail(email)) {
    throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL', message: 'Enter a valid email address' })
  }
  return email
}

function password(value: unknown, creating = false): string {
  if (typeof value !== 'string' || !value || value.length > 128 || (creating && !isCreationPasswordValid(value))) {
    throw new APIError('BAD_REQUEST', { code: creating ? 'INVALID_PASSWORD_POLICY' : 'INVALID_PASSWORD', message: creating ? PASSWORD_POLICY_ERROR : 'Enter your password' })
  }
  return value
}

function callbackURL(value: unknown, config: AppConfig): string {
  if (value === undefined) return config.webOrigin
  if (typeof value !== 'string') throw new APIError('BAD_REQUEST', { code: 'INVALID_CALLBACK_URL', message: 'Use the configured application address' })
  let url: URL
  try { url = new URL(value) } catch { throw new APIError('BAD_REQUEST', { code: 'INVALID_CALLBACK_URL', message: 'Use the configured application address' }) }
  if (url.origin !== config.webOrigin || url.username || url.password) throw new APIError('BAD_REQUEST', { code: 'INVALID_CALLBACK_URL', message: 'Use the configured application address' })
  return url.href
}

export async function accountView(database: Database, config: AppConfig, id: string) {
  const current = await database.user.findUnique({ where: { id }, include: { emailChange: true } })
  if (!current) throw new APIError('UNAUTHORIZED', { code: 'UNAUTHENTICATED', message: 'Sign in to continue' })
  return {
    id: current.id, name: current.name, username: current.username, avatarId: avatarIdFromImage(current.image),
    email: current.emailEnabled ? current.email : null,
    emailVerified: current.emailEnabled && current.emailVerified,
    pendingEmail: current.emailChange && current.emailChange.expiresAt > new Date() ? current.emailChange.email : null,
    role: config.adminUserIds.has(current.id) ? 'admin' as const : 'author' as const,
  }
}

function uniqueConflict(error: unknown): boolean { return !!error && typeof error === 'object' && 'code' in error && error.code === 'P2002' }
function tokenHash(token: string): string { return createHash('sha256').update(token).digest('hex') }

export function identityPlugin(config: AppConfig, database: Database, mail: MailCapture) {
  async function signedIn(context: Parameters<typeof getSessionFromCtx>[0]) {
    const session = await getSessionFromCtx(context)
    if (!session) throw new APIError('UNAUTHORIZED', { code: 'UNAUTHENTICATED', message: 'Sign in to continue' })
    const expected = context.headers?.get('x-swaybound-account')
    if (expected && expected !== session.user.id) throw new APIError('CONFLICT', { code: 'SESSION_CHANGED', message: 'The signed-in account changed. Return to account access before continuing.' })
    const current = await database.user.findUniqueOrThrow({ where: { id: session.user.id } })
    if (current.emailEnabled && !current.emailVerified) throw new APIError('FORBIDDEN', { code: 'EMAIL_UNVERIFIED', message: 'Verify your email before signing in' })
    return { session: session.session, user: current }
  }

  async function verifyCurrent(tx: Prisma.TransactionClient, userId: string, sessionId: string, supplied: string, crypto: PasswordService) {
    // Serialize concurrent identity/password edits. The provider's own reset
    // operation also updates this credential row, so it respects this lock.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`
    await tx.$queryRaw`SELECT id FROM account WHERE user_id = ${userId} AND provider_id = 'credential' FOR UPDATE`
    const session = await tx.session.findFirst({ where: { id: sessionId, userId, expiresAt: { gt: new Date() } } })
    if (!session) throw new APIError('UNAUTHORIZED', { code: 'UNAUTHENTICATED', message: 'Sign in to continue' })
    const credential = await tx.account.findFirst({ where: { userId, providerId: 'credential' } })
    if (!credential?.password || !await crypto.verify({ hash: credential.password, password: supplied })) throw invalidCurrentPassword()
    return credential
  }

  async function verification(user: User, destination: string, secret: string) {
    if (!user.emailEnabled) return
    const token = await createEmailVerificationToken(secret, user.email, undefined, 3600)
    mail.enqueue({ to: user.email, subject: mailSubjects.verification, url: `${config.authUrl}/api/auth/verify-email?token=${token}&callbackURL=${encodeURIComponent(destination)}` })
  }

  return {
    id: 'swaybound-identity',
    endpoints: {
      signUpIdentity: createAuthEndpoint('/sign-up/identity', { method: 'POST' }, async context => {
        const input = body(context.body, ['name', 'password'], ['username', 'email', 'callbackURL'])
        const name = typeof input.name === 'string' ? input.name.trim() : ''
        if (!name || name.length > 80) throw new APIError('BAD_REQUEST', { code: 'INVALID_NAME', message: 'Enter a name of 1–80 characters' })
        const username = input.username === undefined ? null : normalizeUsername(input.username)
        const email = input.email === undefined ? null : normalizeEmail(input.email)
        if (!username && !email) throw new APIError('BAD_REQUEST', { code: 'IDENTIFIER_REQUIRED', message: 'Add a username or email address' })
        const supplied = password(input.password, true)
        const destination = callbackURL(input.callbackURL, config)
        // Hash even duplicate registrations, and return no user record/session.
        const hash = await context.context.password.hash(supplied)
        const duplicate = await database.user.findFirst({ where: { OR: [...(username ? [{ username }] : []), ...(email ? [{ email }] : [])] }, select: { id: true } })
        if (duplicate) return context.json(acceptedRegistration)
        let created: User
        try {
          const id = randomUUID()
          created = await database.user.create({ data: {
            id, name, username, email: email ?? `${randomBytes(32).toString('hex')}@${INTERNAL_EMAIL_DOMAIN}`,
            emailEnabled: !!email, emailVerified: false,
            accounts: { create: { id: randomUUID(), accountId: id, providerId: 'credential', password: hash } },
          } })
        } catch (error) { if (uniqueConflict(error)) return context.json(acceptedRegistration); throw error }
        await verification(created, destination, context.context.secret)
        return context.json(acceptedRegistration)
      }),
      signInIdentity: createAuthEndpoint('/sign-in/identity', { method: 'POST' }, async context => {
        const input = body(context.body, ['identifier', 'password'], ['callbackURL'])
        const supplied = password(input.password)
        const destination = callbackURL(input.callbackURL, config)
        const identifier = typeof input.identifier === 'string' ? input.identifier.trim().toLowerCase() : ''
        if (!identifier || identifier.length > 254 || isInternalEmail(identifier)) { await context.context.password.hash(supplied); throw invalidCredentials() }
        const current = await database.user.findFirst({ where: identifier.includes('@') ? { email: identifier, emailEnabled: true } : { username: identifier } })
        const credential = current ? await context.context.internalAdapter.findCredentialAccount(current.id) : null
        if (!current || !credential?.password) { await context.context.password.hash(supplied); throw invalidCredentials() }
        if (!await context.context.password.verify({ hash: credential.password, password: supplied })) throw invalidCredentials()
        if (current.emailEnabled && !current.emailVerified) {
          await verification(current, destination, context.context.secret)
          throw new APIError('FORBIDDEN', { code: 'EMAIL_UNVERIFIED', message: 'Verify your email before signing in' })
        }
        const session = await context.context.internalAdapter.createSession(current.id)
        if (!session) throw new APIError('INTERNAL_SERVER_ERROR', { code: 'SESSION_UNAVAILABLE', message: 'Could not create a session' })
        // Provider issuance uses its own connection. Re-check under the same
        // locks as login edits before exposing its cookie: a password/email
        // change may have revoked sessions between verification and issuance.
        const unchanged = await database.$transaction(async tx => {
          await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${current.id} FOR UPDATE`
          await tx.$queryRaw`SELECT id FROM account WHERE user_id = ${current.id} AND provider_id = 'credential' FOR UPDATE`
          const identity = await tx.user.findUnique({ where: { id: current.id } })
          const credentialNow = await tx.account.findUnique({ where: { id: credential.id } })
          const active = await tx.session.findFirst({ where: { id: session.id, userId: current.id, expiresAt: { gt: new Date() } } })
          const valid = !!identity && !!active && credentialNow?.password === credential.password && identity.email === current.email && identity.username === current.username && identity.emailEnabled === current.emailEnabled && identity.emailVerified === current.emailVerified && identity.updatedAt.getTime() === current.updatedAt.getTime()
          if (!valid) await tx.session.deleteMany({ where: { id: session.id, userId: current.id } })
          return valid
        })
        if (!unchanged) throw invalidCredentials()
        await setSessionCookie(context, { session, user: current })
        return context.json({ status: true })
      }),
      updateUsername: createAuthEndpoint('/account/username', { method: 'POST' }, async context => {
        const input = body(context.body, ['username', 'currentPassword'])
        const username = normalizeUsername(input.username)
        const supplied = password(input.currentPassword)
        const current = await signedIn(context)
        try {
          await database.$transaction(async tx => {
            await verifyCurrent(tx, current.user.id, current.session.id, supplied, context.context.password)
            await tx.user.update({ where: { id: current.user.id }, data: { username } })
            await tx.session.deleteMany({ where: { userId: current.user.id, id: { not: current.session.id } } })
          })
        } catch (error) { if (uniqueConflict(error)) throw new APIError('CONFLICT', { code: 'USERNAME_UNAVAILABLE', message: 'That username is unavailable' }); throw error }
        return context.json(await accountView(database, config, current.user.id))
      }),
      requestEmailChange: createAuthEndpoint('/account/email', { method: 'POST' }, async context => {
        const input = body(context.body, ['email', 'currentPassword'])
        const email = normalizeEmail(input.email)
        const supplied = password(input.currentPassword)
        const current = await signedIn(context)
        const token = randomBytes(32).toString('base64url')
        const expiresAt = new Date(Date.now() + 3600_000)
        await database.$transaction(async tx => {
          await verifyCurrent(tx, current.user.id, current.session.id, supplied, context.context.password)
          const owner = await tx.user.findUniqueOrThrow({ where: { id: current.user.id } })
          if (owner.emailEnabled && owner.email === email) throw new APIError('BAD_REQUEST', { code: 'EMAIL_UNCHANGED', message: 'This email is already linked to your account' })
          const existing = await tx.user.findUnique({ where: { email }, select: { id: true } })
          if (existing && existing.id !== current.user.id) throw new APIError('CONFLICT', { code: 'EMAIL_UNAVAILABLE', message: 'That email is unavailable' })
          await tx.emailChange.upsert({ where: { userId: current.user.id }, create: { userId: current.user.id, email, tokenHash: tokenHash(token), expiresAt }, update: { email, tokenHash: tokenHash(token), expiresAt } })
        })
        mail.enqueue({ to: email, subject: mailSubjects.emailChange, url: `${config.authUrl}/api/auth/confirm-email?token=${token}` })
        return context.json({ status: true, pendingEmail: email })
      }),
      confirmEmailChange: createAuthEndpoint('/confirm-email', { method: 'GET' }, async context => {
        const token = new URL(context.request!.url).searchParams.get('token') ?? ''
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL_TOKEN', message: 'The email confirmation link is invalid or expired' })
        const hash = tokenHash(token)
        const pending = await database.emailChange.findUnique({ where: { tokenHash: hash } })
        if (!pending || pending.expiresAt <= new Date()) throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL_TOKEN', message: 'The email confirmation link is invalid or expired' })
        try {
          await database.$transaction(async tx => {
            await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${pending.userId} FOR UPDATE`
            await tx.$queryRaw`SELECT id FROM account WHERE user_id = ${pending.userId} AND provider_id = 'credential' FOR UPDATE`
            const consumed = await tx.emailChange.deleteMany({ where: { userId: pending.userId, tokenHash: hash, expiresAt: { gt: new Date() } } })
            if (consumed.count !== 1) throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL_TOKEN', message: 'The email confirmation link is invalid or expired' })
            await tx.user.update({ where: { id: pending.userId }, data: { email: pending.email, emailEnabled: true, emailVerified: true } })
            await tx.verification.deleteMany({ where: { value: pending.userId, identifier: { startsWith: 'reset-password:' } } })
            await tx.session.deleteMany({ where: { userId: pending.userId } })
          })
        } catch (error) { if (uniqueConflict(error)) throw new APIError('CONFLICT', { code: 'EMAIL_UNAVAILABLE', message: 'That email is unavailable. Sign in and choose another email.' }); throw error }
        throw context.redirect(`${config.webOrigin}/account?accountEmail=verified`)
      }),
      updateIdentityPassword: createAuthEndpoint('/account/password', { method: 'POST' }, async context => {
        const input = body(context.body, ['currentPassword', 'newPassword'])
        const supplied = password(input.currentPassword)
        const next = password(input.newPassword, true)
        const current = await signedIn(context)
        const hash = await context.context.password.hash(next)
        await database.$transaction(async tx => {
          const credential = await verifyCurrent(tx, current.user.id, current.session.id, supplied, context.context.password)
          await tx.account.update({ where: { id: credential.id }, data: { password: hash } })
          await tx.emailChange.deleteMany({ where: { userId: current.user.id } })
          await tx.verification.deleteMany({ where: { value: current.user.id, identifier: { startsWith: 'reset-password:' } } })
          await tx.session.deleteMany({ where: { userId: current.user.id, id: { not: current.session.id } } })
        })
        return context.json({ status: true })
      }),
      requestIdentityPasswordReset: createAuthEndpoint('/request-identity-password-reset', { method: 'POST' }, async context => {
        const input = body(context.body, ['email'], ['redirectTo'])
        const accepted = { status: true, message: 'If this email exists in our system, check your email for the reset link' }
        if (typeof input.email === 'string' && isInternalEmail(input.email.trim())) return context.json(accepted)
        const email = normalizeEmail(input.email)
        const destination = callbackURL(input.redirectTo ?? `${config.webOrigin}/reset-password`, config)
        const token = randomBytes(32).toString('base64url')
        const found = await database.user.findUnique({ where: { email }, include: { accounts: { where: { providerId: 'credential' } } } })
        if (!found?.emailEnabled || !found.emailVerified || !found.accounts[0]?.password) return context.json(accepted)
        const expiresAt = new Date(Date.now() + 3600_000)
        const issued = await database.$transaction(async tx => {
          // A lookup started before a password/email change cannot reintroduce
          // a recovery token after that change revoked outstanding requests.
          await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${found.id} FOR UPDATE`
          await tx.$queryRaw`SELECT id FROM account WHERE user_id = ${found.id} AND provider_id = 'credential' FOR UPDATE`
          const current = await tx.user.findUnique({ where: { id: found.id } })
          const credential = await tx.account.findFirst({ where: { userId: found.id, providerId: 'credential' } })
          if (!current?.emailEnabled || !current.emailVerified || current.email !== email || current.updatedAt.getTime() !== found.updatedAt.getTime() || credential?.password !== found.accounts[0].password) return false
          await tx.verification.create({ data: { id: randomUUID(), identifier: `reset-password:${token}`, value: found.id, expiresAt } })
          return true
        })
        if (issued) mail.enqueue({ to: email, subject: mailSubjects.passwordReset, url: `${config.authUrl}/api/auth/reset-password/${token}?callbackURL=${encodeURIComponent(destination)}` })
        return context.json(accepted)
      }),
      resetIdentityPassword: createAuthEndpoint('/reset-identity-password', { method: 'POST' }, async context => {
        const input = body(context.body, ['newPassword'], ['token'])
        const next = password(input.newPassword, true)
        const token = input.token ?? new URL(context.request!.url).searchParams.get('token')
        const invalid = () => new APIError('BAD_REQUEST', { code: 'INVALID_TOKEN', message: 'The password reset link is invalid or expired' })
        if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(token)) throw invalid()
        // These are Better Auth's own recovery tokens. Consume and replace the
        // password in the same transaction as email/session revocation, rather
        // than letting a previously consumed token outlive an identity change.
        const identifier = `reset-password:${token}`
        const found = await database.verification.findFirst({ where: { identifier, expiresAt: { gt: new Date() } } })
        if (!found) throw invalid()
        const hash = await context.context.password.hash(next)
        await database.$transaction(async tx => {
          await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${found.value} FOR UPDATE`
          await tx.$queryRaw`SELECT id FROM account WHERE user_id = ${found.value} AND provider_id = 'credential' FOR UPDATE`
          const current = await tx.user.findUnique({ where: { id: found.value } })
          if (!current?.emailEnabled || !current.emailVerified) throw invalid()
          const consumed = await tx.verification.deleteMany({ where: { id: found.id, identifier, value: found.value, expiresAt: { gt: new Date() } } })
          if (consumed.count !== 1) throw invalid()
          const credential = await tx.account.findFirst({ where: { userId: found.value, providerId: 'credential' } })
          if (!credential) throw invalid()
          await tx.account.update({ where: { id: credential.id }, data: { password: hash } })
          await tx.emailChange.deleteMany({ where: { userId: found.value } })
          await tx.verification.deleteMany({ where: { value: found.value, identifier: { startsWith: 'reset-password:' } } })
          await tx.session.deleteMany({ where: { userId: found.value } })
        })
        return context.json({ status: true })
      }),
    },
  } satisfies BetterAuthPlugin
}
