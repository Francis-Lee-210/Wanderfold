import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { canonicalHash, parsePublicStage, parsePublicPlayGrant, parsePublicPlayResult } from '@journalocracy/contracts'
import { loadLocalEnvironment, readConfig } from '../dist/config.js'
import { buildApp } from '../dist/app.js'
import { createServices } from '../dist/services.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../dist/playtests/runtime.js'

// Actual compiled HTTP and a dedicated test database. No normal API restart,
// migration, administrator assignment or simulated gameplay completion.
loadLocalEnvironment()
const databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(databaseUrl.hostname, '127.0.0.1'); assert.equal(databaseUrl.pathname, '/swaybound_test')
assert.ok(['postgres:', 'postgresql:'].includes(databaseUrl.protocol))
const directory = await mkdtemp(join(tmpdir(), 'swaybound-public-play-http-'))
const config = readConfig({ ...process.env, DATABASE_URL: databaseUrl.href, PORT: '3002', BETTER_AUTH_URL: 'http://127.0.0.1:3002', BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), LOCAL_MAIL_DIRECTORY: directory, ADMIN_USER_IDS: '' })
const administrators = new Set(), services = createServices({ ...config, adminUserIds: administrators }), app = buildApp({}, services)
const run = randomUUID(), emails = [], statuses = []
async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200, headers = {}) {
  const response = await fetch(new URL(path, config.authUrl), { method, redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}), ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  assert.ok((Array.isArray(expected) ? expected : [expected]).includes(response.status), `${method} ${path}: ${response.status}`)
  statuses.push({ method, path, status: response.status })
  return response
}
async function register(name) {
  const email = `${name}-${run}@swaybound.test`; emails.push(email)
  const password = randomBytes(24).toString('base64url')
  const client = { id: (await (await request(null, '/api/auth/sign-up/email', { name, email, password })).json()).user.id, cookie: '' }
  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  assert.ok(mail)
  assert.ok([200, 302].includes((await fetch(mail.url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })).status))
  const login = await request(null, '/api/auth/sign-in/email', { email, password })
  client.cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  return client
}
try {
  await app.listen({ host: config.host, port: config.port })
  await request(null, '/api/v1/ready')
  const author = await register('public-play-http-author'), reviewer = await register('public-play-http-reviewer'), reader = await register('public-play-http-reader')
  administrators.add(reviewer.id)
  await request(author, '/api/v1/author-profile', { expectedRevision: 0, displayName: 'Public play HTTP fixture', bio: 'Disposable protocol verification.' }, 'PUT')
  const document = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
  const draft = await (await request(author, '/api/v1/drafts', { requestId: randomUUID(), document }, 'POST', 201)).json()
  const submit = revision => request(author, `/api/v1/drafts/${draft.id}/submissions`, { requestId: randomUUID(), expectedRevision: revision, description: 'Synthetic public-play protocol fixture.', difficulty: 'gentle' }, 'POST', 201).then(reply => reply.json())
  const pending = await submit(1), publicPath = `/api/v1/community/publications/${pending.publication.id}`
  const startPath = `${publicPath}/versions/1/play-grants`, startBody = { versionId: pending.submission.id, contentHash: draft.contentHash }
  await request(null, startPath, startBody, 'POST', 404)
  const approve = submission => request(reviewer, `/api/v1/moderation/submissions/${submission.id}/decision`, { decision: 'approved', reason: '' }).then(reply => reply.json())
  await approve(pending.submission)
  const stage = await parsePublicStage(await (await request(null, `${publicPath}/versions/1`)).json(), LOCAL_PLAYTEST_RUNTIME)
  const grant = await parsePublicPlayGrant(await (await request(null, startPath, startBody, 'POST', 201)).json(), stage, LOCAL_PLAYTEST_RUNTIME)
  assert.equal(await canonicalHash(grant.document), draft.contentHash)
  await request(author, `/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: { ...document, title: 'Later public-play HTTP version' } }, 'PUT')
  let state = (await approve((await submit(2)).submission)).publication
  assert.equal((await (await request(null, publicPath)).json()).version.number, 2)
  assert.deepEqual(await (await request(null, `${publicPath}/versions/1`)).json(), stage)
  const report = { publicationId: stage.id, versionId: stage.version.id, versionNumber: 1, completion: { clientResultId: randomUUID(), snapshotId: stage.version.snapshot.id, contentHash: draft.contentHash, rulesVersion: stage.version.snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs: 12345, inputUsage: { movement: ['replay'], world: stage.version.sources.map(source => ({ source, origins: ['synthetic'] })) } } }
  const resultPath = `/api/v1/community/play-grants/${grant.resultGrant.id}/results`, bearer = { authorization: `Bearer ${grant.resultGrant.token}` }
  await request(null, resultPath, report, 'POST', 401)
  await request(null, resultPath, { ...report, versionNumber: 2 }, 'POST', 409, bearer)
  const receipts = await Promise.all([request(null, resultPath, report, 'POST', [200, 201], bearer), request(null, resultPath, report, 'POST', [200, 201], bearer)])
  assert.deepEqual(receipts.map(reply => reply.status).sort(), [200, 201])
  const [first, retry] = await Promise.all(receipts.map(reply => reply.json()))
  assert.equal(first.result.id, retry.result.id); assert.equal(first.result.grantId, grant.resultGrant.id)
  const { grantId, ...result } = first.result
  assert.equal(grantId, grant.resultGrant.id); assert.deepEqual(parsePublicPlayResult(result), result)
  await request(null, resultPath, { ...report, completion: { ...report.completion, attempts: 8 } }, 'POST', 409, bearer)
  const resultsPath = `/api/v1/author/publications/${stage.id}/play-results`
  await request(reader, resultsPath, undefined, 'GET', 404)
  await request(null, resultsPath, undefined, 'GET', 401)
  state = (await (await request(author, `/api/v1/author/publications/${state.id}/visibility`, { expectedRevision: state.revision, hidden: true }, 'PATCH')).json()).publication
  await request(null, startPath, startBody, 'POST', 404)
  await request(null, resultPath, report, 'POST', 200, bearer)
  state = (await (await request(reviewer, `/api/v1/moderation/publications/${state.id}/visibility`, { expectedRevision: state.revision, blocked: true, reason: 'Local public-play moderation fixture.' }, 'PATCH')).json()).publication
  await request(null, startPath, startBody, 'POST', 404)
  const offline = { ...report, completion: { ...report.completion, clientResultId: randomUUID() } }
  await request(null, resultPath, offline, 'POST', 201, bearer)
  const owner = await (await request(author, `${resultsPath}?version=1`)).json()
  assert.equal(owner.items.length, 2); assert.equal(owner.nextCursor, null)
  for (const item of owner.items) { assert.equal(item.versionNumber, 1); assert.equal(item.clientClaimed, true); parsePublicPlayResult(item) }
  for (const forbidden of [grant.resultGrant.token, 'tokenHash', 'grantId', 'reportHash', ...emails]) assert.ok(!JSON.stringify(owner).includes(forbidden))
  console.info(JSON.stringify({ status: 'passed', transport: 'actual compiled loopback HTTP on isolated port 3002', database: 'swaybound_test', accounts: 3, approvedVersions: 2, oldVersionUnchanged: true, concurrentResultRetry: [200, 201], ownerResults: 2, snapshotHash: draft.contentHash, hiddenAndBlockedRejectNewStarts: true, issuedOfflineResultAccepted: true, scope: 'Synthetic protocol reports and persistence only; no actual gameplay or hardware claim', requests: statuses }))
} finally {
  try { await services.database.user.deleteMany({ where: { email: { in: emails } } }) }
  finally { await app.close(); await rm(directory, { recursive: true, force: true }) }
}
