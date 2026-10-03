import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
import { isIP } from 'node:net'
import { isAbsolute } from 'node:path'

export const workspaceRoot = fileURLToPath(new URL('../../../', import.meta.url))

export function loadLocalEnvironment() {
  if (process.env.NODE_ENV === 'production') return
  const path = `${workspaceRoot}/.env.local`
  if (existsSync(path)) loadEnvFile(path)
}

export interface AppConfig {
  host: '127.0.0.1' | '0.0.0.0'
  production: boolean
  trustedProxies: string[]
  staticDirectory?: string
  mailProvider?: { apiKey: string; from: string; encryptionKey: string }
  port: number
  databaseUrl: string
  authUrl: string
  authSecret: string
  pinSecret: string
  playtestResolveLimit: number
  webOrigin: string
  mailDirectory: string
  adminUserIds: ReadonlySet<string>
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const production = env.NODE_ENV === 'production'
  const required = (key: string) => {
    const value = env[key]
    if (!value) throw new Error(`Missing ${key}`)
    return value
  }
  const localUrl = (key: string, value: string, protocols: string[]) => {
    let url: URL
    try { url = new URL(value) } catch { throw new Error(`${key} must be a valid local URL`) }
    if (!protocols.includes(url.protocol) || url.hostname !== '127.0.0.1') {
      throw new Error(`${key} must use the local loopback host`)
    }
    return url
  }
  const host = production ? '0.0.0.0' : '127.0.0.1'
  if (env.HOST && env.HOST !== host) throw new Error(`HOST must be ${host} for ${production ? 'production' : 'local development'}`)
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid PORT')
  const databaseUrl = required('DATABASE_URL')
  const authUrl = production ? required('BETTER_AUTH_URL') : env.BETTER_AUTH_URL ?? `http://127.0.0.1:${port}`
  const webOrigin = production ? required('WEB_ORIGIN') : env.WEB_ORIGIN ?? 'http://127.0.0.1:5173'
  if (production) {
    let database: URL; let auth: URL
    try { database = new URL(databaseUrl); auth = new URL(authUrl) } catch { throw new Error('Invalid production URL configuration') }
    // URLSearchParams.get reads the first value, while the PostgreSQL driver
    // uses the last. Reject duplicate modes so validation and connection agree.
    const tlsModes = database.searchParams.getAll('sslmode')
    if (!['postgresql:', 'postgres:'].includes(database.protocol) || !database.hostname || !database.pathname.slice(1) || tlsModes.length !== 1 || !['require', 'verify-ca', 'verify-full'].includes(tlsModes[0])) throw new Error('Production DATABASE_URL requires PostgreSQL with exactly one explicit TLS sslmode')
    if (auth.protocol !== 'https:' || auth.origin !== authUrl || auth.username || auth.password || isIP(auth.hostname.replace(/^\[|\]$/g, '')) || auth.hostname === 'localhost' || auth.hostname.endsWith('.localhost') || !auth.hostname.includes('.')) throw new Error('BETTER_AUTH_URL must be a public HTTPS origin')
    if (webOrigin !== authUrl) throw new Error('Production WEB_ORIGIN must equal BETTER_AUTH_URL')
  } else {
    localUrl('DATABASE_URL', databaseUrl, ['postgresql:', 'postgres:'])
    const auth = localUrl('BETTER_AUTH_URL', authUrl, ['http:'])
    if (auth.origin !== authUrl || Number(auth.port) !== port) throw new Error('BETTER_AUTH_URL must match PORT and have no path')
    if (localUrl('WEB_ORIGIN', webOrigin, ['http:']).origin !== webOrigin) throw new Error('WEB_ORIGIN must be an origin')
  }
  const authSecret = required('BETTER_AUTH_SECRET')
  if (authSecret.length < 32) throw new Error('BETTER_AUTH_SECRET must have at least 32 characters')
  const pinSecret = required('PLAYTEST_PIN_HMAC_SECRET')
  if (Buffer.byteLength(pinSecret) < 43 || pinSecret === authSecret) throw new Error('PLAYTEST_PIN_HMAC_SECRET must be a separate random secret with at least 32 bytes of entropy (43 base64url characters)')
  const playtestResolveLimit = Number(env.PLAYTEST_RESOLVE_LIMIT ?? 10)
  if (!Number.isInteger(playtestResolveLimit) || playtestResolveLimit < 1 || playtestResolveLimit > 120) throw new Error('Invalid PLAYTEST_RESOLVE_LIMIT')
  const trustedProxies = (env.TRUST_PROXY_CIDRS ?? '').split(',').map(value => value.trim()).filter(Boolean)
  for (const value of trustedProxies) {
    const [address, mask, extra] = value.split('/')
    const version = isIP(address)
    if (!production || !version || extra !== undefined || (mask !== undefined && (!/^\d+$/.test(mask) || Number(mask) < 1 || Number(mask) > (version === 4 ? 32 : 128)))) throw new Error('TRUST_PROXY_CIDRS must contain explicit production proxy addresses or CIDRs')
  }
  const staticDirectory = env.WEB_STATIC_DIRECTORY ?? (production ? `${workspaceRoot}/apps/web/dist` : undefined)
  if (staticDirectory && !isAbsolute(staticDirectory)) throw new Error('WEB_STATIC_DIRECTORY must be absolute')
  let mailProvider: AppConfig['mailProvider']
  if (production) {
    if (required('MAIL_TRANSPORT') !== 'resend') throw new Error('Production requires the resend mail transport')
    const apiKey = required('RESEND_API_KEY')
    const from = required('MAIL_FROM')
    const encryptionKey = required('MAIL_ENCRYPTION_KEY')
    if (!/^re_[A-Za-z0-9_-]+$/.test(apiKey)) throw new Error('Invalid RESEND_API_KEY')
    if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(from) || from.endsWith('@resend.dev')) throw new Error('MAIL_FROM must be an address on an owned, verified domain')
    if (!/^[A-Za-z0-9_-]{43}$/.test(encryptionKey) || Buffer.from(encryptionKey, 'base64url').length !== 32 || encryptionKey === authSecret || encryptionKey === pinSecret) throw new Error('MAIL_ENCRYPTION_KEY must be an independent 32-byte base64url key')
    mailProvider = { apiKey, from, encryptionKey }
  } else if (env.MAIL_TRANSPORT && env.MAIL_TRANSPORT !== 'capture') throw new Error('Local development requires the capture mail transport')
  return {
    host, production, trustedProxies, staticDirectory, mailProvider, port, databaseUrl, authUrl, authSecret, pinSecret, playtestResolveLimit, webOrigin,
    mailDirectory: env.LOCAL_MAIL_DIRECTORY ?? `${workspaceRoot}/.cache/mail`,
    adminUserIds: new Set((env.ADMIN_USER_IDS ?? '').split(',').filter(Boolean)),
  }
}
