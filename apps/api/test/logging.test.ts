import { expect, it } from 'vitest'
import { requestLog } from '../src/http/logging.js'

it('excludes both query verification credentials and path recovery credentials', () => {
  for (const url of ['/api/auth/verify-email?token=private-fixture', '/api/auth/reset-password/private-fixture?callbackURL=/']) {
    expect(JSON.stringify(requestLog({ method: 'GET', url }))).not.toContain('private-fixture')
  }
  expect(requestLog({ method: 'PUT', url: '/api/v1/drafts/opaque-map-id' })).toEqual({ method: 'PUT', path: '/api/v1/drafts/opaque-map-id' })
})
