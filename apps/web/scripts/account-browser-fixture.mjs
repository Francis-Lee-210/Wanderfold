import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { retainedFixtureDocument, includedByAppearance } from './retained-browser-fixture.mjs'
import { canonicalJson, parseLevelV2 } from '../../../packages/contracts/dist/index.js'

// Isolated transport fixtures for editor/layout checks. These do not claim a
// real authentication journey or contact any running local account service.
const starter = retainedFixtureDocument(JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8')))
export async function installAccountBrowserFixture(page, origin, { signedIn = true, document = starter, apiOrigin = process.env.VITE_API_ORIGIN } = {}) {
  const account = { id: 'b017f5a9-fac1-41b2-b344-74c8222e95e1', name: 'Browser fixture author', email: 'browser-fixture@swaybound.test', emailVerified: true, role: 'author' }
  const records = new Map()
  function record(document) {
    const parsed = parseLevelV2(document)
    return { id: '36be5fda-02eb-4d76-a8c3-77c938bb10cd', title: parsed.title, document: parsed, schemaVersion: 2, revision: 1, contentHash: createHash('sha256').update(canonicalJson(parsed)).digest('hex'), archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
  }
  const saved = record(document); records.set(saved.id, saved)
  await page.route(apiOrigin ? `${apiOrigin}/**` : /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::[0-9]+)?\/api\//, async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS' }
    if (request.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return }
    let status = 200, value
    if (path === '/api/v1/me') { status = signedIn ? 200 : 401; value = signedIn ? account : { code: 'UNAUTHORIZED', message: 'Sign in' } }
    else if (path === '/api/v1/community/publications') value = { items: [], nextCursor: null }
    else if (path.startsWith('/api/v1/drafts')) {
      assert.equal(signedIn, true, 'Private fixture requests require the verified account route')
      assert.equal(request.headers()['x-swaybound-account'], account.id, 'Owner-bound fixture request must carry the account precondition')
      if (path === '/api/v1/drafts' && request.method() === 'POST') { value = record(request.postDataJSON().document); records.set(value.id, value) }
      else if (path === '/api/v1/drafts') value = { drafts: [...records.values()].filter(record => includedByAppearance(url, record.document)), nextCursor: null }
      else { value = records.get(path.split('/').at(-1)); if (!value) status = 404 }
    } else { status = 404; value = { code: 'NOT_FOUND', message: path } }
    await route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
  })
  return { account, record: saved, signIn() { signedIn = true } }
}
