import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'

export const workspaceRoot = fileURLToPath(new URL('../../../', import.meta.url))

export function loadLocalEnvironment() {
  const path = `${workspaceRoot}/.env.local`
  if (existsSync(path)) loadEnvFile(path)
}

export interface AppConfig {
  host: '127.0.0.1'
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
  if (env.HOST && env.HOST !== '127.0.0.1') throw new Error('HOST must be 127.0.0.1 for local development')
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid PORT')
  const databaseUrl = required('DATABASE_URL')
  localUrl('DATABASE_URL', databaseUrl, ['postgresql:', 'postgres:'])
  const authUrl = env.BETTER_AUTH_URL ?? `http://127.0.0.1:${port}`
  const auth = localUrl('BETTER_AUTH_URL', authUrl, ['http:'])
  if (auth.origin !== authUrl || Number(auth.port) !== port) throw new Error('BETTER_AUTH_URL must match PORT and have no path')
  const webOrigin = env.WEB_ORIGIN ?? 'http://127.0.0.1:5173'
  if (localUrl('WEB_ORIGIN', webOrigin, ['http:']).origin !== webOrigin) throw new Error('WEB_ORIGIN must be an origin')
  const authSecret = required('BETTER_AUTH_SECRET')
  if (authSecret.length < 32) throw new Error('BETTER_AUTH_SECRET must have at least 32 characters')
  const pinSecret = required('PLAYTEST_PIN_HMAC_SECRET')
  if (Buffer.byteLength(pinSecret) < 43 || pinSecret === authSecret) throw new Error('PLAYTEST_PIN_HMAC_SECRET must be a separate random secret with at least 32 bytes of entropy (43 base64url characters)')
  const playtestResolveLimit = Number(env.PLAYTEST_RESOLVE_LIMIT ?? 10)
  if (!Number.isInteger(playtestResolveLimit) || playtestResolveLimit < 1 || playtestResolveLimit > 120) throw new Error('Invalid PLAYTEST_RESOLVE_LIMIT')
  return {
    host: '127.0.0.1', port, databaseUrl, authUrl, authSecret, pinSecret, playtestResolveLimit, webOrigin,
    mailDirectory: env.LOCAL_MAIL_DIRECTORY ?? `${workspaceRoot}/.cache/mail`,
    adminUserIds: new Set((env.ADMIN_USER_IDS ?? '').split(',').filter(Boolean)),
  }
}
