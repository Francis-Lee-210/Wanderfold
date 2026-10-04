import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { canonicalHash, canonicalJson, createEmptyLevelV1, LEVEL_THEMES, parseLevelV2, parsePlaytestLink, parsePublicPlayGrant, parsePublicPlayResult, parsePublicStage, parseResolvedPlaytest, UNIVERSAL_TRAVERSAL_COMPONENTS } from '@journalocracy/contracts'
import { readConfig } from '../../../../apps/api/dist/config.js'
import { buildApp } from '../../../../apps/api/dist/app.js'
import { createServices } from '../../../../apps/api/dist/services.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../../../../apps/api/dist/playtests/runtime.js'

// Derived from apps/api/scripts/theme-chain-http-smoke.mjs. All mutations use
// disposable synthetic accounts over actual loopback HTTP. Never run alongside
// DB integration tests: their simulated clocks can expire unrelated test PINs.
const check = (condition, label) => { if (!condition) { const error = new Error(label); error.name = 'AcceptanceFailure'; throw error } }
const same = (actual, expected, label) => check(canonicalJson(actual) === canonicalJson(expected), label)
const resultFile = process.env.SWAYBOUND_RETIREMENT_RESULT_FILE ?? 'results.json'
check(/^[a-z0-9.-]+\.json$/.test(resultFile), 'Result filename must remain in the evidence directory')
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
check(['postgres:', 'postgresql:'].includes(database.protocol) && database.hostname === '127.0.0.1' && database.port === '55438' && database.pathname === '/swaybound_test', 'Only 127.0.0.1:55438/swaybound_test is allowed')
const fixtures = JSON.parse(await readFile(new URL('../../../../packages/contracts/fixtures/v2/theme-universal-components.json', import.meta.url), 'utf8'))
const sceneIds = Object.keys(LEVEL_THEMES)
check(sceneIds.length === 8, 'Expected the eight supported scenes')
function fixture(sceneId) {
  const row = fixtures.find(row => sceneId ? row.document.themeId === sceneId : row.document.assetPackId === 'paper-theatre-v1')
  check(row, 'Required universal fixture missing')
  const document = parseLevelV2({ ...structuredClone(row.document), title: `HTTP retirement ${sceneId ?? 'Paper V2'}` }, 'playable')
  check(UNIVERSAL_TRAVERSAL_COMPONENTS.every(kind => document.entities.some(entity => entity.kind === kind)), 'Universal component coverage missing')
  return document
}
const cases = [...sceneIds.map(id => ({ id, document: fixture(id) })), { id: 'paper-v2', document: fixture() }, { id: 'paper-v1', document: createEmptyLevelV1() }]
const run = randomUUID(), suffix = `-${run}@swaybound.test`, emails = []
const directory = await mkdtemp(join(tmpdir(), 'swaybound-retirement-http-'))
const port = process.env.SWAYBOUND_RETIREMENT_HTTP_PORT ?? '3019'
const config = readConfig({ ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: port, DATABASE_URL: database.href,
  BETTER_AUTH_URL: `http://127.0.0.1:${port}`, WEB_ORIGIN: 'http://127.0.0.1:5209', MAIL_TRANSPORT: 'capture',
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  LOCAL_MAIL_DIRECTORY: directory, ADMIN_USER_IDS: '', WEB_STATIC_DIRECTORY: undefined })
const admins = new Set(), services = createServices({ ...config, adminUserIds: admins }), app = buildApp({}, services)
const evidence = { status: 'running', startedAt: new Date().toISOString(), transport: 'actual loopback HTTP', database: '127.0.0.1:55438/swaybound_test', accounts: 0,
  syntheticCompletionReceiptsOnly: true, humanModerationPerformed: false, nativeDeviceGameplayPerformed: false, qrCameraScanPerformed: false,
  scenes: [], paperCompatibility: [], listFilters: null, requestCount: 0, responseStatuses: {}, throttleWaitSeconds: 0, cleanup: false }
