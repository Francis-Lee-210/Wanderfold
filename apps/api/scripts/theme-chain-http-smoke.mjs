import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import {
  canonicalHash,
  parsePlaytestLink,
  parsePublicPlayGrant,
  parsePublicPlayResult,
  parsePublicStage,
  parseResolvedPlaytest,
  LEVEL_THEMES,
  UNIVERSAL_TRAVERSAL_COMPONENTS,
} from '@journalocracy/contracts'
import { loadLocalEnvironment, readConfig } from '../dist/config.js'
import { buildApp } from '../dist/app.js'
import { createServices } from '../dist/services.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../dist/playtests/runtime.js'

// This smoke uses real loopback HTTP and only the dedicated disposable test
// database. All completion reports below are protocol fixtures, never claims
// that a phone or person played or reviewed the maps.
loadLocalEnvironment()
assert.ok(process.env.TEST_DATABASE_URL, 'TEST_DATABASE_URL is required')
const databaseUrl = new URL(process.env.TEST_DATABASE_URL)
assert.equal(databaseUrl.hostname, '127.0.0.1')
assert.equal(databaseUrl.pathname, '/swaybound_test')
assert.ok(['postgres:', 'postgresql:'].includes(databaseUrl.protocol))

const port = process.env.SWAYBOUND_THEME_CHAIN_HTTP_PORT ?? '3012'
const run = randomUUID()
const emailSuffix = `-${run}@swaybound.test`
const directory = await mkdtemp(join(tmpdir(), 'swaybound-theme-chain-http-'))
const config = readConfig({
  ...process.env,
  HOST: '127.0.0.1',
  DATABASE_URL: databaseUrl.href,
  PORT: port,
  BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
  WEB_ORIGIN: process.env.SWAYBOUND_THEME_CHAIN_WEB_ORIGIN ?? 'http://127.0.0.1:5173',
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  LOCAL_MAIL_DIRECTORY: directory,
  ADMIN_USER_IDS: '',
})
assert.equal(config.host, '127.0.0.1')
assert.equal(config.databaseUrl, databaseUrl.href)

const admins = new Set()
const services = createServices({ ...config, adminUserIds: admins })
const app = buildApp({}, services)
const record = {
  status: 'running',
  recordedAt: new Date().toISOString(),
  transport: `actual loopback HTTP at ${config.authUrl}`,
  database: '127.0.0.1/swaybound_test',
  accounts: 0,
  syntheticCompletionReceiptsOnly: true,
  humanModerationPerformed: false,
  actualMobileGameplayPerformed: false,
  themes: [],
  requests: [],
  authRateLimitWaitSeconds: 0,
  playtestResolveRateLimitWaitSeconds: 0,
}
const emails = []
let activeTheme = 'setup'
let listenerStarted = false
let resolveWindowMinute = Math.floor(Date.now() / 60000)
let resolvesInMinute = 0
let resolveWindowHour = Math.floor(Date.now() / 3600000)
let resolvesInHour = 0

const safePath = value => value.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi, ':id')

async function rawRequest(client, path, body, method = body === undefined ? 'GET' : 'POST', extraHeaders = {}) {
  const url = new URL(path, config.authUrl)
  assert.equal(url.origin, config.authUrl, 'Smoke traffic must stay on its loopback listener')
  const response = await fetch(url, {
    method,
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: {
      origin: config.webOrigin,
      'content-type': 'application/json',
      ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}),
      ...extraHeaders,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  record.requests.push({ theme: activeTheme, method, path: safePath(url.pathname), status: response.status })
  return response
}

async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200, extraHeaders = {}) {
  const response = await rawRequest(client, path, body, method, extraHeaders)
  const choices = Array.isArray(expected) ? expected : [expected]
  if (!choices.includes(response.status)) {
    const error = await response.clone().json().catch(() => ({}))
    assert.fail(`${method} ${safePath(new URL(path, config.authUrl).pathname)} returned ${response.status} (${error.code ?? 'unknown'}); expected ${choices.join(' or ')}`)
  }
  return response
}

async function authRequest(path, body) {
  let response = await rawRequest(null, path, body, 'POST')
  if (response.status === 429) {
    const headerDelay = Number(response.headers.get('retry-after'))
    const waitMs = Number.isFinite(headerDelay) && headerDelay > 0 ? headerDelay * 1000 : 61000
    record.authRateLimitWaitSeconds += Math.ceil(waitMs / 1000)
    await delay(waitMs + 250)
    response = await rawRequest(null, path, body, 'POST')
  }
  assert.equal(response.status, 200, `POST ${path} returned ${response.status}`)
  return response
}

