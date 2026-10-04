import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalHash, canonicalJson, createEmptyLevelV1, LEVEL_THEMES, parseResolvedPlaytest, parsePublicStage, parsePublicPlayGrant, parsePublicPlayResult, PUBLIC_PLAY_LIMITS, type LevelDocumentV2 } from '@journalocracy/contracts'
import type { PublicPlayGrant, PublicPlayReport } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { credentialHash, newPlaytestToken } from '../../src/playtests/credentials.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../../src/playtests/runtime.js'

const run = randomUUID(), password = 'Fictional-public-play-account-734!'
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
let address = 1, now = Math.floor(Date.now() / 3600000) * 3600000
interface Client { id: string; email: string; ip: string; cookie?: string }
const clients: Client[] = [], admins = new Set<string>()
let services: ReturnType<typeof createServices>, app: ReturnType<typeof buildApp>, directory: string
let alice: Client, bob: Client, moderator: Client, document: Record<string, unknown>
const guest = (): Client => ({ id: '', email: '', ip: `${ipPrefix}.${address++}` })
function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown, extra: Record<string, string> = {}) {
  return app.inject({ method, url, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), remoteAddress: client.ip, headers: { host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json', ...(client.cookie ? { cookie: client.cookie } : {}), ...extra } })
}
async function register(name: string) {
  const client = { ...guest(), email: `${name}-${run}@swaybound.test` }
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password })
  expect(signup.statusCode).toBe(200); client.id = signup.json().user.id; clients.push(client)
  await services.mail.flush()
  const url = new URL((await services.mail.list()).find(mail => mail.to === client.email)!.url)
  expect([200, 302]).toContain((await request(client, 'GET', url.pathname + url.search)).statusCode)
  const login = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password })
  expect(login.statusCode).toBe(200)
  const cookies = login.headers['set-cookie']; client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(cookie => cookie.split(';')[0]).join('; ')
  return client
}
const submission = (expectedRevision = 1) => ({ requestId: randomUUID(), expectedRevision, description: 'A fixed local protocol fixture, not a gameplay completion claim.', difficulty: 'gentle' })
async function pending(owner = alice, value = document) {
  const map = (await services.drafts.create(owner.id, randomUUID(), value)).draft
  return { map, ...await services.publishing.submit(owner.id, map.id, submission()) }
}
async function published(owner = alice, value = document) {
  const valuePending = await pending(owner, value)
  await services.publishing.decide(moderator.id, valuePending.submission.id, { decision: 'approved', reason: '' })
  const stage = await services.publishing.publicVersion(valuePending.publication.id, 1)
  return { ...valuePending, stage }
}
const start = async (stage: Awaited<ReturnType<typeof services.publishing.publicVersion>>) => parsePublicPlayGrant(await services.publicPlays.start(stage.id, stage.version.number, { versionId: stage.version.id, contentHash: stage.version.snapshot.contentHash }), stage, LOCAL_PLAYTEST_RUNTIME, now)
const reportFor = (grant: PublicPlayGrant): PublicPlayReport => ({ publicationId: grant.id, versionId: grant.version.id, versionNumber: grant.version.number, completion: { clientResultId: randomUUID(), snapshotId: grant.version.snapshot.id, contentHash: grant.version.snapshot.contentHash, rulesVersion: grant.version.snapshot.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: grant.version.sources.length ? [{ source: grant.version.sources[0], origins: ['equivalent', 'synthetic', 'native', 'replay'] }] : [] } } })
const send = (grant: PublicPlayGrant, report = reportFor(grant)) => services.publicPlays.report(grant.resultGrant.id, grant.resultGrant.token, report)
const startPath = (id: string, number = 1) => `/api/v1/community/publications/${id}/versions/${number}/play-grants`
const resultPath = (grant: PublicPlayGrant) => `/api/v1/community/play-grants/${grant.resultGrant.id}/results`
const transportScenes = [{ assetPackId: 'paper-theatre-v1' as const }, ...Object.entries(LEVEL_THEMES).map(([themeId, theme]) => ({ assetPackId: theme.assetPackId, themeId: themeId as LevelDocumentV2['themeId'] }))]

