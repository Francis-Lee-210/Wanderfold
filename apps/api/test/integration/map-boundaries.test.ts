import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { InjectOptions } from 'fastify'
import { canonicalJson, COMPONENTS, componentDefaults, createLevelV2, parseLevelV2, parseResolvedPlaytest } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { buildApp } from '../../src/app.js'
import { readConfig } from '../../src/config.js'
import { createServices } from '../../src/services.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../../src/playtests/runtime.js'

const run = randomUUID(), admins = new Set<string>(), clients: Client[] = []
const ipPrefix = `127.${randomBytes(1)[0]}.${randomBytes(1)[0]}`
interface Client { id: string; email: string; ip: string; cookie?: string }
let app: ReturnType<typeof buildApp>, services: ReturnType<typeof createServices>, directory: string
let author: Client, moderator: Client
const guest: Client = { id: '', email: '', ip: `${ipPrefix}.220` }

function request(client: Client, method: InjectOptions['method'], url: string, payload?: unknown) {
  return app.inject({ method, url, remoteAddress: client.ip, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }), headers: {
    host: '127.0.0.1:3000', origin: services.config.webOrigin, 'content-type': 'application/json',
    ...(client.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}),
  } })
}
async function register(name: string): Promise<Client> {
  const client: Client = { id: '', email: `${name}-${run}@swaybound.test`, ip: `${ipPrefix}.${clients.length + 1}` }
  const password = 'Fictional-boundary-account-734!'
  const signup = await request(client, 'POST', '/api/auth/sign-up/email', { name, email: client.email, password })
  expect(signup.statusCode).toBe(200); client.id = signup.json().user.id; clients.push(client)
  await services.mail.flush()
  const verification = (await services.mail.list()).find(mail => mail.to === client.email)
  expect(verification).toBeDefined()
  const url = new URL(verification!.url)
  expect([200, 302]).toContain((await request(client, 'GET', url.pathname + url.search)).statusCode)
  const login = await request(client, 'POST', '/api/auth/sign-in/email', { email: client.email, password })
  expect(login.statusCode).toBe(200)
  const cookies = login.headers['set-cookie']
  client.cookie = (Array.isArray(cookies) ? cookies : [cookies ?? '']).map(value => value.split(';')[0]).join('; ')
  return client
}

