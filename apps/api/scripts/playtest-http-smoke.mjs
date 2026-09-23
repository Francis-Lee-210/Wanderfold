import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { parseResolvedPlaytest, parsePlaytestLink } from '@journalocracy/contracts'
import { loadLocalEnvironment, readConfig } from '../dist/config.js'
import { createDatabase } from '../dist/database.js'
import { MailCapture } from '../dist/mail/capture.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../dist/playtests/runtime.js'

loadLocalEnvironment()
const config = readConfig(); const database = createDatabase(config.databaseUrl)
const mailbox = new MailCapture(config.mailDirectory, [config.authUrl, config.webOrigin])
const email = `playtest-http-${randomUUID()}@swaybound.test`; const password = randomBytes(24).toString('base64url')
let userId; let cookie = ''
async function request(path, body, { method = body === undefined ? 'GET' : 'POST', author = true, bearer } = {}) {
  return fetch(new URL(path, config.authUrl), { method, redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(author && cookie ? { cookie, 'x-swaybound-account': userId } : {}), ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
}
try {
  assert.equal((await request('/api/v1/ready')).status, 200)
  const signup = await request('/api/auth/sign-up/email', { name: 'Disposable playtest HTTP', email, password, callbackURL: config.webOrigin })
  assert.equal(signup.status, 200); userId = (await signup.json()).user.id
  let mail
  for (let attempt = 0; attempt < 30 && !mail; attempt++) { mail = (await mailbox.list()).find(item => item.to === email); if (!mail) await delay(100) }
  assert.ok(mail, 'Local verification mail must arrive'); assert.equal(new URL(mail.url).origin, config.authUrl)
  assert.ok([200, 302].includes((await request(mail.url)).status))
  const login = await request('/api/auth/sign-in/email', { email, password }); assert.equal(login.status, 200)
  cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  const document = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
  const draftResponse = await request('/api/v1/drafts', { requestId: randomUUID(), document }); assert.equal(draftResponse.status, 201)
  const draft = await draftResponse.json()
  const creationBody = { draftId: draft.id, expectedRevision: 1, requestId: randomUUID() }
  const creation = await request('/api/v1/playtest-sessions', creationBody); assert.equal(creation.status, 201)
  const playtest = await creation.json()
  assert.equal(playtest.session.snapshot.contentHash, draft.contentHash)
  assert.equal(parsePlaytestLink(playtest.access.qrUrl).token === playtest.access.token, true)
  const duplicate = await request('/api/v1/playtest-sessions', creationBody); assert.equal(duplicate.status, 200); assert.equal((await duplicate.json()).access, null)
  const save = await request(`/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: { ...document, title: 'Newer than the running snapshot' } }, { method: 'PUT' }); assert.equal(save.status, 200)
  const pinResponse = await request('/api/v1/playtest-sessions/resolve', { pin: playtest.access.pin }, { author: false }); assert.equal(pinResponse.status, 200)
  const resolved = await parseResolvedPlaytest(await pinResponse.json(), LOCAL_PLAYTEST_RUNTIME)
  assert.equal(resolved.snapshot.contentHash, draft.contentHash); assert.equal(resolved.snapshot.draftRevision, 1)
  const qrResponse = await request('/api/v1/playtest-sessions/resolve', { token: playtest.access.token }, { author: false }); assert.equal(qrResponse.status, 200)
  const secondDevice = await parseResolvedPlaytest(await qrResponse.json(), LOCAL_PLAYTEST_RUNTIME)
  assert.notEqual(secondDevice.resultGrant.id, resolved.resultGrant.id)
  // This is a protocol fixture, not a claim that a simulator was played here.
  const report = { clientResultId: randomUUID(), snapshotId: resolved.snapshot.id, contentHash: resolved.snapshot.contentHash, rulesVersion: resolved.snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'tiltX', origins: ['synthetic'] }] } }
  const path = `/api/v1/playtest-sessions/${resolved.sessionId}/results`
  const first = await request(path, report, { author: false, bearer: resolved.resultGrant.token }); assert.equal(first.status, 201); const accepted = await first.json()
  const retried = await request(path, report, { author: false, bearer: resolved.resultGrant.token }); assert.equal(retried.status, 200); assert.equal((await retried.json()).result.id, accepted.result.id)
  const mismatch = await request(path, { ...report, contentHash: '0'.repeat(64) }, { author: false, bearer: resolved.resultGrant.token }); assert.equal(mismatch.status, 409)
  const owner = await request(`/api/v1/playtest-sessions/${resolved.sessionId}`); assert.equal(owner.status, 200); const observed = await owner.json()
  assert.equal(observed.currentDraftRevision, 2); assert.equal(observed.session.snapshot.draftRevision, 1); assert.equal(observed.results.length, 1); assert.equal(observed.results[0].clientClaimed, true)
  const revoked = await request(`/api/v1/playtest-sessions/${resolved.sessionId}/revoke`, {}); assert.equal(revoked.status, 200)
  assert.equal((await request('/api/v1/playtest-sessions/resolve', { token: playtest.access.token }, { author: false })).status, 404)
  assert.equal((await request(path, report, { author: false, bearer: resolved.resultGrant.token })).status, 404)
  console.info(JSON.stringify({ status: 'passed', transport: 'actual loopback HTTP', resultOrigin: 'synthetic protocol fixture; not a simulator playthrough', snapshotHash: resolved.snapshot.contentHash, snapshotRevision: 1, currentDraftRevision: 2, independentDeviceGrants: 2, acceptedReports: observed.results.length, reportStatuses: [first.status, retried.status, mismatch.status], revokedResolveStatus: 404 }))
} finally {
  try { if (userId) await database.user.deleteMany({ where: { id: userId, email } }) }
  finally { await database.$disconnect(); for (const item of (await mailbox.list()).filter(item => item.to === email)) await unlink(join(config.mailDirectory, `${item.id}.json`)) }
}
