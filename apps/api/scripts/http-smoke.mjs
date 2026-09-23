import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { loadLocalEnvironment, readConfig } from '../dist/config.js'
import { createDatabase } from '../dist/database.js'
import { MailCapture } from '../dist/mail/capture.js'

loadLocalEnvironment()
const config = readConfig()
const database = createDatabase(config.databaseUrl)
const mailbox = new MailCapture(config.mailDirectory, [config.authUrl, config.webOrigin])
const email = `http-smoke-${randomUUID()}@swaybound.test`
const password = randomBytes(24).toString('base64url')
let userId
let cookie = ''
async function request(path, body, method = body === undefined ? 'GET' : 'POST') {
  return fetch(new URL(path, config.authUrl), { method, redirect: 'manual', headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
}

try {
  assert.equal((await request('/api/v1/ready')).status, 200)
  const signup = await request('/api/auth/sign-up/email', { name: 'Disposable HTTP smoke', email, password, callbackURL: config.webOrigin })
  assert.equal(signup.status, 200)
  userId = (await signup.json()).user.id
  let mail
  for (let attempt = 0; attempt < 20 && !mail; attempt++) {
    mail = (await mailbox.list()).find((entry) => entry.to === email)
    if (!mail) await delay(100)
  }
  assert.ok(mail, 'Verification must arrive in the real local capture directory')
  assert.equal(new URL(mail.url).origin, config.authUrl)
  const verification = await request(mail.url)
  assert.ok([200, 302].includes(verification.status))
  const signin = await request('/api/auth/sign-in/email', { email, password })
  assert.equal(signin.status, 200)
  cookie = signin.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ')
  assert.equal((await request('/api/v1/me')).status, 200)
  const document = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
  const created = await request('/api/v1/drafts', { requestId: randomUUID(), document })
  assert.equal(created.status, 201)
  const draft = await created.json()
  assert.equal(draft.contentHash, '552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645')
  const saved = await request(`/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: { ...document, title: 'HTTP-verified working map' } }, 'PUT')
  assert.equal(saved.status, 200)
  assert.equal((await saved.json()).revision, 2)
  assert.equal((await request(`/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document }, 'PUT')).status, 409)
  assert.equal((await request(`/api/v1/drafts/${draft.id}`)).status, 200)
  console.info(JSON.stringify({ status: 'passed', transport: 'actual loopback HTTP', mail: 'local capture', mapHash: draft.contentHash, savedRevision: 2, staleSaveStatus: 409 }))
} finally {
  // Only the fixture created by this invocation is removed. No user account or
  // pre-existing map is selected by a broad name/prefix deletion.
  if (userId) await database.user.deleteMany({ where: { id: userId, email } })
  await database.$disconnect()
  for (const mail of (await mailbox.list()).filter((entry) => entry.to === email)) await unlink(join(config.mailDirectory, `${mail.id}.json`))
}