// Reproduce the Chromium left-top-atomic-translation export pair independently:
// 64×48 -> 68×51, adding four left columns and three top rows. No Web resize code.
const browserHashes = {
  original: 'bd941811b743627e641cdb8c53edee45f0093831d977efe90af7513f113eb2fd',
  rebased: 'acc9e869d51a9aa570c423a12d3bd9f8d714f38d3b818217647c78aaac7e1e1f',
}
function entity(id: string, kind: ComponentKind, x: number, y: number, extra: Partial<LevelEntity> = {}): LevelEntity {
  const definition = COMPONENTS[kind]
  // This captured export pair uses the original editable v1 Marked shores.
  // Keep its geometry and hashes fixed when newly authored controls move to v2.
  const version = kind === 'ferryPlatform' || kind === 'tiltElevator' ? 1 : definition.version
  return { id, kind, x, y, width: definition.width[2], height: definition.height[2], definitionVersion: version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...extra }
}
function boundaryFixture(rebased: boolean): LevelDocumentV2 {
  const width = rebased ? 68 : 64, height = rebased ? 51 : 48
  const terrain = Array<string>(width * height).fill('empty')
  const back = Array<string>(width * height).fill('none'), front = Array<string>(width * height).fill('none')
  const solid = rebased ? { x: 34, y: 25, floorX: 56, floorY: 48 } : { x: 30, y: 22, floorX: 52, floorY: 45 }
  terrain[solid.y * width + solid.x] = 'solid'
  for (let column = 0; column < 11; column++) terrain[solid.floorY * width + solid.floorX + column] = 'solid'
  const decoration = rebased ? { backX: 24, frontX: 64, y: 43 } : { backX: 20, frontX: 60, y: 40 }
  back[decoration.y * width + decoration.backX] = 'cloud'; front[decoration.y * width + decoration.frontX] = 'star'
  const entities = rebased ? [
    entity('boundary-start', 'playerSpawn', 58, 47), entity('boundary-goal', 'goal', 64, 47),
    entity('boundary-ferry', 'ferryPlatform', 14, 13, { width: 4, binding: 'boundary-tiltX',
      activation: { x: 14, y: 11, width: 5, height: 2 }, track: [{ x: 14, y: 13 }, { x: 34, y: 13 }, { x: 54, y: 13 }] }),
    entity('boundary-elevator', 'tiltElevator', 9, 43, { binding: 'boundary-tiltY',
      activation: { x: 9, y: 41, width: 3, height: 2 }, track: [{ x: 9, y: 43 }, { x: 9, y: 28 }, { x: 9, y: 8 }] }),
    entity('boundary-fold', 'foldingBridge', 44, 33, { binding: 'boundary-tiltX', activation: { x: 44, y: 35, width: 3, height: 2 } }),
    entity('boundary-compass', 'compassBeacon', 12, 23, { binding: 'boundary-heading', activation: { x: 12, y: 25, width: 3, height: 2 } }),
    entity('boundary-gate', 'gate', 36, 28),
  ] : [
    entity('boundary-start', 'playerSpawn', 54, 44), entity('boundary-goal', 'goal', 60, 44),
    entity('boundary-ferry', 'ferryPlatform', 10, 10, { width: 4, binding: 'boundary-tiltX',
      activation: { x: 10, y: 8, width: 5, height: 2 }, track: [{ x: 10, y: 10 }, { x: 30, y: 10 }, { x: 50, y: 10 }] }),
    entity('boundary-elevator', 'tiltElevator', 5, 40, { binding: 'boundary-tiltY',
      activation: { x: 5, y: 38, width: 3, height: 2 }, track: [{ x: 5, y: 40 }, { x: 5, y: 25 }, { x: 5, y: 5 }] }),
    entity('boundary-fold', 'foldingBridge', 40, 30, { binding: 'boundary-tiltX', activation: { x: 40, y: 32, width: 3, height: 2 } }),
    entity('boundary-compass', 'compassBeacon', 8, 20, { binding: 'boundary-heading', activation: { x: 8, y: 22, width: 3, height: 2 } }),
    entity('boundary-gate', 'gate', 32, 25),
  ]
  return parseLevelV2({ ...createLevelV2('Complete boundary geometry'), dimensions: { width, height, tileSize: 32 }, terrain,
    decorations: { back, front }, entities, channels: [
      { id: 'boundary-tiltX', source: 'tiltX', fallback: 'slider' },
      { id: 'boundary-tiltY', source: 'tiltY', fallback: 'slider' },
      { id: 'boundary-heading', source: 'heading', fallback: 'dial' },
    ], links: [{ id: 'boundary-link', from: 'boundary-compass', output: 'active', to: 'boundary-gate', input: 'open' }],
  }, 'playable')
}
const contentHash = (document: LevelDocumentV2) => createHash('sha256').update(canonicalJson(document)).digest('hex')

beforeAll(async () => {
  const config = readConfig(), url = new URL(config.databaseUrl)
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.hostname !== '127.0.0.1' || url.pathname !== '/swaybound_test') throw new Error('Use the dedicated loopback test database')
  directory = await mkdtemp(join(tmpdir(), 'swaybound-map-boundaries-'))
  services = createServices({ ...config, adminUserIds: admins, mailDirectory: directory })
  app = buildApp({}, services); await app.ready()
  author = await register('boundary-author'); moderator = await register('boundary-moderator'); admins.add(moderator.id)
})
afterAll(async () => {
  try { if (services && clients.length) await services.database.user.deleteMany({ where: {
    id: { in: clients.map(client => client.id) }, email: { endsWith: `-${run}@swaybound.test` },
  } }) }
  finally { if (app) await app.close(); if (directory) await rm(directory, { recursive: true, force: true }) }
})