let phase = 'setup', lastRequest = null
const excluded = 'excludeAssetPack=paper-theatre-v1'
const safeRoute = path => new URL(path, config.authUrl).pathname.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi, ':id')
async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200, headers = {}) {
  const url = new URL(path, config.authUrl)
  check(url.origin === config.authUrl, 'Traffic must remain on the isolated loopback listener')
  for (let attempt = 0; attempt < 3; attempt++) {
    lastRequest = { method, route: safeRoute(path), attempt: attempt + 1 }
    const response = await fetch(url, { method, redirect: 'manual', signal: AbortSignal.timeout(30000), headers: { origin: config.webOrigin, 'content-type': 'application/json', ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}), ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
    evidence.requestCount++; evidence.responseStatuses[response.status] = (evidence.responseStatuses[response.status] ?? 0) + 1
    if (response.status === 429 && attempt < 2) {
      const error = await response.json().catch(() => ({}))
      const seconds = Number(response.headers.get('retry-after') ?? error.details?.retryAfter ?? error.retryAfter ?? 60)
      check(Number.isFinite(seconds) && seconds > 0 && seconds <= 60, 'Rate-limit wait exceeds this bounded acceptance run')
      evidence.throttleWaitSeconds += seconds
      console.info(`${phase}: respecting local rate limit (${seconds}s)`)
      await delay(seconds * 1000 + 150)
      continue
    }
    check((Array.isArray(expected) ? expected : [expected]).includes(response.status), `${method} ${safeRoute(path)} returned ${response.status}; expected ${expected}`)
    return response
  }
  throw new Error('Request retry budget exhausted')
}
const json = async (...args) => (await request(...args)).json()
async function register(name) {
  const email = `${name}${suffix}`, password = `Aa7!${randomBytes(24).toString('base64url')}`
  emails.push(email)
  const signup = await json(null, '/api/auth/sign-up/email', { name, email, password, callbackURL: config.webOrigin })
  check(typeof signup.user?.id === 'string', 'Synthetic account was not created')
  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  check(mail, 'Local verification mail was not captured')
  await request(null, mail.url, undefined, 'GET', [200, 302])
  const login = await request(null, '/api/auth/sign-in/email', { email, password })
  const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  check(cookie, 'Synthetic account sign-in did not produce a cookie')
  return { id: signup.user.id, cookie }
}
const capture = (author, draft, revision) => json(author, `/api/v1/drafts/${draft.id}/saved-versions`, { requestId: randomUUID(), expectedRevision: revision, name: `Fixed revision ${revision}`, notes: 'Disposable HTTP acceptance fixture.' }, 'POST', 201)
const createSession = (author, draft, revision) => json(author, '/api/v1/playtest-sessions', { draftId: draft.id, expectedRevision: revision, requestId: randomUUID() }, 'POST', 201)
const revoke = (author, session) => request(author, `/api/v1/playtest-sessions/${session.id}/revoke`, {}, 'POST', 200)
const resolve = async body => parseResolvedPlaytest(await json(null, '/api/v1/playtest-sessions/resolve', body), LOCAL_PLAYTEST_RUNTIME)
function completion(snapshot, durationMs) { return { clientResultId: randomUUID(), snapshotId: snapshot.id, contentHash: snapshot.contentHash, rulesVersion: snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs, inputUsage: { movement: ['keyboard'], world: [] } } }
async function publish(author, moderator, draft, revision) {
  const pending = await json(author, `/api/v1/drafts/${draft.id}/submissions`, { requestId: randomUUID(), expectedRevision: revision, description: 'Synthetic protocol fixture; no gameplay or human review is claimed.', difficulty: 'gentle' }, 'POST', 201)
  return json(moderator, `/api/v1/moderation/submissions/${pending.submission.id}/decision`, { decision: 'approved', reason: 'Automated fictional moderator for local protocol acceptance.' })
}
async function verifyCase(author, moderator, reader, scenario) {
  phase = scenario.id
  const document = scenario.document, hash = await canonicalHash(document)
  const draft = await json(author, '/api/v1/drafts', { requestId: randomUUID(), document }, 'POST', 201)
  check(draft.contentHash === hash, 'Draft hash does not match submitted document')
  const saved = await capture(author, draft, 1), created = await createSession(author, draft, 1)
  check(saved.contentHash === hash && created.session.snapshot.contentHash === hash, 'Named version/playtest hash changed')
  same(saved.document, document, 'Named version changed the fixed document')
  check(parsePlaytestLink(created.access.qrUrl).token === created.access.token, 'QR link did not carry the issued token')
  const pin = await resolve({ pin: created.access.pin }), qr = await resolve({ token: created.access.token })
  check(pin.resultGrant.id !== qr.resultGrant.id, 'QR/PIN resolves did not issue independent grants')
  for (const resolved of [pin, qr]) {
    check(await canonicalHash(resolved.snapshot.document) === hash, 'Resolved fixed document hash changed')
    const report = completion(resolved.snapshot, 1200)
    const path = `/api/v1/playtest-sessions/${created.session.id}/results`, headers = { authorization: `Bearer ${resolved.resultGrant.token}` }
    const receipt = await json(null, path, report, 'POST', 201, headers)
    const retry = await json(null, path, report, 'POST', 200, headers)
    check(receipt.result.id === retry.result.id && receipt.result.contentHash === hash, 'Temporary receipt lost fixed identity/idempotency')
  }
  await request(reader, `/api/v1/drafts/${draft.id}/saved-versions/${saved.id}`, undefined, 'GET', 404)
  const published = await publish(author, moderator, draft, 1), publicPath = `/api/v1/community/publications/${published.publication.id}`
  const stage = await parsePublicStage(await json(null, `${publicPath}/versions/1`), LOCAL_PLAYTEST_RUNTIME)
  check(stage.version.snapshot.contentHash === hash, 'Publication did not preserve the submitted hash')
  const grant = await parsePublicPlayGrant(await json(null, `${publicPath}/versions/1/play-grants`, { versionId: stage.version.id, contentHash: hash }, 'POST', 201), stage, LOCAL_PLAYTEST_RUNTIME)
  const edited = structuredClone(document)
  if (edited.schemaVersion === 1) edited.terrain[0] = 'solid'
  else { edited.title += ' edited'; if (edited.themeId) edited.themeId = sceneIds.find(id => id !== edited.themeId && LEVEL_THEMES[id].assetPackId === edited.assetPackId) ?? edited.themeId }
  const changed = await json(author, `/api/v1/drafts/${draft.id}`, { expectedRevision: 1, document: edited }, 'PUT')
  check(changed.contentHash !== hash && changed.revision === 2, 'Later draft edit did not advance the saved identity')
  const fixedSaved = await json(author, `/api/v1/drafts/${draft.id}/saved-versions/${saved.id}`)
  same(fixedSaved, saved, 'Draft edit changed a named version')
  const sessionState = await json(author, `/api/v1/playtest-sessions/${created.session.id}`)
  check(sessionState.currentDraftRevision === 2 && sessionState.results.length === 2 && sessionState.session.snapshot.contentHash === hash, 'Owner phone history lost fixed receipts')
  const reentered = await resolve({ pin: created.access.pin })
  same(reentered.snapshot.document, document, 'PIN re-entry opened a newer draft instead of the fixed snapshot')
  same(await json(null, `${publicPath}/versions/1`), stage, 'Draft edit changed the published fixed version')
  const report = { publicationId: stage.id, versionId: stage.version.id, versionNumber: 1, completion: completion(stage.version.snapshot, 1600) }
  const receiptPath = `/api/v1/community/play-grants/${grant.resultGrant.id}/results`, authorization = { authorization: `Bearer ${grant.resultGrant.token}` }
  const receipt = await json(null, receiptPath, report, 'POST', 201, authorization), retry = await json(null, receiptPath, report, 'POST', 200, authorization)
  check(receipt.result.id === retry.result.id && receipt.result.completion.contentHash === hash, 'Public receipt lost fixed identity/idempotency')
  const { grantId, ...publicResult } = receipt.result
  check(grantId === grant.resultGrant.id, 'Public receipt grant changed'); parsePublicPlayResult(publicResult)
  const own = await json(author, `/api/v1/author/publications/${stage.id}/play-results?version=1`)
  check(own.items.length === 1 && own.items[0].versionId === stage.version.id, 'Author could not read its fixed public receipt')
  await request(reader, `/api/v1/author/publications/${stage.id}/play-results`, undefined, 'GET', 404)
  await revoke(author, created.session)
  const row = { scene: scenario.id, schemaVersion: document.schemaVersion, assetPackId: document.assetPackId ?? 'paper-theatre-v1', snapshotHash: hash, namedVersion: true, qrAndPin: true, temporaryReceipts: 2, fixedPublication: true, publicReceipt: true, receiptRetriesIdempotent: true, laterDraftEditPreservedSnapshots: true, ownerIsolation: true }
  ;(document.schemaVersion === 1 || document.assetPackId === 'paper-theatre-v1' ? evidence.paperCompatibility : evidence.scenes).push(row)
  console.info(`${scenario.id}: passed`)
  return { draft: changed, saved, session: created.session, stage, original: document }
}
async function verifyLists(author, moderator, rows) {
  phase = 'mixed-list-filters'
  const supported = rows.slice(0, 8), paper = rows.slice(8), mixed = supported[0]
  let current = mixed.draft
  const saved = [mixed.saved], sessions = [mixed.session], versions = [mixed.stage.version]
  for (const document of [fixture(), createEmptyLevelV1(), { ...mixed.original, title: 'Returned supported working draft' }]) {
    current = await json(author, `/api/v1/drafts/${current.id}`, { expectedRevision: current.revision, document }, 'PUT')
    saved.push(await capture(author, current, current.revision))
    const created = await createSession(author, current, current.revision); sessions.push(created.session); await revoke(author, created.session)
    versions.push((await publish(author, moderator, current, current.revision)).submission)
  }
  const savedPath = `/api/v1/drafts/${current.id}/saved-versions`
  const first = await json(author, `${savedPath}?limit=1&${excluded}`)
  const next = await json(author, `${savedPath}?limit=1&${excluded}&cursor=${first.nextCursor}`)
  check(first.versions.length === 1 && first.versions[0].id === saved[3].id && next.versions.length === 1 && next.versions[0].id === saved[0].id && next.nextCursor === null, 'Saved Version filter was applied after pagination or used current draft theme')
  check((await json(author, savedPath)).versions.length === 4, 'Default Saved Version history no longer returns Paper')
  const historyPath = `/api/v1/community/publications/${mixed.stage.id}/versions`
  same((await json(null, `${historyPath}?${excluded}`)).items.map(row => row.id), [versions[3].id, versions[0].id], 'Public history did not classify each fixed version')
  check((await json(null, historyPath)).items.length === 4, 'Default public history no longer returns Paper')
  const sessionPath = `/api/v1/drafts/${current.id}/playtest-sessions`
  same((await json(author, `${sessionPath}?${excluded}`)).sessions.map(row => row.id), [sessions[3].id, sessions[0].id], 'Session history did not classify each fixed snapshot')
  check((await json(author, sessionPath)).sessions.length === 4, 'Default session history no longer returns Paper')
  for (let i = 1; i <= 2; i++) {
    const fixed = await json(author, `${savedPath}/${saved[i].id}`)
    check(fixed.contentHash === saved[i].contentHash && await canonicalHash(fixed.document) === saved[i].contentHash, 'Direct Paper Saved Version no longer preserves its hash')
    const published = await parsePublicStage(await json(null, `${historyPath}/${i + 1}`), LOCAL_PLAYTEST_RUNTIME)
    check(published.version.snapshot.contentHash === saved[i].contentHash, 'Direct Paper publication no longer preserves its hash')
  }
  let cursor, collected = [], pages = 0
  do {
    const page = await json(author, `/api/v1/drafts?limit=3&${excluded}${cursor ? `&cursor=${cursor}` : ''}`)
    check(page.drafts.length === Math.min(3, 8 - collected.length), 'Draft filtering left a short page before supported rows')
    collected.push(...page.drafts.map(row => row.id)); cursor = page.nextCursor; pages++
    check(pages <= 3, 'Draft cursor did not make bounded progress')
  } while (cursor)
  same([...collected].sort(), supported.map(row => row.draft.id).sort(), 'Draft filter hid a supported scene or leaked Paper')
  check((await json(author, '/api/v1/drafts?limit=50')).drafts.length === 10, 'Default draft list no longer returns Paper')
  const authorQuery = `author=${mixed.stage.author.id}`
  check((await json(null, `/api/v1/community/publications?${authorQuery}`)).items.length === 10, 'Default author browse no longer returns Paper')
  check((await json(null, `/api/v1/community/publications?${authorQuery}&${excluded}`)).items.length === 8, 'Web author browse did not exclude the actual approved Paper versions')
  check((await json(author, `/api/v1/author/publications?${excluded}`)).items.length === 8, 'Web own-publication list did not filter the latest fixed submission')
  for (const row of paper) {
    check((await json(author, `/api/v1/drafts/${row.draft.id}/saved-versions?${excluded}`)).versions.length === 0, 'Paper named version leaked into Web history')
    check((await json(null, `/api/v1/community/publications/${row.stage.id}/versions?${excluded}`)).items.length === 0, 'Paper approved version leaked into Web history')
    check((await json(author, `/api/v1/drafts/${row.draft.id}/playtest-sessions?${excluded}`)).sessions.length === 0, 'Paper session leaked into Web history')
  }
  evidence.listFilters = { defaultDrafts: 10, webDrafts: 8, webDraftPageSizes: [3, 3, 2], mixedSavedVersionPageSizes: [1, 1], mixedDefaultVersions: 4, mixedWebVersions: 2, fixedSnapshotClassificationAfterThemeSwitch: true, directPaperHashesPreserved: true, publicAndOwnLists: true }
  console.info('mixed-list-filters: passed')
}
try {
  await app.listen({ host: '127.0.0.1', port: config.port })
  await request(null, '/api/v1/ready')
  const author = await register('retirement-http-author'), moderator = await register('retirement-http-moderator'), reader = await register('retirement-http-reader')
  admins.add(moderator.id); evidence.accounts = 3
  await request(author, '/api/v1/author-profile', { expectedRevision: 0, displayName: 'HTTP retirement fixture author', bio: 'Disposable local protocol verification.' }, 'PUT')
  const rows = []
  for (const scenario of cases) rows.push(await verifyCase(author, moderator, reader, scenario))
  await verifyLists(author, moderator, rows)
  evidence.status = 'passed'
} catch (error) {
  evidence.status = 'failed'
  evidence.failure = { phase, request: lastRequest, reason: error instanceof Error && error.name === 'AcceptanceFailure' ? error.message : `Unexpected ${error instanceof Error ? error.name : 'verification failure'}; inspect this phase without logging credentials` }
} finally {
  try {
    await services.database.user.deleteMany({ where: { email: { in: emails, endsWith: suffix } } })
    evidence.cleanup = await services.database.user.count({ where: { email: { in: emails, endsWith: suffix } } }) === 0
  } catch { evidence.cleanup = false; evidence.status = 'failed' }
  try { await app.close() } catch { evidence.status = 'failed'; evidence.cleanup = false }
  await rm(directory, { recursive: true, force: true })
  evidence.finishedAt = new Date().toISOString()
  await writeFile(new URL(`./${resultFile}`, import.meta.url), JSON.stringify(evidence, null, 2) + '\n')
  console.info(JSON.stringify({ status: evidence.status, supportedScenes: evidence.scenes.length, paperVersions: evidence.paperCompatibility.length, requests: evidence.requestCount, cleanup: evidence.cleanup, ...(evidence.failure ? { failure: evidence.failure } : {}) }))
}
if (evidence.status !== 'passed') process.exitCode = 1