async function resolvePlaytest(body) {
  let now = Date.now()
  let currentMinute = Math.floor(now / 60000)
  if (currentMinute !== resolveWindowMinute) { resolveWindowMinute = currentMinute; resolvesInMinute = 0 }
  if (resolvesInMinute >= config.playtestResolveLimit) {
    const waitMs = (resolveWindowMinute + 1) * 60000 - now + 100
    record.playtestResolveRateLimitWaitSeconds += Math.ceil(waitMs / 1000)
    await delay(waitMs)
    now = Date.now()
    resolveWindowMinute = Math.floor(now / 60000)
    resolvesInMinute = 0
  }

  now = Date.now()
  let currentHour = Math.floor(now / 3600000)
  if (currentHour !== resolveWindowHour) { resolveWindowHour = currentHour; resolvesInHour = 0 }
  if (resolvesInHour >= config.playtestResolveLimit * 6) {
    const waitMs = (resolveWindowHour + 1) * 3600000 - now + 100
    record.playtestResolveRateLimitWaitSeconds += Math.ceil(waitMs / 1000)
    await delay(waitMs)
    resolveWindowHour = Math.floor(Date.now() / 3600000)
    resolvesInHour = 0
    resolveWindowMinute = Math.floor(Date.now() / 60000)
    resolvesInMinute = 0
  }

  const response = await request(null, '/api/v1/playtest-sessions/resolve', body, 'POST', 200)
  resolvesInMinute++
  resolvesInHour++
  return response
}

async function register(name) {
  const email = `${name}${emailSuffix}`
  emails.push(email)
  const password = randomBytes(24).toString('base64url')
  const signup = await authRequest('/api/auth/sign-up/email', { name, email, password, callbackURL: config.webOrigin })
  const signupData = await signup.json()
  assert.equal(typeof signupData.user?.id, 'string')
  const client = { id: signupData.user.id, email, cookie: '' }

  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  assert.ok(mail, 'Local verification mail must be captured')
  const verification = new URL(mail.url)
  assert.equal(verification.origin, config.authUrl, 'Verification requests must stay on the loopback listener')
  const verified = await request(null, verification.href, undefined, 'GET', [200, 302])
  assert.ok([200, 302].includes(verified.status))

  const login = await authRequest('/api/auth/sign-in/email', { email, password })
  client.cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  assert.ok(client.cookie)
  return client
}

const universal = process.env.SWAYBOUND_THEME_CHAIN_UNIVERSAL === '1'
record.fixtureScope = universal ? 'nine components across Paper Theatre and all eight ordinary scenes' : 'six shared mechanisms across three representative scenes'
const sharedMechanismFixtures = JSON.parse(await readFile(new URL(`../../../packages/contracts/fixtures/v2/${universal ? 'theme-universal-components' : 'theme-shared-mechanisms'}.json`, import.meta.url), 'utf8'))
function levelFor({ assetPackId, themeId, title }) {
  const fixture = sharedMechanismFixtures.find(entry => entry.document.assetPackId === assetPackId && entry.document.themeId === themeId)
  assert.ok(fixture, 'A reviewed scene fixture is required')
  const document = { ...structuredClone(fixture.document), title }
  const kinds = universal ? UNIVERSAL_TRAVERSAL_COMPONENTS : ['gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock']
  assert.equal(document.entities.filter(entity => kinds.includes(entity.kind)).length, kinds.length)
  const spawn = document.entities.find(entity => entity.kind === 'playerSpawn')
  const goal = document.entities.find(entity => entity.kind === 'goal')
  assert.ok(spawn && goal, 'Protocol fixtures must have a spawn and goal')
  assert.notDeepEqual({ x: spawn.x, y: spawn.y }, { x: goal.x, y: goal.y }, 'Fixture markers must not overlap')
  for (const marker of [spawn, goal]) assert.notEqual(document.terrain[marker.y * document.dimensions.width + marker.x], 'solid', 'Fixture markers must remain above terrain')
  return document
}

function syntheticCompletion(resolved, durationMs) {
  const snapshot = resolved.snapshot ?? resolved.version?.snapshot
  assert.ok(snapshot, 'A synthetic report must be tied to a fixed snapshot')
  return {
    clientResultId: randomUUID(),
    snapshotId: snapshot.id,
    contentHash: snapshot.contentHash,
    rulesVersion: snapshot.rulesVersion,
    outcome: 'passed',
    attempts: 1,
    durationMs,
    inputUsage: { movement: ['keyboard'], world: [] },
  }
}