describe('boundary-rebased authoring maps through HTTP and PostgreSQL', () => {
  it('persists exact translated geometry, restores the original, and keeps fixed phone/public content unchanged', async () => {
    const original = boundaryFixture(false), rebased = boundaryFixture(true)
    expect(contentHash(original)).toBe(browserHashes.original); expect(contentHash(rebased)).toBe(browserHashes.rebased)
    const supported = parseLevelV2({ ...original, title: 'Before adding vehicle geometry',
      entities: original.entities.filter(item => item.kind !== 'ferryPlatform' && item.kind !== 'tiltElevator'),
      channels: original.channels.filter(channel => channel.source !== 'tiltY'),
    }, 'playable')
    const supportedHash = contentHash(supported)
    const created = await request(author, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: supported })
    expect(created.statusCode).toBe(201)
    const draft = created.json(), draftPath = `/api/v1/drafts/${draft.id}`, versionsPath = `${draftPath}/saved-versions`
    expect(draft).toMatchObject({ revision: 1, contentHash: supportedHash, document: supported })

    const phone = await request(author, 'POST', '/api/v1/playtest-sessions', { requestId: randomUUID(), draftId: draft.id, expectedRevision: 1 })
    expect(phone.statusCode).toBe(201)
    async function resolvePhone() {
      const opened = await request(guest, 'POST', '/api/v1/playtest-sessions/resolve', { token: phone.json().access.token })
      expect(opened.statusCode).toBe(200)
      return (await parseResolvedPlaytest(opened.json(), LOCAL_PLAYTEST_RUNTIME)).snapshot
    }
    const fixedPhone = await resolvePhone()
    expect(fixedPhone).toMatchObject({ draftRevision: 1, contentHash: supportedHash, document: supported })
    const profile = await request(author, 'PUT', '/api/v1/author-profile', { expectedRevision: 0, displayName: 'Boundary fixture author', bio: '' })
    expect(profile.statusCode).toBe(200)
    const submission = await request(author, 'POST', `${draftPath}/submissions`, { requestId: randomUUID(), expectedRevision: 1,
      description: 'A fictional fixed boundary geometry map.', difficulty: 'gentle' })
    expect(submission.statusCode).toBe(201)
    const submitted = submission.json()
    expect((await request(moderator, 'POST', `/api/v1/moderation/submissions/${submitted.submission.id}/decision`,
      { decision: 'approved', reason: 'Independent fixture review.' })).statusCode).toBe(200)
    const publicPath = `/api/v1/community/publications/${submitted.publication.id}/versions/1`
    const publicBefore = await request(guest, 'GET', publicPath)
    expect(publicBefore.statusCode).toBe(200)
    expect(publicBefore.json().document).toEqual(supported)
    expect(publicBefore.json().version.snapshot.contentHash).toBe(supportedHash)
    const snapshotBefore = await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: fixedPhone.id } })
    const publicationBefore = await services.database.publicationVersion.findUniqueOrThrow({ where: { id: submitted.submission.id } })
    const publicSnapshotBefore = await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: publicationBefore.snapshotId } })

    const authored = await request(author, 'PUT', draftPath, { expectedRevision: 1, document: original })
    expect(authored.statusCode).toBe(200)
    expect(authored.json()).toMatchObject({ revision: 2, contentHash: browserHashes.original, document: original })
    expect((await request(author, 'GET', draftPath)).json()).toMatchObject({ revision: 2, contentHash: browserHashes.original, document: original })
    const captureOriginal = await request(author, 'POST', versionsPath, { requestId: randomUUID(), expectedRevision: 2,
      name: 'Before boundary rebase', notes: 'Original geometry and both decoration layers.' })
    expect(captureOriginal.statusCode).toBe(201)
    const first = captureOriginal.json()
    expect(first).toMatchObject({ sourceRevision: 2, contentHash: browserHashes.original, document: original })
    // Vehicle geometry is supported now. Retired Pixel documents remain valid
    // authoring data but cannot create phone snapshots; keep the captured pair
    // and the original draft's revision sequence unchanged.
    const unsupportedDocument = parseLevelV2({ ...original, assetPackId: 'pixel-ruins-v1' }, 'playable')
    const unsupportedCreated = await request(author, 'POST', '/api/v1/drafts', { requestId: randomUUID(), document: unsupportedDocument })
    expect(unsupportedCreated.statusCode).toBe(201)
    const unsupportedDraft = unsupportedCreated.json()
    expect(unsupportedDraft).toMatchObject({ revision: 1, contentHash: contentHash(unsupportedDocument), document: unsupportedDocument })
    const snapshotsBeforeUnsupported = await services.database.playtestSnapshot.count({ where: { draftId: unsupportedDraft.id } })
    const unsupportedPhone = await request(author, 'POST', '/api/v1/playtest-sessions', { requestId: randomUUID(), draftId: unsupportedDraft.id, expectedRevision: 1 })
    expect(unsupportedPhone.statusCode).toBe(422)
    expect(unsupportedPhone.json()).toMatchObject({ code: 'RUNTIME_UNSUPPORTED' })
    expect(await services.database.playtestSnapshot.count({ where: { draftId: unsupportedDraft.id } })).toBe(snapshotsBeforeUnsupported)
    expect(await resolvePhone()).toEqual(fixedPhone)

    const saved = await request(author, 'PUT', draftPath, { expectedRevision: 2, document: rebased })
    expect(saved.statusCode).toBe(200)
    expect(saved.json()).toMatchObject({ revision: 3, contentHash: browserHashes.rebased, document: rebased })
    const loaded = await request(author, 'GET', draftPath)
    expect(loaded.statusCode).toBe(200)
    expect(loaded.json()).toMatchObject({ revision: 3, contentHash: browserHashes.rebased })
    expect(loaded.json().document).toEqual(rebased)
    expect(loaded.json().document.entities).toEqual(rebased.entities)
    expect(loaded.json().document.decorations).toEqual(rebased.decorations)
    const captureRebased = await request(author, 'POST', versionsPath, { requestId: randomUUID(), expectedRevision: 3,
      name: 'After boundary rebase', notes: 'All positions, activation areas, tracks and layers moved together.' })
    expect(captureRebased.statusCode).toBe(201)
    const second = captureRebased.json()
    expect(second).toMatchObject({ sourceRevision: 3, contentHash: browserHashes.rebased, document: rebased })
    const fixedOriginal = await request(author, 'GET', `${versionsPath}/${first.id}`)
    expect(fixedOriginal.statusCode).toBe(200); expect(fixedOriginal.json()).toEqual(first)
    expect(await resolvePhone()).toEqual(fixedPhone)
    expect((await request(guest, 'GET', publicPath)).json()).toEqual(publicBefore.json())

    const restored = await request(author, 'POST', `${versionsPath}/${first.id}/restore`, { requestId: randomUUID(), expectedRevision: 3 })
    expect(restored.statusCode).toBe(200)
    expect(restored.json()).toMatchObject({ replayed: false, draft: { id: draft.id, revision: 4, contentHash: browserHashes.original, document: original } })
    expect((await request(author, 'GET', draftPath)).json()).toMatchObject({ revision: 4, contentHash: browserHashes.original, document: original })
    for (const fixed of [first, second]) {
      const fetched = await request(author, 'GET', `${versionsPath}/${fixed.id}`)
      expect(fetched.statusCode).toBe(200); expect(fetched.json()).toEqual(fixed)
    }
    expect(await resolvePhone()).toEqual(fixedPhone)
    expect((await request(guest, 'GET', publicPath)).json()).toEqual(publicBefore.json())
    expect(await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: snapshotBefore.id } })).toEqual(snapshotBefore)
    expect(await services.database.playtestSnapshot.findUniqueOrThrow({ where: { id: publicSnapshotBefore.id } })).toEqual(publicSnapshotBefore)
    expect(await services.database.publicationVersion.findUniqueOrThrow({ where: { id: publicationBefore.id } })).toEqual(publicationBefore)
  })
})
