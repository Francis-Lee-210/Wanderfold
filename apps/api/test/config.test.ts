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

describe('production configuration boundary', () => {
  const production = { ...env, NODE_ENV: 'production', PORT: '10000', DATABASE_URL: 'postgresql://user:password@db.example.test/db?sslmode=require', BETTER_AUTH_URL: 'https://workshop.example.test', WEB_ORIGIN: 'https://workshop.example.test', MAIL_TRANSPORT: 'resend', RESEND_API_KEY: 're_fictional', MAIL_FROM: 'accounts@mail.example.test', MAIL_ENCRYPTION_KEY: Buffer.alloc(32, 3).toString('base64url') }
  it('separates public HTTPS from the internal listener and defaults to no proxy trust', () => {
    expect(readConfig(production)).toMatchObject({ production: true, host: '0.0.0.0', port: 10000, trustedProxies: [] })
    expect(readConfig({ ...production, TRUST_PROXY_CIDRS: '10.1.0.0/16, 127.0.0.1' }).trustedProxies).toEqual(['10.1.0.0/16', '127.0.0.1'])
  })
  it('requires one unambiguous TLS mode so driver query parsing cannot disable it', () => {
    const database = 'postgresql://user:password@db.example.test/db?'
    for (const mode of ['require', 'verify-ca', 'verify-full']) {
      expect(readConfig({ ...production, DATABASE_URL: `${database}sslmode=${mode}` }).production).toBe(true)
    }
    for (const query of [
      'sslmode=require&sslmode=disable',
      'sslmode=verify-full&sslmode=no-verify',
      'sslmode=disable&sslmode=require',
      'sslmode=require&sslmode=require',
      'sslmode=require&%73slmode=disable',
    ]) expect(() => readConfig({ ...production, DATABASE_URL: database + query }), query).toThrow('exactly one explicit TLS sslmode')
  })
  it('rejects localhost subdomains consistently with the hosted mobile endpoint', () => {
    const origin = 'https://workshop.localhost'
    expect(() => readConfig({ ...production, BETTER_AUTH_URL: origin, WEB_ORIGIN: origin })).toThrow('public HTTPS origin')
  })
  it('fails closed on insecure, mismatched or incomplete production settings', () => {
    for (const changed of [
      { BETTER_AUTH_URL: 'http://workshop.example.test' }, { BETTER_AUTH_URL: 'https://127.0.0.1' }, { BETTER_AUTH_URL: 'https://user:secret@workshop.example.test' },
      { WEB_ORIGIN: 'https://other.example.test' }, { DATABASE_URL: 'postgresql://db.example.test/db' },
      { DATABASE_URL: 'postgresql://db.example.test/db?sslmode=disable' }, { MAIL_TRANSPORT: 'capture' }, { RESEND_API_KEY: '' },
      { MAIL_FROM: 'onboarding@resend.dev' }, { MAIL_FROM: 'sender@example.test\nBcc:other@example.test' }, { MAIL_ENCRYPTION_KEY: env.PLAYTEST_PIN_HMAC_SECRET },
      { TRUST_PROXY_CIDRS: '*' }, { TRUST_PROXY_CIDRS: '0.0.0.0/0' }, { TRUST_PROXY_CIDRS: '127.0.0.1/abc' }, { WEB_STATIC_DIRECTORY: '../private' },
    ]) expect(() => readConfig({ ...production, ...changed })).toThrow()
  })
})
