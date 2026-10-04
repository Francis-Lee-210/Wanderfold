import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto'
import type { AppConfig } from '../config.js'
import type { Database } from '../database.js'
import { MailCapture, type CapturedMail } from './capture.js'
import { renderMail } from './template.js'

type Message = Pick<CapturedMail, 'to' | 'subject' | 'url'>
// Older encrypted queue entries contain only text and must remain deliverable.
type Envelope = { from: string; to: string[]; subject: string; text: string; html?: string }
type Job = { id: string; payload: string; attempts: number }
type Event = { code: string; jobId?: string; attempt?: number }
const lifetime = 45 * 60 * 1000
const retention = 7 * 24 * 60 * 60 * 1000

export function sealMail(value: Envelope, key: string, id: string): string {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'base64url'), nonce)
  cipher.setAAD(Buffer.from(id))
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString('base64url')
}

export function openMail(value: string, key: string, id: string): Envelope {
  const bytes = Buffer.from(value, 'base64url')
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64url'), bytes.subarray(0, 12))
  decipher.setAAD(Buffer.from(id))
  decipher.setAuthTag(bytes.subarray(12, 28))
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8')) as Envelope
}

export function retryMail(status: number): boolean { return status === 408 || status === 409 || status === 429 || status >= 500 }

/** Uses the existing request-scoped durability tracking, with no filesystem inbox. */
export class ResendMail extends MailCapture {
  private timer?: ReturnType<typeof setInterval>
  private active?: Promise<void>
  private onEvent: (event: Event) => void = () => undefined
  private providerHealthy = true
  private database: Database
  private provider: NonNullable<AppConfig['mailProvider']>
  private allowedOrigins: readonly string[]
  private transport: typeof fetch

  constructor(database: Database, provider: NonNullable<AppConfig['mailProvider']>, allowedOrigins: readonly string[], transport: typeof fetch = fetch) {
    super('', allowedOrigins)
    this.database = database
    this.provider = provider
    this.allowedOrigins = allowedOrigins
    this.transport = transport
  }

  override get healthy() { return super.healthy && this.providerHealthy }
  override async list(): Promise<CapturedMail[]> { return [] }

  protected override async write(message: Message) {
    const url = new URL(message.url)
    if (!this.allowedOrigins.includes(url.origin) || url.username || url.password || !message.to || message.to.length > 320 || /[\r\n]/.test(message.to + message.subject) || message.subject.length > 160) throw new Error('Invalid transactional email')
    const id = randomUUID()
    const envelope = { from: this.provider.from, to: [message.to], subject: message.subject, ...renderMail(message) }
    const now = new Date()
    await this.database.mailOutbox.create({ data: { id, payload: sealMail(envelope, this.provider.encryptionKey, id), createdAt: now, nextAttempt: now, expiresAt: new Date(now.getTime() + lifetime) } })
  }

  start(onEvent: (event: Event) => void) {
    this.onEvent = onEvent
    if (this.timer) return
    this.timer = setInterval(() => { void this.dispatch() }, 5000)
    this.timer.unref()
    void this.dispatch()
  }

  async stop() {
    clearInterval(this.timer)
    this.timer = undefined
    await this.active
    await this.flush()
  }

  dispatch(): Promise<void> {
    // A bounded batch prevents shutdown starvation. A database lease also
    // coordinates separate instances during rolling deployments.
    this.active ??= this.batch().catch(() => {
      this.providerHealthy = false
      this.onEvent({ code: 'MAIL_DISPATCH_UNAVAILABLE' })
    }).finally(() => { this.active = undefined })
    return this.active
  }

  private async batch() {
    await this.database.mailOutbox.updateMany({ where: { state: 'pending', expiresAt: { lte: new Date() } }, data: { state: 'expired', payload: null, leaseUntil: null, lastCode: 'LINK_EXPIRED' } })
    await this.database.mailOutbox.deleteMany({ where: { state: { not: 'pending' }, createdAt: { lt: new Date(Date.now() - retention) } } })
    await this.database.mailOutbox.updateMany({ where: { state: 'pending', attempts: { gte: 6 }, leaseUntil: { lt: new Date() } }, data: { state: 'failed', payload: null, leaseUntil: null, lastCode: 'ATTEMPTS_EXHAUSTED' } })
    for (let count = 0; count < 5; count++) {
      const now = new Date(), leaseUntil = new Date(now.getTime() + 60000)
      const jobs = await this.database.$queryRaw<Job[]>`
        WITH candidate AS (
          SELECT id FROM mail_outbox
          WHERE state = 'pending' AND attempts < 6 AND next_attempt <= ${now} AND expires_at > ${now}
            AND (lease_until IS NULL OR lease_until < ${now})
          ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1
        )
        UPDATE mail_outbox AS job SET lease_until = ${leaseUntil}, attempts = attempts + 1
        FROM candidate WHERE job.id = candidate.id
        RETURNING job.id, job.payload, job.attempts`
      if (!jobs[0]) return
      await this.deliver(jobs[0])
    }
  }

