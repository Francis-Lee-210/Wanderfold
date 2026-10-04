import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { retainedFixtureDocument, includedByAppearance } from './retained-browser-fixture.mjs'
import { canonicalHash, parseLevelV2, PLAYTEST_LIMITS } from '../../../packages/contracts/dist/index.js'

// Fictional transport data only. No account service or database is contacted.
const source = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
const document = retainedFixtureDocument(source, 'A quiet crossing')
const date = '2026-10-02T00:00:00.000Z'
export const uiFixture = {
  draftId: '36be5fda-02eb-4d76-a8c3-77c938bb10cd',
  publicationId: '1650e818-bce5-4d42-9c83-ef6b8aa932fc',
  versionId: 'ba067634-ae54-4d28-901e-28234394624f',
  submissionId: '48d2f3e6-22e0-4c79-8540-528f8ba77a4b',
  authorId: 'e0c2aafa-b1db-4eaa-945d-b042e7855721',
  document,
}

export async function installUiBrowserFixture(page, origin, options = {}) {
  const settings = { role: 'author', empty: false, profile: true, versions: true, sessions: false, ...options }
  const document = options.document ? parseLevelV2(options.document) : uiFixture.document
  const contentHash = await canonicalHash(document)
  const account = { id: 'b017f5a9-fac1-41b2-b344-74c8222e95e1', name: 'Rowan', username: 'rowan', email: null, emailVerified: false, role: settings.role === 'admin' ? 'admin' : 'author' }
  const author = { id: uiFixture.authorId, displayName: 'Rowan', bio: 'Small stages, quiet journeys.' }
  let profile = settings.profile ? { ...author, id: settings.role === 'admin' ? 'a9b20d2c-af8e-4773-806e-471e2d2c8c68' : author.id, revision: 1 } : null
  let record = { id: uiFixture.draftId, title: document.title, document, schemaVersion: 2, revision: 3, contentHash, archivedAt: null, createdAt: date, updatedAt: date }
  const snapshot = { id: 'd9c31a11-fad3-4e9b-8636-7c6f28fbc6dc', title: document.title, contentHash, schemaVersion: 2, rulesVersion: document.rulesVersion, assetPackId: document.assetPackId }
  const version = { id: uiFixture.versionId, number: 1, description: 'Follow the painted path, cross the gap and reach the exit.', difficulty: 'gentle', sources: [], approvedAt: date, snapshot }
  const publication = { id: uiFixture.publicationId, author, version }
  const managed = { id: publication.id, draftId: record.id, revision: 1, currentVersionId: version.id, hiddenAt: null, blockedAt: null, blockedReason: null, author }
  const submission = { id: uiFixture.submissionId, number: 2, description: 'A quieter route with a wider landing.', difficulty: 'gentle', sources: [], status: 'pending', createdAt: date, reviewedAt: null, reviewReason: null, snapshot: { ...snapshot, draftRevision: record.revision } }
  const saved = { id: '9e2d5e0c-59ba-4d59-a56f-73593810d992', draftId: record.id, name: 'Garden pass', notes: 'A fixed copy before the next edit.', draftTitle: document.title, schemaVersion: 2, sourceRevision: record.revision, contentHash, createdAt: date, document }
  let versions = settings.versions ? [saved] : []
  // Keep capability lifetime checks real while historical draft dates stay stable.
  const sessionDate = new Date().toISOString()
  let phoneSession = {
    id: '496de7d2-80b1-419a-9eb7-d8c57ba9e7f4', draftId: record.id, createdAt: sessionDate,
    expiresAt: new Date(Date.parse(sessionDate) + PLAYTEST_LIMITS.lifetimeMs).toISOString(), revokedAt: null, state: 'active',
    snapshot: { ...snapshot, draftId: record.id, draftRevision: record.revision, createdAt: date },
  }
  let sessions = settings.sessions ? [phoneSession] : []
  const requests = []
  const pending = new Map()
  const failures = new Set()
  const holds = new Map()
  function failure(path) { return [...failures].some(prefix => path.startsWith(prefix)) }
  await page.route(/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::[0-9]+)?\/api\//, async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS' }
    const json = (value, status = 200) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    requests.push(`${request.method()} ${path}`)
    const holding = [...holds].find(([prefix]) => path.startsWith(prefix))
    if (holding) await holding[1]
    if (failure(path)) return json({ code: 'FIXTURE_FAILURE', message: 'The local request failed. Your input is preserved; retry when ready.' }, 503)
    if (path === '/api/v1/me') return settings.role === 'guest' ? json({ code: 'UNAUTHORIZED', message: 'Sign in' }, 401) : json(account)
    if (path === '/api/auth/sign-out') { settings.role = 'guest'; return json({ success: true }) }
    if (path === '/api/v1/author-profile') {
      if (request.method() === 'PUT') { const body = request.postDataJSON(); profile = { ...author, displayName: body.displayName.trim(), bio: body.bio.trim(), revision: body.expectedRevision + 1 } }
      return json({ profile })
    }
    if (path === '/api/v1/community/forum/posts' && request.method() === 'GET') return json({ items: [], nextCursor: null })
    if (path === '/api/v1/moderation/community-reports') return json({ items: [], nextCursor: null })
    if (path === '/api/v1/community/rankings') {
      const rating = url.searchParams.get('sort') === 'rating'
      const items = settings.empty || rating || !includedByAppearance(url, document) ? [] : [{ id: publication.id, versionNumber: 1, versionId: version.id, title: document.title, author: author.displayName, votes: 3, reviewCount: 0, averageRating: null, rankingScore: 3, createdAt: date }]
      return json({ sort: rating ? 'rating' : 'votes', formula: rating ? 'rating-v1' : null, minimumReviews: rating ? 5 : 0, priorMean: rating ? 3 : null, priorReviews: rating ? 5 : null, items, nextCursor: null })
    }
    if (path === `/api/v1/community/publications/${publication.id}/feedback` || path === `/api/v1/community/publications/${publication.id}/my-feedback`) return json({ publicationId: publication.id, currentVersionId: version.id, voteCount: 3, voted: false, reviewCount: 0, averageRating: null, canVote: false, canReview: false })
    if (path === `/api/v1/community/publications/${publication.id}/reviews`) return json({ items: [], nextCursor: null })
    if (path === '/api/v1/community/publications') return json({ items: settings.empty || !includedByAppearance(url, document) ? [] : [publication], nextCursor: null })
    if (path === `/api/v1/community/authors/${author.id}`) return json({ author })
    if (path === `/api/v1/community/publications/${publication.id}/versions`) return json({ items: includedByAppearance(url, document) ? [version] : [], nextCursor: null })
    if (path === `/api/v1/community/publications/${publication.id}` || path === `/api/v1/community/publications/${publication.id}/versions/1`) return json({ ...publication, document })
    if (path === '/api/v1/author/publications') return json({ items: settings.empty || !includedByAppearance(url, document) ? [] : [{ ...managed, latestSubmission: submission }], nextCursor: null })
    if (path === `/api/v1/author/publications/${publication.id}/submissions`) return json({ publication: managed, items: includedByAppearance(url, document) ? [submission] : [], nextCursor: null })
    if (path.endsWith('/play-results')) return json({ items: [], nextCursor: null })
    if (path === '/api/v1/moderation/submissions') return json({ items: settings.empty || !includedByAppearance(url, document) ? [] : [{ publication: managed, submission, canReview: true }], nextCursor: null })
    if (path === `/api/v1/submissions/${submission.id}`) return json({ publication: managed, submission, document })
    if (path === '/api/v1/moderation/blocked-publications' || path.endsWith('/reports') || path === '/api/v1/community/my-reports') return json({ items: [], nextCursor: null })
    if (path === `/api/v1/drafts/${record.id}/publication`) return json({ publication: profile ? managed : null })
    if (path.startsWith(`/api/v1/drafts/${record.id}/saved-versions`)) {
      assert.equal(request.headers()['x-swaybound-account'], account.id)
      const id = path.split('/')[6]
      if (request.method() === 'POST' && !id) {
        const body = request.postDataJSON()
        const next = { ...saved, id: 'f2bd3118-7c87-4ac4-a39c-9b9e9f4c3af8', sourceRevision: body.expectedRevision, name: body.name.trim(), notes: body.notes.trim(), document: record.document, contentHash: record.contentHash, draftTitle: record.title }
        versions = [next, ...versions]; return json(next, 201)
      }
      if (id) return json(versions.find(row => row.id === id), versions.some(row => row.id === id) ? 200 : 404)
      return json({ versions: versions.filter(row => includedByAppearance(url, row.document)).map(({ document: _document, ...summary }) => summary), nextCursor: null })
    }
    if (path === `/api/v1/drafts/${record.id}/playtest-sessions`) return json({ sessions: includedByAppearance(url, document) ? sessions : [], nextCursor: null })
    if (path === '/api/v1/playtest-sessions' && request.method() === 'POST') {
      const body = request.postDataJSON(); phoneSession = { ...phoneSession, snapshot: { ...phoneSession.snapshot, draftRevision: body.expectedRevision, title: record.title, contentHash: record.contentHash } }; sessions = [phoneSession]
      return json({ created: true, session: phoneSession, access: { token: 'A'.repeat(43), pin: '001234', qrUrl: `swaybound://play/session?token=${'A'.repeat(43)}` } }, 201)
    }
    if (path === `/api/v1/playtest-sessions/${phoneSession.id}`) return json({ session: phoneSession, currentDraftRevision: record.revision, results: [{ id: 'de6c0fab-87e6-4aa8-8642-0f8a1bd8618c', sessionId: phoneSession.id, clientResultId: 'f6e60b47-a8c8-4cb9-b58c-57c9ac265e20', snapshotId: snapshot.id, contentHash: phoneSession.snapshot.contentHash, rulesVersion: document.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [] }, clientClaimed: true, receivedAt: date }] })
    if (path === '/api/v1/drafts') {
      assert.equal(request.headers()['x-swaybound-account'], account.id)
      if (request.method() === 'POST') { const body = request.postDataJSON(); record = { ...record, id: '295c2b4b-6736-4654-9891-c8fde427209b', document: body.document, title: body.document.title, contentHash: await canonicalHash(body.document), revision: 1 }; return json(record, 201) }
      return json({ drafts: settings.empty || !includedByAppearance(url, record.document) || (url.searchParams.get('state') === 'archived') !== (record.archivedAt !== null) ? [] : [record], nextCursor: null })
    }
    if (path === `/api/v1/drafts/${record.id}/archive`) { const body = request.postDataJSON(); record = { ...record, archivedAt: body.archived ? date : null, revision: record.revision + 1 }; return json(record) }
    if (path === `/api/v1/drafts/${record.id}`) {
      assert.equal(request.headers()['x-swaybound-account'], account.id)
      if (request.method() === 'PUT') { const body = request.postDataJSON(); record = { ...record, document: body.document, title: body.document.title, contentHash: await canonicalHash(body.document), revision: body.expectedRevision + 1 } }
      return json(record)
    }
    return json({ code: 'NOT_FOUND', message: `No isolated fixture for ${path}` }, 404)
  })
  return {
    account, requests,
    fail(prefix) { failures.add(prefix) }, recover(prefix) { failures.delete(prefix) },
    hold(prefix) { holds.set(prefix, new Promise(resolve => pending.set(prefix, resolve))) },
    release(prefix) { pending.get(prefix)?.(); pending.delete(prefix); holds.delete(prefix) },
  }
}
