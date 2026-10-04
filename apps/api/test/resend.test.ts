import { randomBytes, randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { openMail, retryMail, sealMail } from '../src/mail/resend.js'

it.each([false, true])('encrypts token-bearing messages (HTML: %s) and authenticates the key, payload and job identity', html => {
  const key = randomBytes(32).toString('base64url'), id = randomUUID()
  const message = { from: 'accounts@example.test', to: ['private@example.test'], subject: 'Verify', text: 'https://example.test/?token=secret', ...(html ? { html: '<a href="https://example.test/?token=secret">Verify email</a>' } : {}) }
  const sealed = sealMail(message, key, id)
  expect(sealed).not.toContain('secret')
  expect(openMail(sealed, key, id)).toEqual(message)
  expect(() => openMail(sealed, key, randomUUID())).toThrow()
  expect(() => openMail(sealed, randomBytes(32).toString('base64url'), id)).toThrow()
  const tampered = Buffer.from(sealed, 'base64url'); tampered[30] ^= 1
  expect(() => openMail(tampered.toString('base64url'), key, id)).toThrow()
})

it('retries only transient provider status codes', () => {
  for (const status of [408, 409, 429, 500, 502, 503]) expect(retryMail(status)).toBe(true)
  for (const status of [400, 401, 403, 404, 422]) expect(retryMail(status)).toBe(false)
})