  private async deliver(job: Job) {
    let envelope: Envelope
    try { envelope = openMail(job.payload, this.provider.encryptionKey, job.id) }
    catch { await this.finish(job, 'failed', 'MAIL_DECRYPT_FAILED'); return }
    if (!await this.isCurrent(envelope)) { await this.finish(job, 'expired', 'LINK_OBSOLETE'); return }
    // All retries, including after restart/ambiguous network responses, reuse
    // the same UUID and encrypted request body. The 45-minute queue lifetime
    // is within Resend's 24-hour idempotency window and the auth token lifetime.
    let status = 0
    try {
      const response = await this.transport('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { Authorization: `Bearer ${this.provider.apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': job.id },
        body: JSON.stringify(envelope),
      })
      status = response.status
      await response.body?.cancel()
    } catch { /* Never log provider bodies, URLs, recipients or credentials. */ }
    if (status >= 200 && status < 300) { await this.finish(job, 'sent', 'PROVIDER_ACCEPTED'); return }
    const code = status ? `PROVIDER_HTTP_${status}` : 'PROVIDER_UNREACHABLE'
    if (job.attempts >= 6 || (status !== 0 && !retryMail(status))) { await this.finish(job, 'failed', code); return }
    const delay = Math.min(600000, 10000 * 4 ** (job.attempts - 1))
    await this.database.mailOutbox.updateMany({ where: { id: job.id, state: 'pending', attempts: job.attempts }, data: { nextAttempt: new Date(Date.now() + delay), leaseUntil: null, lastCode: code } })
    this.providerHealthy = false
    this.onEvent({ code, jobId: job.id, attempt: job.attempts })
  }

  private async isCurrent(envelope: Envelope): Promise<boolean> {
    const url = new URL(envelope.text.split('\n\n')[1]), now = new Date()
    if (url.pathname === '/api/auth/confirm-email') {
      const token = url.searchParams.get('token') ?? ''
      const change = await this.database.emailChange.findUnique({ where: { tokenHash: createHash('sha256').update(token).digest('hex') } })
      return !!change && change.email === envelope.to[0] && change.expiresAt > now
    }
    if (url.pathname.startsWith('/api/auth/reset-password/')) {
      const token = url.pathname.split('/').at(-1)!
      const verification = await this.database.verification.findFirst({ where: { identifier: `reset-password:${token}`, expiresAt: { gt: now } } })
      if (!verification) return false
      const user = await this.database.user.findUnique({ where: { id: verification.value } })
      return !!user?.emailEnabled && user.emailVerified && user.email === envelope.to[0]
    }
    if (url.pathname === '/api/auth/verify-email') {
      // This is our authenticated encrypted envelope, not a client JWT. Decode
      // only to discard obsolete mail; Better Auth verifies the signature when
      // the recipient follows the link. This check never verifies an account.
      let claim: { email?: string; exp?: number }
      try { claim = JSON.parse(Buffer.from((url.searchParams.get('token') ?? '').split('.')[1], 'base64url').toString('utf8')) as typeof claim } catch { return false }
      if (claim.email !== envelope.to[0] || typeof claim.exp !== 'number' || claim.exp * 1000 <= now.getTime()) return false
      const user = await this.database.user.findUnique({ where: { email: envelope.to[0] } })
      return !!user?.emailEnabled && !user.emailVerified
    }
    return true
  }

  private async finish(job: Job, state: 'sent' | 'failed' | 'expired', code: string) {
    // The attempt precondition prevents a stale worker from overwriting a
    // later lease owner if a database/network pause exceeds the lease.
    const result = await this.database.mailOutbox.updateMany({ where: { id: job.id, state: 'pending', attempts: job.attempts }, data: { state, payload: null, leaseUntil: null, lastCode: code } })
    if (result.count) {
      if (state !== 'expired') this.providerHealthy = state === 'sent'
      this.onEvent({ code, jobId: job.id, attempt: job.attempts })
    }
  }
}
