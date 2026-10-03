import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { canonicalHash } from '@journalocracy/contracts'
import { loadLocalEnvironment, readConfig } from '../dist/config.js'
import { buildApp } from '../dist/app.js'
import { createServices } from '../dist/services.js'

// Separate loopback listener, test database, credentials and mail directory.
// The normal port-3000 API, its administrator set and .env.local are untouched.
loadLocalEnvironment()
const databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(databaseUrl.hostname, '127.0.0.1'); assert.equal(databaseUrl.pathname, '/swaybound_test')
assert.ok(['postgres:', 'postgresql:'].includes(databaseUrl.protocol))
const directory = await mkdtemp(join(tmpdir(), 'swaybound-publication-http-'))
const port = process.env.SWAYBOUND_PUBLICATION_SMOKE_PORT ?? '3001'
const config = readConfig({ ...process.env, DATABASE_URL: databaseUrl.href, PORT: port, BETTER_AUTH_URL: `http://127.0.0.1:${port}`, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), LOCAL_MAIL_DIRECTORY: directory, ADMIN_USER_IDS: '' })
const administrators = new Set()
const services = createServices({ ...config, adminUserIds: administrators })
const app = buildApp({}, services)
const run = randomUUID(); const emails = []; const statuses = []
async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200) {
  const response = await fetch(new URL(path, config.authUrl), { method, redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  assert.equal(response.status, expected, `${method} ${new URL(path, config.authUrl).pathname}`)
  statuses.push({ method, path: new URL(path, config.authUrl).pathname, status: response.status })
  return response
}
async function register(name) {
  const email = `${name}-${run}@swaybound.test`; emails.push(email)
  const password = randomBytes(24).toString('base64url')
  const signup = await request(null, '/api/auth/sign-up/email', { name, email, password })
  const client = { id: (await signup.json()).user.id, cookie: '' }
  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  assert.ok(mail, 'Captured verification email must arrive')
  const verification = await fetch(mail.url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
  assert.ok([200, 302].includes(verification.status))
  const login = await request(null, '/api/auth/sign-in/email', { email, password })
  client.cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  return client
}
try {
  await app.listen({ host: config.host, port: config.port })
  const author = await register('publication-http-author')
  const moderator = await register('publication-http-reviewer')
  const reader = await register('publication-http-reader')
  // Test-harness server configuration, never a role accepted from registration.
  administrators.add(moderator.id)
  await request(author, '/api/v1/author-profile', { expectedRevision: 0, displayName: 'Paper HTTP author', bio: 'A disposable local verification fixture.' }, 'PUT')
  const document = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
  const draft = await (await request(author, '/api/v1/drafts', { requestId: randomUUID(), document }, 'POST', 201)).json()
  const submissionBody = { requestId: randomUUID(), expectedRevision: 1, description: 'Cross the paper islands with gentle tilts.', difficulty: 'gentle' }
  const first = await (await request(author, `/api/v1/drafts/${draft.id}/submissions`, submissionBody, 'POST', 201)).json()
  const publicPath = `/api/v1/community/publications/${first.publication.id}`
  await request(null, publicPath, undefined, 'GET', 404)
  const decisionPath = `/api/v1/moderation/submissions/${first.submission.id}/decision`
  await request(author, decisionPath, { decision: 'approved', reason: '' }, 'POST', 403)
  const review = await (await request(moderator, `/api/v1/submissions/${first.submission.id}`)).json()
  assert.equal(await canonicalHash(review.document), draft.contentHash)
  let state = (await (await request(moderator, decisionPath, { decision: 'approved', reason: 'The saved map is supported and its route was inspected.' })).json()).publication
  const original = await (await request(null, `${publicPath}/versions/1`)).json()
  assert.equal(original.version.snapshot.contentHash, draft.contentHash)
  await request(author, `/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: { ...document, title: 'A later paper journey' } }, 'PUT')
  const second = await (await request(author, `/api/v1/drafts/${draft.id}/submissions`, { ...submissionBody, requestId: randomUUID(), expectedRevision: 2 }, 'POST', 201)).json()
  state = (await (await request(moderator, `/api/v1/moderation/submissions/${second.submission.id}/decision`, { decision: 'approved', reason: 'Reviewed this later saved revision.' })).json()).publication
  assert.equal((await (await request(null, publicPath)).json()).version.number, 2)
  assert.deepEqual(await (await request(null, `${publicPath}/versions/1`)).json(), original)
  const reportsPath = `${publicPath}/versions/1/reports`
  const reportBody = { category: 'unplayable', details: 'Synthetic moderation fixture: inspect the landing.' }
  const report = (await (await request(reader, reportsPath, reportBody, 'POST', 201)).json()).report
  assert.equal((await (await request(reader, reportsPath, reportBody)).json()).report.id, report.id)
  state = (await (await request(author, `/api/v1/author/publications/${state.id}/visibility`, { expectedRevision: state.revision, hidden: true }, 'PATCH')).json()).publication
  state = (await (await request(moderator, `/api/v1/moderation/publications/${state.id}/visibility`, { expectedRevision: state.revision, blocked: true, reason: 'Synthetic report requires a local review.' }, 'PATCH')).json()).publication
  await request(author, `/api/v1/author/publications/${state.id}/visibility`, { expectedRevision: state.revision, hidden: false }, 'PATCH', 409)
  await request(moderator, `/api/v1/moderation/reports/${report.id}/resolution`, { status: 'action_taken', reason: 'Fixture publication blocked for review.' })
  state = (await (await request(moderator, `/api/v1/moderation/publications/${state.id}/visibility`, { expectedRevision: state.revision, blocked: false, reason: 'The synthetic fixture review is finished.' }, 'PATCH')).json()).publication
  assert.notEqual(state.hiddenAt, null)
  await request(null, publicPath, undefined, 'GET', 404)
  state = (await (await request(author, `/api/v1/author/publications/${state.id}/visibility`, { expectedRevision: state.revision, hidden: false }, 'PATCH')).json()).publication
  assert.equal((await (await request(null, publicPath)).json()).version.number, 2)
  const ownReports = await (await request(reader, '/api/v1/community/my-reports')).json()
  assert.equal(ownReports.items[0].status, 'action_taken')
  const publicJSON = JSON.stringify(original)
  for (const forbidden of [...emails, author.id, moderator.id, reader.id, 'reviewReason', 'draftRevision', 'userId']) assert.ok(!publicJSON.includes(forbidden))
  console.info(JSON.stringify({ status: 'passed', transport: `actual loopback HTTP on isolated port ${port}`, database: 'swaybound_test', accounts: 3, publishedVersions: 2, snapshotHash: draft.contentHash, oldVersionUnchanged: true, hiddenAndBlockedIndependent: true, reportResolution: 'action_taken', scope: 'HTTP protocol and persistence only; no browser or mobile gameplay claim', requests: statuses }))
} finally {
  try { await services.database.user.deleteMany({ where: { email: { in: emails } } }) }
  finally { await app.close(); await rm(directory, { recursive: true, force: true }) }
}