const themes = universal ? [{assetPackId:'paper-theatre-v1',height:24}, ...Object.entries(LEVEL_THEMES).map(([themeId, theme])=>({assetPackId:theme.assetPackId,themeId,editedThemeId:Object.keys(LEVEL_THEMES).find(id=>id!==themeId && LEVEL_THEMES[id].assetPackId===theme.assetPackId),height:24}))] : [
  { assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-cave', editedThemeId: 'glowworm-outdoor', height: 64 },
  { assetPackId: 'alpine-gouache-v1', themeId: 'alpine-storm', editedThemeId: 'alpine-rain', height: 64, alpine: true },
  { assetPackId: 'round-door-gouache-v1', themeId: 'round-door-volcanic', editedThemeId: 'round-door-pastoral', height: 64 },
]

async function verifyTheme(author, reviewer, reader, scenario) {
  activeTheme = scenario.themeId ?? 'paper-theatre'
  const title = `Theme protocol fixture ${activeTheme}`
  const document = levelFor({ ...scenario, title })
  const created = await request(author, '/api/v1/drafts', { requestId: randomUUID(), document }, 'POST', 201)
  const draft = await created.json()
  assert.equal(draft.document.themeId, scenario.themeId)
  assert.equal(draft.document.dimensions.width, universal ? 64 : 32)
  assert.equal(draft.document.dimensions.height, scenario.height)
  const contentHash = await canonicalHash(document)
  assert.equal(draft.contentHash, contentHash)

  const savedResponse = await request(author, `/api/v1/drafts/${draft.id}/saved-versions`, {
    requestId: randomUUID(), expectedRevision: 1, name: 'Original theme checkpoint', notes: 'Disposable HTTP protocol fixture.',
  }, 'POST', 201)
  const savedVersion = await savedResponse.json()
  assert.equal(savedVersion.contentHash, contentHash)
  assert.deepEqual(savedVersion.document, document)

  const sessionResponse = await request(author, '/api/v1/playtest-sessions', {
    draftId: draft.id, expectedRevision: 1, requestId: randomUUID(),
  }, 'POST', 201)
  const playtest = await sessionResponse.json()
  assert.equal(playtest.session.snapshot.contentHash, contentHash)
  assert.equal(playtest.session.snapshot.assetPackId, scenario.assetPackId)
  assert.equal(parsePlaytestLink(playtest.access.qrUrl).token, playtest.access.token)

  const pinResolved = await parseResolvedPlaytest(await (await resolvePlaytest({ pin: playtest.access.pin })).json(), LOCAL_PLAYTEST_RUNTIME)
  const qrResolved = await parseResolvedPlaytest(await (await resolvePlaytest({ token: playtest.access.token })).json(), LOCAL_PLAYTEST_RUNTIME)
  assert.notEqual(pinResolved.resultGrant.id, qrResolved.resultGrant.id, 'PIN and QR resolutions must receive independent result grants')
  assert.equal(await canonicalHash(pinResolved.snapshot.document), contentHash)
  assert.deepEqual(qrResolved.snapshot.document, document)

  const temporaryResultPath = `/api/v1/playtest-sessions/${playtest.session.id}/results`
  const pinReceipt = await request(null, temporaryResultPath, syntheticCompletion(pinResolved, 1100), 'POST', 201, { authorization: `Bearer ${pinResolved.resultGrant.token}` })
  const qrReceipt = await request(null, temporaryResultPath, syntheticCompletion(qrResolved, 1200), 'POST', 201, { authorization: `Bearer ${qrResolved.resultGrant.token}` })
  assert.ok((await pinReceipt.json()).result)
  assert.ok((await qrReceipt.json()).result)

  const crossOwner = await request(reviewer, `/api/v1/drafts/${draft.id}/saved-versions/${savedVersion.id}`, undefined, 'GET', 404)
  assert.equal(crossOwner.status, 404)
  const submitted = await (await request(author, `/api/v1/drafts/${draft.id}/submissions`, {
    requestId: randomUUID(), expectedRevision: 1,
    description: `Fixed ${scenario.themeId} protocol fixture; no gameplay is claimed.`, difficulty: 'gentle',
  }, 'POST', 201)).json()
  await request(author, `/api/v1/moderation/submissions/${submitted.submission.id}/decision`, { decision: 'approved', reason: '' }, 'POST', 403)
  const approved = await (await request(reviewer, `/api/v1/moderation/submissions/${submitted.submission.id}/decision`, {
    decision: 'approved', reason: 'Fictional local test moderator approved this protocol fixture.',
  }, 'POST', 200)).json()

  const publicPath = `/api/v1/community/publications/${submitted.publication.id}`
  const originalStageRaw = await (await request(null, `${publicPath}/versions/1`, undefined, 'GET', 200)).json()
  const originalStage = await parsePublicStage(originalStageRaw, LOCAL_PLAYTEST_RUNTIME)
  assert.equal(originalStage.version.snapshot.contentHash, contentHash)
  assert.deepEqual(originalStage.document, document)
  assert.equal(originalStage.author.id, approved.publication.author.id)

  const grantPath = `${publicPath}/versions/1/play-grants`
  const publicGrant = await parsePublicPlayGrant(await (await request(null, grantPath, {
    versionId: originalStage.version.id, contentHash: originalStage.version.snapshot.contentHash,
  }, 'POST', 201)).json(), originalStage, LOCAL_PLAYTEST_RUNTIME)
  assert.deepEqual(publicGrant.document, document)

  const editedDocument = { ...document, title: `${title} edited`, themeId: scenario.editedThemeId }
  if (!scenario.editedThemeId) delete editedDocument.themeId
  if (scenario.alpine) delete editedDocument.alpineBackground
  const editedDraft = await (await request(author, `/api/v1/drafts/${draft.id}`, {
    expectedRevision: 1, document: editedDocument,
  }, 'PUT', 200)).json()
  assert.notEqual(editedDraft.contentHash, contentHash)

  const storedSavedVersion = await (await request(author, `/api/v1/drafts/${draft.id}/saved-versions/${savedVersion.id}`, undefined, 'GET', 200)).json()
  assert.deepEqual(storedSavedVersion, savedVersion)
  const sessionState = await (await request(author, `/api/v1/playtest-sessions/${playtest.session.id}`, undefined, 'GET', 200)).json()
  assert.equal(sessionState.currentDraftRevision, 2)
  assert.equal(sessionState.session.snapshot.contentHash, contentHash)
  assert.equal(sessionState.session.snapshot.assetPackId, scenario.assetPackId)
  assert.equal(sessionState.results.length, 2)
  // Record only credential availability booleans. Raw PINs and tokens stay out
  // of evidence even if another integration runner changes the test DB.
  const storedSession = await services.database.playtestSession.findUnique({ where: {id: playtest.session.id}, select: {pinLookup:true,revokedAt:true,expiresAt:true} })
  assert.ok(storedSession?.pinLookup, 'The active test session must still own its PIN allocation before re-entry')
  assert.equal(storedSession.revokedAt, null)
  const resolvedAfterEdit = await parseResolvedPlaytest(await (await resolvePlaytest({ pin: playtest.access.pin })).json(), LOCAL_PLAYTEST_RUNTIME)
  assert.deepEqual(resolvedAfterEdit.snapshot.document, document)
  assert.equal(resolvedAfterEdit.snapshot.contentHash, contentHash)

  const stageAfterEditRaw = await (await request(null, `${publicPath}/versions/1`, undefined, 'GET', 200)).json()
  assert.deepEqual(stageAfterEditRaw, originalStageRaw, 'Draft edits must not alter the fixed published version')
  const stageAfterEdit = await parsePublicStage(stageAfterEditRaw, LOCAL_PLAYTEST_RUNTIME)
  assert.equal(stageAfterEdit.author.id, originalStage.author.id)
  assert.equal(stageAfterEdit.version.snapshot.contentHash, contentHash)
  assert.deepEqual(stageAfterEdit.document, document)
  assert.deepEqual(publicGrant.document, document)
  if (scenario.alpine) {
    assert.equal(stageAfterEdit.document.alpineBackground, 'mountain-modules-v1')
    assert.equal(storedSavedVersion.document.alpineBackground, 'mountain-modules-v1')
    assert.equal(resolvedAfterEdit.snapshot.document.alpineBackground, 'mountain-modules-v1')
  }

  const report = {
    publicationId: publicGrant.id,
    versionId: publicGrant.version.id,
    versionNumber: publicGrant.version.number,
    completion: syntheticCompletion(publicGrant, 1600),
  }
  const receipt = await (await request(null, `/api/v1/community/play-grants/${publicGrant.resultGrant.id}/results`, report, 'POST', 201, {
    authorization: `Bearer ${publicGrant.resultGrant.token}`,
  })).json()
  assert.equal(receipt.result.grantId, publicGrant.resultGrant.id)
  const publicResult = { ...receipt.result }
  delete publicResult.grantId
  parsePublicPlayResult(publicResult)
  assert.equal(receipt.result.versionId, originalStage.version.id)
  assert.equal(receipt.result.versionNumber, 1)
  assert.equal(receipt.result.clientClaimed, true)

  const readerDenied = await request(reader, `/api/v1/author/publications/${originalStage.id}/play-results?version=1`, undefined, 'GET', 404)
  assert.equal(readerDenied.status, 404)
  const ownerResults = await (await request(author, `/api/v1/author/publications/${originalStage.id}/play-results?version=1`, undefined, 'GET', 200)).json()
  assert.equal(ownerResults.items.length, 1)
  assert.equal(ownerResults.items[0].versionId, originalStage.version.id)
  assert.equal(ownerResults.items[0].versionNumber, 1)
  assert.equal(ownerResults.items[0].clientClaimed, true)

  // Nine scenes exceed the eight-active-session author budget. Each completed
  // disposable protocol session is explicitly revoked before the next scene.
  if (universal) {
    const revoked = await (await request(author, `/api/v1/playtest-sessions/${playtest.session.id}/revoke`, {}, 'POST', 200)).json()
    assert.equal(revoked.session.state, 'revoked')
  }

  return {
    themeId: scenario.themeId,
    assetPackId: scenario.assetPackId,
    mapSize: `${document.dimensions.width}x${document.dimensions.height}`,
    alpineBackground: document.alpineBackground ?? null,
    savedVersionStatus: 201,
    independentPinAndQrResolves: true,
    temporarySyntheticReceipts: [pinReceipt.status, qrReceipt.status],
    crossOwnerSavedVersionStatus: crossOwner.status,
    authorSelfReviewStatus: 403,
    fictionalModeratorApprovalStatus: 200,
    publicVersionNumber: originalStage.version.number,
    publicGrantStatus: 201,
    draftChangedAfterPublication: true,
    savedVersionAndPlaytestSnapshotUnchanged: true,
    publicVersionHashAndBackgroundUnchanged: true,
    publicSyntheticReceiptStatus: 201,
    ownerCanReadReceipt: true,
    otherAccountCannotReadReceipt: readerDenied.status === 404,
    ...(universal ? {completedFixtureSessionRevoked:true} : {}),
    snapshotHash: contentHash,
  }
}

let primaryError
try {
  await app.listen({ host: '127.0.0.1', port: config.port })
  listenerStarted = true
  await request(null, '/api/v1/ready', undefined, 'GET', 200)
  const author = await register('theme-http-author')
  const reviewer = await register('theme-http-reviewer')
  const reader = await register('theme-http-reader')
  record.accounts = 3
  admins.add(reviewer.id)
  await request(author, '/api/v1/author-profile', {
    expectedRevision: 0, displayName: 'Theme HTTP fixture author', bio: 'Disposable local protocol verification.',
  }, 'PUT', 200)

  for (const scenario of themes) record.themes.push(await verifyTheme(author, reviewer, reader, scenario))
  record.status = 'passed'
} catch (error) {
  primaryError = error
  record.status = 'failed'
  record.failure = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
} finally {
  try {
    if (emails.length) await services.database.user.deleteMany({ where: { email: { in: emails } } })
  } catch (error) {
    record.cleanupFailure = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    record.status = 'failed'
  }
  try {
    if (listenerStarted || app) await app.close()
  } catch (error) {
    record.cleanupFailure ??= error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    record.status = 'failed'
  }
  await rm(directory, { recursive: true, force: true })
  record.finishedAt = new Date().toISOString()
  record.requestCount = record.requests.length
  const evidencePath = process.env.SWAYBOUND_THEME_CHAIN_EVIDENCE_PATH ?? new URL('../../../docs/evidence/2026-10-03-theme-editor/theme-http-results.json', import.meta.url)
  await writeFile(evidencePath, `${JSON.stringify(record, null, 2)}\n`, 'utf8')
  console.info(JSON.stringify(record))
}

if (record.status === 'failed') {
  if (primaryError) console.error(primaryError)
  process.exitCode = 1
}
