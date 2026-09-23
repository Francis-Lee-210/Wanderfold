import { describe, expect, it } from 'vitest'
import { readConfig } from '../src/config.js'

const env = { DATABASE_URL: 'postgresql://test:test@127.0.0.1:55437/swaybound_test', BETTER_AUTH_SECRET: 'local-test-config-not-an-authentication-credential', PLAYTEST_PIN_HMAC_SECRET: 'separate-fictional-pin-key-for-local-config-tests' }
describe('local configuration boundary', () => {
  it('keeps all product services on loopback and validates origins and secrets', () => {
    expect(readConfig(env).host).toBe('127.0.0.1')
    for (const changed of [{ HOST: '0.0.0.0' }, { DATABASE_URL: 'postgresql://test:test@example.com/db' }, { PORT: '3000x' }, { WEB_ORIGIN: 'http://127.0.0.1:5173/path' }, { BETTER_AUTH_URL: 'http://127.0.0.1:4000' }, { BETTER_AUTH_SECRET: 'short' }, { PLAYTEST_PIN_HMAC_SECRET: env.BETTER_AUTH_SECRET }, { PLAYTEST_PIN_HMAC_SECRET: 'short' }, { PLAYTEST_RESOLVE_LIMIT: '121' }, { PLAYTEST_RESOLVE_LIMIT: '0' }]) {
      expect(() => readConfig({ ...env, ...changed })).toThrow()
    }
    expect(() => readConfig({ ...env, DATABASE_URL: 'malformed-sensitive-connection' })).toThrow('DATABASE_URL must be a valid local URL')
  })
})
