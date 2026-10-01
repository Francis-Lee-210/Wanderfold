import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalJson, createLevelV2, parseResolvedPlaytest, type LevelDocumentV2 } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../../src/playtests/runtime.js'

const run = randomUUID(), email = `large-maps-${run}@swaybound.test`, password = 'Fictional-capacity-account-734!'
const ip = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}.90`
let app: ReturnType<typeof buildApp>, services: ReturnType<typeof createServices>, directory: string, id = '', cookie = ''
function request(method: InjectOptions['method'], url: string, payload?: unknown) {
  return app.inject({ method, url, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), remoteAddress: ip, headers: {
    host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(cookie ? { cookie, 'x-swaybound-account': id } : {}),
  } })
}
function largeMap(width: number, height: number): LevelDocumentV2 {
  const base = createLevelV2('Capacity check')
  return { ...base, dimensions: { width, height, tileSize: 32 }, terrain: Array(width * height).fill('empty'),
    decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
    entities: base.entities.map((entity, index) => ({ ...entity, x: index, y: 0 })),
  }
}
beforeAll(async () => {
  const config = readConfig()
  if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-large-maps-'))
  services = createServices({ ...config, mailDirectory: directory }); app = buildApp({}, services); await app.ready()
  const signup = await request('POST', '/api/auth/sign-up/email', { name: 'Capacity test', email, password })
  expect(signup.statusCode).toBe(200); id = signup.json().user.id
  await services.mail.flush()
  const url = new URL((await services.mail.list()).find(mail => mail.to === email)!.url)
  expect([200, 302]).toContain((await request('GET', url.pathname + url.search)).statusCode)
  const signedIn = await request('POST', '/api/auth/sign-in/email', { email, password })
  expect(signedIn.statusCode).toBe(200)
  const cookies = signedIn.headers['set-cookie']
  cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(value => value.split(';')[0]).join('; ')
})
afterAll(async () => {
  try { if (services && id) await services.database.user.deleteMany({ where: { id, email } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})
describe('large authoring documents through HTTP and PostgreSQL', () => {
  it.each([[512, 32], [1024, 16], [16, 1024], [1365, 12]])('persists and resolves the exact %i × %i fixed snapshot after later edits', async (width, height) => {
    const document = largeMap(width, height), expectedHash = createHash('sha256').update(canonicalJson(document)).digest('hex')
    const created = await request('POST', '/api/v1/drafts', { requestId: randomUUID(), document })
    expect(created.statusCode).toBe(201)
    const draft = created.json()
    expect(draft.contentHash).toBe(expectedHash)
    expect((await request('GET', `/api/v1/drafts/${draft.id}`)).json().document).toEqual(document)
    const captured = await request('POST', `/api/v1/drafts/${draft.id}/saved-versions`, { requestId: randomUUID(), expectedRevision: 1, name: `${width} by ${height} fixed authoring map`, notes: 'Capacity and fixed-history integration' })
    expect(captured.statusCode).toBe(201)
    const version = captured.json()
    expect(version.document).toEqual(document); expect(version.contentHash).toBe(expectedHash)
    const snapshot = await request('POST', '/api/v1/playtest-sessions', { draftId: draft.id, expectedRevision: 1, requestId: randomUUID() })
    expect(snapshot.statusCode).toBe(201)
    const saved = await request('PUT', `/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: { ...document, title: 'Newer working draft' } })
    expect(saved.statusCode).toBe(200); expect(saved.json().revision).toBe(2)
    const restored = await request('POST', `/api/v1/drafts/${draft.id}/saved-versions/${version.id}/restore`, { requestId: randomUUID(), expectedRevision: 2 })
    expect(restored.statusCode).toBe(200)
    expect(restored.json().draft.revision).toBe(3)
    expect(restored.json().draft.document).toEqual(document)
    expect((await request('GET', `/api/v1/drafts/${draft.id}/saved-versions/${version.id}`)).json()).toEqual(version)
    const opened = await request('POST', '/api/v1/playtest-sessions/resolve', { token: snapshot.json().access.token })
    expect(opened.statusCode).toBe(200)
    const resolved = await parseResolvedPlaytest(opened.json(), LOCAL_PLAYTEST_RUNTIME)
    expect(resolved.snapshot.document).toEqual(document)
    expect(resolved.snapshot.contentHash).toBe(expectedHash)
    expect(resolved.snapshot.draftRevision).toBe(1)
  })
  it('rejects budget and byte overflow atomically while retaining the stored revision', async () => {
    const document = largeMap(512, 32)
    const created = (await request('POST', '/api/v1/drafts', { requestId: randomUUID(), document })).json()
    for (const invalid of [largeMap(512, 33), { ...document, dimensions: { width: 9007199254740992, height: 12, tileSize: 32 } }, { ...document, extra: 'x'.repeat(524288) }]) {
      const rejected = await request('PUT', `/api/v1/drafts/${created.id}`, { expectedRevision: 1, document: invalid })
      expect(rejected.statusCode).toBe(422)
      const stored = (await request('GET', `/api/v1/drafts/${created.id}`)).json()
      expect(stored.revision).toBe(1); expect(stored.contentHash).toBe(created.contentHash)
    }
  })
})