beforeAll(async () => {
  const config = readConfig(); if (new URL(config.databaseUrl).pathname !== '/swaybound_test') throw new Error('Use the dedicated test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-public-play-integration-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory }, { clock: () => new Date(now) })
  app = buildApp({}, services); await app.ready()
  document = JSON.parse(await readFile('../../docs/evidence/2026-09-08-editor/authored-map.v2.json', 'utf8'))
  alice = await register('public-play-alice'); bob = await register('public-play-bob'); moderator = await register('public-play-reviewer')
  admins.add(moderator.id)
  for (const client of [alice, bob]) await services.publishing.saveProfile(client.id, { expectedRevision: 0, displayName: 'Fictional public author', bio: 'Disposable local API test.' })
})
beforeEach(() => { now += 86400000 })
afterEach(async () => { if (services) await services.database.draft.deleteMany({ where: { ownerId: { in: clients.map(client => client.id) } } }) })
afterAll(async () => {
  try { if (services) await services.database.user.deleteMany({ where: { id: { in: clients.map(client => client.id) }, email: { endsWith: `-${run}@swaybound.test` } } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('public version play grants and correlated results on PostgreSQL', () => {
  it.each(transportScenes)('freezes ferry V1/V2 in $assetPackId $themeId through saved versions, PIN/QR and approved public grants', async scene => {
    const fixture = JSON.parse(await readFile(new URL('../../../../packages/contracts/fixtures/v2/universal-transports.json', import.meta.url), 'utf8')) as { document: LevelDocumentV2 }
    const level = { ...fixture.document, ...scene }, canonical = canonicalJson(level), hash = await canonicalHash(level), mobile = guest()
    expect(level.entities.filter(entity => entity.kind === 'ferryPlatform').map(entity => entity.definitionVersion)).toEqual([1, 2])
    const created = await request(alice, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: level })
    expect(created.statusCode).toBe(201); const map = created.json()
    expect(map.contentHash).toBe(hash)
    const captured = await request(alice, 'POST', `/api/v1/drafts/${map.id}/saved-versions`, { requestId: randomUUID(), expectedRevision: 1, name: 'Fixed transport route', notes: 'Disposable protocol fixture' })
    expect(captured.statusCode).toBe(201); const saved = captured.json()
    const session = await request(alice, 'POST', '/api/v1/playtest-sessions', { draftId: map.id, expectedRevision: 1, requestId: randomUUID() })
    expect(session.statusCode).toBe(201); const shared = session.json()
    const candidate = await request(alice, 'POST', `/api/v1/drafts/${map.id}/submissions`, submission())
    expect(candidate.statusCode).toBe(201); const pending = candidate.json()
    const changed = { ...level, title: 'Later ferry authoring revision' }
    expect((await request(alice, 'PUT', `/api/v1/drafts/${map.id}`, { expectedRevision: 1, document: changed })).statusCode).toBe(200)
    const fixed = await request(alice, 'GET', `/api/v1/drafts/${map.id}/saved-versions/${saved.id}`)
    expect(fixed.statusCode).toBe(200)
    expect(fixed.json()).toMatchObject({ contentHash: hash, sourceRevision: 1, document: level })
    expect(canonicalJson(fixed.json().document)).toBe(canonical)
    expect((await request(bob, 'GET', `/api/v1/drafts/${map.id}/saved-versions/${saved.id}`)).statusCode).toBe(404)
    const pin = await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { pin: shared.access.pin })
    const token = await request(mobile, 'POST', '/api/v1/playtest-sessions/resolve', { token: shared.access.token })
    expect(pin.statusCode).toBe(200); expect(token.statusCode).toBe(200)
    const resolved = await parseResolvedPlaytest(pin.json(), LOCAL_PLAYTEST_RUNTIME, now)
    const viaQr = await parseResolvedPlaytest(token.json(), LOCAL_PLAYTEST_RUNTIME, now)
    expect(resolved.snapshot).toMatchObject({ draftRevision: 1, contentHash: hash, document: level })
    expect(viaQr.snapshot).toEqual(resolved.snapshot)
    expect(viaQr.resultGrant.token).not.toBe(resolved.resultGrant.token)
    const ownerState = await request(alice, 'GET', `/api/v1/playtest-sessions/${shared.session.id}`)
    expect(ownerState.statusCode).toBe(200)
    expect(ownerState.body).not.toContain(shared.access.pin); expect(ownerState.body).not.toContain(shared.access.token)
    const inspected = await request(moderator, 'GET', `/api/v1/submissions/${pending.submission.id}`)
    expect(inspected.statusCode).toBe(200)
    expect(canonicalJson(inspected.json().document)).toBe(canonical)
    expect(inspected.json().submission.snapshot).toMatchObject({ draftRevision: 1, contentHash: hash })
    expect((await request(alice, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, { decision: 'approved', reason: '' })).statusCode).toBe(403)
    expect((await request(moderator, 'POST', `/api/v1/moderation/submissions/${pending.submission.id}/decision`, { decision: 'approved', reason: '' })).statusCode).toBe(200)
    const publicVersion = await request(mobile, 'GET', `/api/v1/community/publications/${pending.publication.id}/versions/1`)
    expect(publicVersion.statusCode).toBe(200)
    const stage = await parsePublicStage(publicVersion.json(), LOCAL_PLAYTEST_RUNTIME)
    expect(stage.document).toEqual(level); expect(stage.version.snapshot.contentHash).toBe(hash)
    expect(stage.version.sources).toEqual(['tiltX', 'tiltY'])
    const entered = await request(mobile, 'POST', startPath(stage.id), { versionId: stage.version.id, contentHash: hash })
    expect(entered.statusCode).toBe(201)
    const grant = await parsePublicPlayGrant(entered.json(), stage, LOCAL_PLAYTEST_RUNTIME, now)
    expect(canonicalJson(grant.document)).toBe(canonical)
    // These synthetic receipts verify transport and identity, not phone gameplay.
    const completion = { clientResultId: randomUUID(), snapshotId: resolved.snapshot.id, contentHash: hash, rulesVersion: resolved.snapshot.rulesVersion, outcome: 'passed', attempts: 1, durationMs: 1000, inputUsage: { movement: ['replay'], world: [{ source: 'tiltX', origins: ['synthetic'] }, { source: 'tiltY', origins: ['synthetic'] }] } }
    expect((await request(mobile, 'POST', `/api/v1/playtest-sessions/${resolved.sessionId}/results`, completion, { authorization: `Bearer ${resolved.resultGrant.token}` })).statusCode).toBe(201)
    const report = { ...reportFor(grant), completion: { ...completion, clientResultId: randomUUID(), snapshotId: grant.version.snapshot.id } }
    const receipt = await request(mobile, 'POST', resultPath(grant), report, { authorization: `Bearer ${grant.resultGrant.token}` })
    expect(receipt.statusCode).toBe(201)
    expect(receipt.json().result).toMatchObject({ versionId: stage.version.id, versionNumber: 1, completion: { snapshotId: grant.version.snapshot.id, contentHash: hash }, clientClaimed: true })
    const results = await request(alice, 'GET', `/api/v1/author/publications/${stage.id}/play-results?version=1`)
    expect(results.statusCode).toBe(200)
    expect(results.body).not.toContain(grant.resultGrant.token)
    expect((await services.drafts.get(alice.id, map.id)).revision).toBe(2)
    expect((await services.playtests.resolve({ pin: shared.access.pin })).snapshot.document).toEqual(level)
  })

  it('rejects malformed ferry updates without changing the saved revision or fixed snapshot', async () => {
    const fixture = JSON.parse(await readFile(new URL('../../../../packages/contracts/fixtures/v2/universal-transports.json', import.meta.url), 'utf8')) as { document: LevelDocumentV2 }
    const level = { ...fixture.document, assetPackId: 'alpine-gouache-v1' as const, themeId: 'alpine-snow' as const }
    const map = (await services.drafts.create(alice.id, randomUUID(), level)).draft
    const shared = await services.playtests.create(alice.id, map.id, 1, randomUUID())
    for (const version of [1, 2]) for (const futureVersion of [false, true]) {
      const source = structuredClone(level), index = source.entities.findIndex(entity => entity.id === `ferry-v${version}`)
      const invalid = { ...source, entities: source.entities.map((entity, i) => i !== index ? entity : futureVersion
        ? { ...entity, definitionVersion: 3 }
        : { ...entity, track: [entity.track[0]!, entity.track[1]!, { x: entity.track[1]!.x - 1, y: entity.y }] }) }
      const rejected = await request(alice, 'PUT', `/api/v1/drafts/${map.id}`, { expectedRevision: 1, document: invalid })
      expect(rejected.statusCode).toBe(422); expect(rejected.json().code).toBe('INVALID_LEVEL')
      expect(rejected.json().details).toEqual(expect.arrayContaining([expect.objectContaining({ code: futureVersion ? 'DEFINITION_VERSION' : 'TRACK_DIRECTION' })]))
      expect(await services.drafts.get(alice.id, map.id)).toMatchObject({ revision: 1, contentHash: map.contentHash, document: level })
      expect((await services.playtests.resolve({ token: shared.access!.token })).snapshot).toMatchObject({ draftRevision: 1, contentHash: map.contentHash, document: level })
    }
  })

  it.each([
    ['glowworm-gouache-v1','glowworm-cave'],
    ['alpine-gouache-v1','alpine-storm'],
    ['round-door-gouache-v1','round-door-volcanic'],
  ] as const)('keeps %s identity through saved versions, QR/PIN, independent review and fixed public play', async (assetPackId,themeId) => {
    const fixtures = JSON.parse(await readFile(new URL('../../../../packages/contracts/fixtures/v2/theme-shared-mechanisms.json', import.meta.url), 'utf8')) as { document: LevelDocumentV2 }[]
    const level = fixtures.find(entry => entry.document.assetPackId === assetPackId && entry.document.themeId === themeId)!.document
    expect(level.entities.filter(entity => ['gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock'].includes(entity.kind))).toHaveLength(6)
    const created=await request(alice,'POST','/api/v1/drafts',{requestId:randomUUID(),document:level})
    expect(created.statusCode).toBe(201); const map=created.json()
    const saved=await request(alice,'POST',`/api/v1/drafts/${map.id}/saved-versions`,{requestId:randomUUID(),expectedRevision:1,name:'Original theme',notes:'Protocol fixture'})
    expect(saved.statusCode).toBe(201)
    const session=await request(alice,'POST','/api/v1/playtest-sessions',{draftId:map.id,expectedRevision:1,requestId:randomUUID()})
    expect(session.statusCode).toBe(201); const shared=session.json(), mobile=guest()
    const pin=await request(mobile,'POST','/api/v1/playtest-sessions/resolve',{pin:shared.access.pin})
    expect(pin.statusCode).toBe(200)
    const resolved=await parseResolvedPlaytest(pin.json(),LOCAL_PLAYTEST_RUNTIME,now)
    const token=await request(mobile,'POST','/api/v1/playtest-sessions/resolve',{token:shared.access.token})
    expect(token.statusCode).toBe(200); expect(token.json().snapshot.document).toEqual(resolved.snapshot.document)
    // A declared synthetic protocol report does not stand in for phone play.
    const completion={clientResultId:randomUUID(),snapshotId:resolved.snapshot.id,contentHash:resolved.snapshot.contentHash,rulesVersion:resolved.snapshot.rulesVersion,outcome:'passed',attempts:1,durationMs:1000,inputUsage:{movement:['replay'],world:[]}}
    expect((await request(mobile,'POST',`/api/v1/playtest-sessions/${resolved.sessionId}/results`,completion,{authorization:`Bearer ${resolved.resultGrant.token}`})).statusCode).toBe(201)
    const candidate=await request(alice,'POST',`/api/v1/drafts/${map.id}/submissions`,submission())
    expect(candidate.statusCode).toBe(201); const pending=candidate.json()
    expect((await request(alice,'POST',`/api/v1/moderation/submissions/${pending.submission.id}/decision`,{decision:'approved',reason:''})).statusCode).toBe(403)
    expect((await request(moderator,'POST',`/api/v1/moderation/submissions/${pending.submission.id}/decision`,{decision:'approved',reason:''})).statusCode).toBe(200)
    const stage=await services.publishing.publicVersion(pending.publication.id,1)
    const entered=await request(mobile,'POST',startPath(stage.id),{versionId:stage.version.id,contentHash:stage.version.snapshot.contentHash})
    expect(entered.statusCode).toBe(201); const grant=await parsePublicPlayGrant(entered.json(),stage,LOCAL_PLAYTEST_RUNTIME,now)
    expect(grant.document).toEqual(level); expect(await canonicalHash(grant.document)).toBe(map.contentHash)
    // Change both presentation and draft content. Neither earlier capability
    // nor the approved version may follow this mutable revision.
    const changed={...level,title:'Later authoring revision',...(assetPackId==='alpine-gouache-v1'?{themeId:'alpine-rain' as const}:assetPackId==='glowworm-gouache-v1'?{themeId:'glowworm-outdoor' as const}:{themeId:'round-door-pastoral' as const})}
    expect((await request(alice,'PUT',`/api/v1/drafts/${map.id}`,{expectedRevision:1,document:changed})).statusCode).toBe(200)
    expect((await services.playtests.resolve({pin:shared.access.pin})).snapshot.document).toEqual(level)
    expect((await services.publishing.publicVersion(stage.id,1)).version.snapshot.contentHash).toBe(map.contentHash)
    const publicReport={...reportFor(grant),completion:{...completion,snapshotId:grant.version.snapshot.id,contentHash:grant.version.snapshot.contentHash}}
    const receipt=await request(mobile,'POST',resultPath(grant),publicReport,{authorization:`Bearer ${grant.resultGrant.token}`})
    expect(receipt.statusCode).toBe(201); expect(receipt.json().result).toMatchObject({versionId:stage.version.id,versionNumber:1,clientClaimed:true})
  })
  it('starts only approved fixed versions, retaining V1 and old V2 identities after later approval', async () => {
    const value = await pending()
    const body = { versionId: value.submission.id, contentHash: value.map.contentHash }
    await expect(services.publicPlays.start(value.publication.id, 1, body)).rejects.toMatchObject({ code: 'PUBLIC_PLAY_UNAVAILABLE' })
    await services.publishing.decide(moderator.id, value.submission.id, { decision: 'rejected', reason: 'Synthetic rejection fixture.' })
    await expect(services.publicPlays.start(value.publication.id, 1, body)).rejects.toMatchObject({ status: 404 })
    const withdrawn = await services.publishing.submit(alice.id, value.map.id, submission())
    await services.publishing.withdraw(alice.id, withdrawn.submission.id)
    await expect(services.publicPlays.start(value.publication.id, 2, { ...body, versionId: withdrawn.submission.id })).rejects.toMatchObject({ status: 404 })

    for (const valueDocument of [document, createEmptyLevelV1() as unknown as Record<string, unknown>]) {
      const fixed = await published(alice, valueDocument), grant = await start(fixed.stage)
      expect(await parsePublicPlayGrant(grant, fixed.stage, LOCAL_PLAYTEST_RUNTIME, now)).toEqual(grant)
      expect(await canonicalHash(grant.document)).toBe(fixed.map.contentHash)
      const stored = await services.database.publicationPlayGrant.findUniqueOrThrow({ where: { id: grant.resultGrant.id } })
      expect(stored.tokenHash).toBe(credentialHash(grant.resultGrant.token)); expect(stored).not.toHaveProperty('token')
      expect(stored.expiresAt.getTime() - stored.createdAt.getTime()).toBe(PUBLIC_PLAY_LIMITS.lifetimeMs)
      if (valueDocument.schemaVersion === 2) {
        await services.drafts.save(alice.id, fixed.map.id, 1, { ...document, title: 'A different saved public version' })
        const next = await services.publishing.submit(alice.id, fixed.map.id, submission(2))
        await services.publishing.decide(moderator.id, next.submission.id, { decision: 'approved', reason: '' })
        expect((await services.publishing.publicVersion(fixed.stage.id)).version.number).toBe(2)
        const old = await start(fixed.stage)
        expect(old.version).toEqual(grant.version); expect(old.document).toEqual(grant.document)
      }
      expect((await send(grant)).result).toMatchObject({ versionId: grant.version.id, versionNumber: 1, clientClaimed: true })
      for (const forbidden of ['email', 'userId', 'draftId', 'draftRevision', 'reviewerId', alice.id, moderator.id]) expect(JSON.stringify(grant)).not.toContain(forbidden)
    }
  })

  it('denies new starts while hidden or blocked but accepts issued offline reports only until expiry', async () => {
    const fixed = await published(), grant = await start(fixed.stage), report = reportFor(grant)
    let state = (await services.publishing.visibility(alice.id, fixed.stage.id, { expectedRevision: 2, hidden: true })).publication
    await expect(start(fixed.stage)).rejects.toMatchObject({ status: 404 })
    state = (await services.publishing.visibility(moderator.id, state.id, { expectedRevision: state.revision, blocked: true, reason: 'Local moderation fixture.' }, true)).publication
    expect((await send(grant, report)).created).toBe(true)
    state = (await services.publishing.visibility(moderator.id, state.id, { expectedRevision: state.revision, blocked: false, reason: 'Local review completed.' }, true)).publication
    await expect(start(fixed.stage)).rejects.toMatchObject({ status: 404 })
    state = (await services.publishing.visibility(alice.id, state.id, { expectedRevision: state.revision, hidden: false })).publication
    expect((await start(fixed.stage)).version.id).toBe(grant.version.id)
    await services.publishing.visibility(moderator.id, state.id, { expectedRevision: state.revision, blocked: true, reason: 'Independent moderator block.' }, true)
    await expect(start(fixed.stage)).rejects.toMatchObject({ status: 404 })
    now = Date.parse(grant.resultGrant.expiresAt) - 1
    expect((await send(grant, report)).created).toBe(false)
    now++
    await expect(send(grant, report)).rejects.toMatchObject({ status: 410, code: 'PUBLIC_PLAY_EXPIRED' })
    expect(await services.database.publicationPlayResult.count({ where: { grantId: grant.resultGrant.id } })).toBe(1)
  })

  it('binds credentials to the chosen version, snapshot hash and declared normalized sources', async () => {
    const fixed = await published(), grant = await start(fixed.stage), other = await start((await published()).stage), report = reportFor(grant), reader = guest()
    await expect(services.publicPlays.start(fixed.stage.id, 1, { versionId: other.version.id, contentHash: fixed.map.contentHash })).rejects.toMatchObject({ code: 'PUBLIC_VERSION_MISMATCH' })
    await expect(services.publicPlays.start(fixed.stage.id, 1, { versionId: grant.version.id, contentHash: '0'.repeat(64) })).rejects.toMatchObject({ code: 'PUBLIC_VERSION_MISMATCH' })
    expect((await request(reader, 'POST', resultPath(grant), report)).statusCode).toBe(401)
    expect((await request(reader, 'POST', resultPath(grant), report, { authorization: 'Bearer invalid' })).statusCode).toBe(400)
    expect((await request(reader, 'POST', resultPath(grant), report, { authorization: `Bearer ${other.resultGrant.token}` })).statusCode).toBe(404)
    await expect(services.publicPlays.report(randomUUID(), grant.resultGrant.token, report)).rejects.toMatchObject({ status: 404 })
    for (const patch of [{ publicationId: other.id }, { versionId: other.version.id }, { versionNumber: 2 }]) await expect(send(grant, { ...report, ...patch })).rejects.toMatchObject({ code: 'PUBLIC_VERSION_MISMATCH' })
    for (const patch of [{ snapshotId: other.version.snapshot.id }, { contentHash: '0'.repeat(64) }, { rulesVersion: 'legacy-1' }]) await expect(send(grant, { ...report, completion: { ...report.completion, ...patch } })).rejects.toMatchObject({ code: 'RESULT_SNAPSHOT_MISMATCH' })
    await expect(send(grant, { ...report, completion: { ...report.completion, inputUsage: { movement: ['touch'], world: [{ source: 'cameraHue', origins: ['native'] }] } } })).rejects.toMatchObject({ code: 'RESULT_INPUT_MISMATCH' })
    const response = await request(reader, 'POST', resultPath(grant), report, { authorization: `Bearer ${grant.resultGrant.token}` })
    expect(response.statusCode).toBe(201)
    const { grantId, ...result } = response.json().result
    expect(grantId).toBe(grant.resultGrant.id); expect(parsePublicPlayResult(result)).toEqual(result)
    expect(result.completion.inputUsage).toEqual(report.completion.inputUsage)
    expect(response.headers['cache-control']).toBe('no-store')
  })

  it('serializes exact duplicate reports and rejects changing the data behind a result identifier', async () => {
    const grant = await start((await published()).stage), report = reportFor(grant)
    const replies = await Promise.all([send(grant, report), send(grant, JSON.parse(JSON.stringify(report)))])
    expect(replies.map(reply => reply.created).sort()).toEqual([false, true])
    expect(replies[0].result).toEqual(replies[1].result)
    const reordered = { ...report, completion: { ...report.completion, inputUsage: { ...report.completion.inputUsage, world: report.completion.inputUsage.world.map(input => ({ ...input, origins: [...input.origins].reverse() })) } } }
    await expect(send(grant, reordered)).rejects.toMatchObject({ code: 'RESULT_KEY_CONFLICT' })
    await expect(send(grant, { ...report, completion: { ...report.completion, attempts: 9 } })).rejects.toMatchObject({ code: 'RESULT_KEY_CONFLICT' })
    expect(await services.database.publicationPlayResult.count({ where: { grantId: grant.resultGrant.id } })).toBe(1)
    const second = await start((await services.publishing.publicVersion(grant.id)))
    expect((await send(second, report)).created).toBe(true)
  })

  it('isolates owner results and paginates deterministically within publication and version filters', async () => {
    const fixed = await published(), grant = await start(fixed.stage)
    for (let result = 0; result < 22; result++) await send(grant)
    await services.drafts.save(alice.id, fixed.map.id, 1, { ...document, title: 'Second result version' })
    const next = await services.publishing.submit(alice.id, fixed.map.id, submission(2))
    await services.publishing.decide(moderator.id, next.submission.id, { decision: 'approved', reason: '' })
    const later = await start(await services.publishing.publicVersion(fixed.stage.id)); const newer = await send(later)
    const foreign = await send(await start((await published(bob)).stage))
    const path = `/api/v1/author/publications/${fixed.stage.id}/play-results`
    expect((await request(guest(), 'GET', path)).statusCode).toBe(401)
    for (const client of [bob, moderator]) expect((await request(client, 'GET', path)).statusCode).toBe(404)
    expect((await request(alice, 'GET', path, undefined, { 'x-swaybound-account': bob.id })).statusCode).toBe(409)
    const page = (await request(alice, 'GET', `${path}?version=1`)).json()
    expect(page.items).toHaveLength(20); expect(page.nextCursor).toBe(page.items[19].id)
    const rest = (await request(alice, 'GET', `${path}?version=1&cursor=${page.nextCursor}`)).json()
    expect(rest.items).toHaveLength(2); expect(rest.nextCursor).toBeNull()
    expect(new Set([...page.items, ...rest.items].map(item => item.id)).size).toBe(22)
    expect([...page.items, ...rest.items].every(item => item.versionNumber === 1)).toBe(true)
    expect((await request(alice, 'GET', `${path}?version=2`)).json().items.map((item: { id: string }) => item.id)).toEqual([newer.result.id])
    for (const cursor of [foreign.result.id, newer.result.id, randomUUID()]) expect((await request(alice, 'GET', `${path}?version=1&cursor=${cursor}`)).json().code).toBe('INVALID_CURSOR')
    for (const query of ['version=201', 'version=1&version=2', 'limit=999', 'cursor=nope']) expect((await request(alice, 'GET', `${path}?${query}`)).statusCode).toBe(400)
    for (const item of page.items) expect(parsePublicPlayResult(item)).toEqual(item)
    for (const secret of [grant.resultGrant.token, 'tokenHash', 'grantId', 'reportHash', alice.email, bob.email]) expect(JSON.stringify(page)).not.toContain(secret)
  })

  it('enforces active-grant and result capacity under concurrent final-slot attempts', async () => {
    const fixed = await published()
    // Seed valid immutable rows to exercise the boundary without 511 redundant map downloads.
    await services.database.publicationPlayGrant.createMany({ data: Array.from({ length: PUBLIC_PLAY_LIMITS.activeGrantsPerVersion - 1 }, () => ({ publicationId: fixed.stage.id, versionId: fixed.stage.version.id, tokenHash: credentialHash(newPlaytestToken()), createdAt: new Date(now), expiresAt: new Date(now + PUBLIC_PLAY_LIMITS.lifetimeMs) })) })
    const attempts = await Promise.allSettled([start(fixed.stage), start(fixed.stage)])
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    const failed = attempts.find(result => result.status === 'rejected')!
    if (failed.status === 'rejected') expect(failed.reason).toMatchObject({ code: 'PUBLIC_PLAY_CAPACITY' })
    const accepted = attempts.find(result => result.status === 'fulfilled')!
    if (accepted.status !== 'fulfilled') throw new Error('Missing final-slot grant')
    const grant = accepted.value
    for (let result = 0; result < PUBLIC_PLAY_LIMITS.resultsPerGrant - 1; result++) await send(grant)
    const reports = await Promise.allSettled([send(grant), send(grant)])
    expect(reports.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = reports.find(result => result.status === 'rejected')!
    if (rejected.status === 'rejected') expect(rejected.reason).toMatchObject({ code: 'PUBLIC_PLAY_RESULT_LIMIT' })
    const saved = reports.find(result => result.status === 'fulfilled')!
    if (saved.status === 'fulfilled') {
      const { publicationId, versionId, versionNumber, completion } = saved.value.result
      expect((await send(grant, { publicationId, versionId, versionNumber, completion })).created).toBe(false)
    }
    expect(await services.database.publicationPlayResult.count({ where: { grantId: grant.resultGrant.id } })).toBe(PUBLIC_PLAY_LIMITS.resultsPerGrant)
    now += PUBLIC_PLAY_LIMITS.lifetimeMs
    expect((await start(fixed.stage)).version.id).toBe(grant.version.id)
  })

  it('enforces immutable grants/results and visible approved version foreign keys in PostgreSQL', async () => {
    const fixed = await published(), grant = await start(fixed.stage), result = await send(grant)
    const stored = await services.database.publicationPlayGrant.findUniqueOrThrow({ where: { id: grant.resultGrant.id } })
    await expect(services.database.publicationPlayGrant.update({ where: { id: stored.id }, data: { expiresAt: new Date(now + 1) } })).rejects.toThrow()
    await expect(services.database.publicationPlayResult.update({ where: { id: result.result.id }, data: { reportHash: 'f'.repeat(64) } })).rejects.toThrow()
    await expect(services.database.publicationPlayGrant.create({ data: { ...stored, id: randomUUID(), tokenHash: credentialHash(newPlaytestToken()), expiresAt: new Date(now + 1) } })).rejects.toThrow()
    const other = await published(bob)
    await expect(services.database.publicationPlayGrant.create({ data: { ...stored, id: randomUUID(), publicationId: other.stage.id, tokenHash: credentialHash(newPlaytestToken()) } })).rejects.toThrow()
    await services.publishing.visibility(alice.id, fixed.stage.id, { expectedRevision: 2, hidden: true })
    await expect(services.database.publicationPlayGrant.create({ data: { ...stored, id: randomUUID(), tokenHash: credentialHash(newPlaytestToken()) } })).rejects.toThrow()
    expect((await services.publicPlays.results(alice.id, fixed.stage.id, {})).items).toHaveLength(1)
  })

  it('rejects invalid bodies, origins and hosts and persists socket-based start throttles', async () => {
    const fixed = await published(), reader = guest(), path = startPath(fixed.stage.id), body = { versionId: fixed.stage.version.id, contentHash: fixed.map.contentHash }
    for (const invalid of [{ ...body, ownerId: alice.id }, { contentHash: fixed.map.contentHash }, { ...body, contentHash: 'bad' }]) expect((await request(guest(), 'POST', path, invalid)).statusCode).toBe(400)
    expect((await request(guest(), 'POST', path, body, { origin: 'https://foreign.test' })).statusCode).toBe(403)
    expect((await request(guest(), 'POST', path, body, { host: 'foreign.test' })).statusCode).toBe(403)
    expect((await request(guest(), 'POST', path, { ...body, extra: 'x'.repeat(1024) })).statusCode).toBe(413)
    const grant = await start(fixed.stage)
    expect((await request(guest(), 'POST', resultPath(grant), { ...reportFor(grant), audio: 'x'.repeat(PUBLIC_PLAY_LIMITS.resultBytes) }, { authorization: `Bearer ${grant.resultGrant.token}` })).statusCode).toBe(413)
    expect((await request(guest(), 'POST', resultPath(grant), { ...reportFor(grant), ownerId: alice.id }, { authorization: `Bearer ${grant.resultGrant.token}` })).statusCode).toBe(422)
    for (let attempt = 0; attempt < 20; attempt++) expect((await request(reader, 'POST', path, body)).statusCode).toBe(201)
    const limited = await request(reader, 'POST', path, body, { 'x-forwarded-for': '127.90.90.90' })
    expect(limited.statusCode).toBe(429); expect(limited.json().code).toBe('COMMUNITY_RATE_LIMIT'); expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0)
    const { PlaytestThrottle } = await import('../../src/playtests/throttle.js')
    await expect(new PlaytestThrottle(services.database, services.config.pinSecret, () => new Date(now)).check('public-play-start-minute', reader.ip, 20, 60, 'community')).rejects.toMatchObject({ status: 429 })
    for (let minute = 0; minute < 2; minute++) {
      now += 60000
      for (let attempt = 0; attempt < 20; attempt++) expect((await request(reader, 'POST', path, body)).statusCode).toBe(201)
    }
    now += 60000
    expect((await request(reader, 'POST', path, body)).statusCode).toBe(429)
    const reporter = guest(), report = reportFor(grant), bearer = { authorization: `Bearer ${grant.resultGrant.token}` }
    for (let attempt = 0; attempt < 60; attempt++) expect((await request(reporter, 'POST', resultPath(grant), report, bearer)).statusCode).toBe(attempt === 0 ? 201 : 200)
    const reportLimit = await request(reporter, 'POST', resultPath(grant), report, { ...bearer, 'x-forwarded-for': '127.90.90.91' })
    expect(reportLimit.statusCode).toBe(429); expect(Number(reportLimit.headers['retry-after'])).toBeGreaterThan(0)
  })
})
