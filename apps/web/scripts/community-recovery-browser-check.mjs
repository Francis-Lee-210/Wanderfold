// Deterministic browser acceptance against an isolated HTTP fixture, never the application database.
// Run: bash scripts/node-tool.sh node apps/web/scripts/community-recovery-browser-check.mjs
// Override screenshot destination with COMMUNITY_RECOVERY_EVIDENCE_DIR (or EVIDENCE_DIR).
// COMMUNITY_RECOVERY_SCENARIO_FILTER optionally selects scenario names for a focused local rerun; CI defaults to all.
import assert from 'node:assert/strict'
import { paperOptions, paperOptionValues, selectPaperOption } from './paper-select-helper.mjs'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'
import { createServer as createHttpServer } from 'node:http'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = resolve(process.env.COMMUNITY_RECOVERY_EVIDENCE_DIR ?? process.env.EVIDENCE_DIR ?? join(root, 'docs/evidence/2026-10-04-community-reliability'))
const scenarioFilter = process.env.COMMUNITY_RECOVERY_SCENARIO_FILTER ? new RegExp(process.env.COMMUNITY_RECOVERY_SCENARIO_FILTER) : null
const id = number => `00000000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`
const alice = { id: id(1), name: 'Recovery Alice', username: 'recovery_alice', email: null, emailVerified: false, role: 'author' }
const bob = { ...alice, id: id(2), name: 'Recovery Bob', username: 'recovery_bob' }
const admin = { ...alice, id: id(3), name: 'Recovery moderator', role: 'admin' }
const timestamp = '2026-10-04T00:00:00.000Z'
const author = { id: id(4), displayName: 'Fixture map author', bio: 'Fictional browser fixture.' }
const maps = await Promise.all(Array.from({ length: 21 }, async (_, index) => {
  const number = index + 1, document = retainedFixtureDocument(createLevelV2(`Recovery stage ${number}`))
  const version = { id: id(1000 + number), number: 1, description: `Fixed approved stage ${number}.`, difficulty: 'gentle', sources: [], approvedAt: timestamp, snapshot: { id: id(2000 + number), title: document.title, contentHash: await canonicalHash(document), schemaVersion: 2, rulesVersion: document.rulesVersion, assetPackId: document.assetPackId } }
  return { id: id(100 + number), author, version, document }
}))
const publicationId = maps[0].id, reviewId = id(3000), postId = id(4000)
const stagePath = `/community/stages/${publicationId}/versions/1`
const postPath = `/community/forum/posts/${postId}`
const savedReview = { id: reviewId, rating: 4, body: 'Saved review before the connection changed.', revision: 1, deleted: false, hidden: false }
const firstFloor = { id: id(4001), floorNumber: 1, body: 'The original first floor remains readable.', deleted: false, hidden: false, author: 'Fixture member', mine: false, replyTo: null, revision: 1, createdAt: timestamp, updatedAt: timestamp }
const secondFloor = { ...firstFloor, id: id(4002), floorNumber: 2, body: 'This floor links to the original floor.', replyTo: { id: firstFloor.id, floorNumber: 1, author: firstFloor.author, visible: true, excerpt: firstFloor.body } }
const post = { id: postId, title: 'Recovery fixture discussion', body: 'The discussion stays readable when a refresh fails.', author: 'Fixture member', mine: false, linkedMap: null, revision: 1, replyCount: 2, createdAt: timestamp, updatedAt: timestamp, deleted: false }
const reported = number => {
  const type = number === 2 ? 'comment' : number === 3 ? 'review' : 'post'
  const targetId = id(5000 + number)
  const reportedContent = number === 21 ? null : { schemaVersion: 1, type, revision: 1, body: `Original reported ${type} text ${number}.`, ...(type === 'post' ? { title: 'Original reported title' } : type === 'review' ? { rating: 2 } : {}) }
  const target = { id: targetId, body: `Edited current ${type} text ${number}.`, revision: 2, deleted: false, hidden: false, ...(type === 'post' ? { title: 'Edited current title' } : type === 'comment' ? { postId, floorNumber: 1 } : { publicationId, version: { number: 1 }, rating: 4 }) }
  return { id: id(6000 + number), type, targetId, reporter: 'Fixture reporter', reason: 'spam', details: `Queued report ${number}.`, createdAt: timestamp, reportedContent, target }
}
const deferred = () => { let release; const promise = new Promise(resolve => { release = resolve }); return { promise, release } }
const makeFixture = () => ({ account: alice, meFailure: false, review: { ...savedReview }, reviewReadFailures: 0, failRefreshAfterWrite: false, reviewConflict: false, postReadFailures: 0, floors: [firstFloor, secondFloor], requests: [], reviewWrites: [], replyWrites: [], replies: new Map(), replyGates: [], signOuts: 0, unknown: [], reports: Array.from({ length: 21 }, (_, index) => reported(index + 1)), reportCursorFailures: 0 })
let fixture = makeFixture(), origin = ''
const screenshots = [], results = [], failures = []

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS', 'access-control-allow-private-network': 'true', 'cache-control': 'no-store' })
  response.end(body === undefined ? '' : JSON.stringify(body))
}
const apiServer = createHttpServer(async (request, response) => {
  const state = fixture, url = new URL(request.url, 'http://127.0.0.1'), path = url.pathname, method = request.method
  if (method === 'OPTIONS') return send(response, 204)
  const chunks = []; for await (const chunk of request) chunks.push(chunk)
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined
  state.requests.push({ method, path, query: url.search, body, account: request.headers['x-swaybound-account'] })
  const fail = (status, message, code = 'FIXTURE_FAILURE') => send(response, status, { code, message })
  try {
    if (path === '/api/v1/me') return state.meFailure ? fail(503, 'Session confirmation is temporarily unavailable.') : state.account ? send(response, 200, state.account) : fail(401, 'Sign in to continue.', 'UNAUTHORIZED')
    if (path === '/api/auth/sign-in/identity') { state.account = alice; return send(response, 200, {}) }
    if (path === '/api/auth/sign-out') { state.signOuts++; state.account = null; return send(response, 200, {}) }
    if (path === '/api/v1/drafts') return send(response, 200, { drafts: [], nextCursor: null })
    if (path === '/api/v1/author-profile') return send(response, 200, { profile: { ...author, id: state.account?.id ?? alice.id, revision: 1 } })
    if (path === '/api/v1/author/publications' || path === '/api/v1/community/my-reports') return send(response, 200, { items: [], nextCursor: null })
    if (path === '/api/v1/community/publications') {
      const items = url.searchParams.get('q') ? maps.slice(0, 1) : url.searchParams.has('cursor') ? maps.slice(20) : maps.slice(0, 20)
      return send(response, 200, { items: items.map(({ id, author, version }) => ({ id, author, version })), nextCursor: !url.searchParams.get('q') && !url.searchParams.has('cursor') ? maps[19].id : null })
    }
    const publication = maps.find(item => path.startsWith(`/api/v1/community/publications/${item.id}`))
    if (publication) {
      const base = `/api/v1/community/publications/${publication.id}`
      const review = state.account?.id === alice.id && publication.id === publicationId ? state.review : null
      const reviewCount = review && !review.deleted && !review.hidden ? 1 : 0, averageRating = reviewCount ? review.rating : null
      if (path === base || path === `${base}/versions/1`) return send(response, 200, publication)
      if (path === `${base}/versions`) return send(response, 200, { items: [publication.version], nextCursor: null })
      if (path.endsWith('/feedback') || path.endsWith('/my-feedback')) return send(response, 200, { publicationId: publication.id, currentVersionId: publication.version.id, voteCount: 0, voted: false, reviewCount, averageRating, canVote: true, canReview: true })
      if (path.endsWith('/my-review') && method !== 'GET') {
        state.reviewWrites.push({ method, ...body })
        if (state.reviewConflict) { state.reviewConflict = false; state.review = { ...state.review, revision: state.review.revision + 1, body: 'Saved by another tab.', rating: 3 }; return fail(409, 'The review changed in another tab. Reload its saved revision.', 'REVIEW_CONFLICT') }
        if (body.expectedRevision !== (state.review?.revision ?? 0)) return fail(409, 'Unexpected review revision in fixture.', 'REVIEW_CONFLICT')
        state.review = { ...state.review, id: reviewId, revision: body.expectedRevision + 1, ...(method === 'PUT' ? { body: body.body, rating: body.rating, deleted: false } : { deleted: true }) }
        if (state.failRefreshAfterWrite) { state.failRefreshAfterWrite = false; state.reviewReadFailures++ }
        return send(response, 200, { publicationId: publication.id, version: 1, reviewCount: state.review.deleted ? 0 : 1, averageRating: state.review.deleted ? null : state.review.rating, myReview: state.review })
      }
      if (path.endsWith('/my-review') || path.endsWith('/player-reviews')) {
        if (path.endsWith('/my-review') && state.reviewReadFailures > 0) { state.reviewReadFailures--; return fail(503, 'Player feedback refresh is temporarily unavailable.') }
        return send(response, 200, { publicationId: publication.id, version: 1, current: true, reviewCount, averageRating, items: [], nextCursor: null, ...(path.endsWith('/my-review') ? { canReview: true, myReview: review } : {}) })
      }
    }
    if (path === '/api/v1/community/forum/posts') return send(response, 200, { items: [post], nextCursor: null })
    if (path === `/api/v1/community/forum/posts/${postId}` || path === `/api/v1/community/forum/posts/${postId}/mine`) {
      if (state.postReadFailures > 0) { state.postReadFailures--; return fail(503, 'Discussion refresh is temporarily unavailable.') }
      return send(response, 200, { post: { ...post, replyCount: state.floors.length } })
    }
    if (path === `/api/v1/community/forum/posts/${postId}/comments` && method === 'POST') {
      state.replyWrites.push(body)
      let comment = state.replies.get(body.requestId), created = !comment
      if (!comment) { comment = { ...firstFloor, id: id(4100 + state.replies.size), floorNumber: state.floors.length + 1, body: body.body, author: state.account?.name ?? alice.name, mine: true }; state.replies.set(body.requestId, comment) }
      const gate = state.replyGates[state.replyWrites.length - 1]
      if (gate) await gate.promise
      if (!state.floors.some(item => item.id === comment.id)) state.floors.push(comment)
      return send(response, 200, { created, comment })
    }
    if (path === `/api/v1/community/forum/posts/${postId}/comments` || path === `/api/v1/community/forum/posts/${postId}/comments/mine`) return send(response, 200, { items: state.floors, nextCursor: null })
    if (path === '/api/v1/moderation/community-reports') {
      if (url.searchParams.has('cursor') && state.reportCursorFailures > 0) { state.reportCursorFailures--; return fail(503, 'Later content reports are temporarily unavailable.') }
      const after = url.searchParams.get('cursor')
      const remaining = state.reports.filter(item => !after || item.id > after)
      return send(response, 200, { items: remaining.slice(0, 20), nextCursor: remaining.length > 20 ? remaining[19].id : null })
    }
    if (path.match(/^\/api\/v1\/moderation\/community-reports\/[^/]+\/resolution$/)) {
      const reportId = path.split('/').at(-2)
      state.reports = state.reports.filter(item => item.id !== reportId)
      return send(response, 200, { report: { id: reportId, ...body } })
    }
    state.unknown.push(`${method} ${path}`); return fail(404, `Unimplemented fixture request: ${method} ${path}`)
  } catch (error) { state.unknown.push(error.stack); return fail(500, error.message) }
})
await new Promise(resolve => apiServer.listen(0, '127.0.0.1', resolve))
const apiOrigin = `http://127.0.0.1:${apiServer.address().port}`
const vite = await createServer({ root: join(root, 'apps/web'), logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await mkdir(evidence, { recursive: true })

const paint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
async function checkValue(locator, expected) { await locator.waitFor(); assert.equal(await locator.getAttribute('role') === 'combobox' ? await locator.getAttribute('value') : await locator.inputValue(), expected) }
// Trial action resolves the current locator after React replaces a scoped form.
async function enabled(locator) { await locator.click({ trial: true }) }
async function screenshot(page, name, fullPage = true) { await paint(page); const path = join(evidence, name); await page.screenshot({ path, fullPage }); screenshots.push(path) }
async function confirmSession(page) {
  const response = page.waitForResponse(value => new URL(value.url()).pathname === '/api/v1/me')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  assert.equal(await (await response).finished(), null)
  await paint(page)
}
async function guard(page) { const dialog = page.getByRole('dialog', { name: 'Discard unsaved changes?' }); await dialog.waitFor(); return dialog }
async function keep(page) { const dialog = await guard(page); await dialog.getByRole('button', { name: 'Keep editing' }).press('Enter'); await dialog.waitFor({ state: 'hidden' }) }
async function discard(page) { const dialog = await guard(page); await dialog.getByRole('button', { name: 'Discard changes and leave' }).press('Enter'); await dialog.waitFor({ state: 'hidden' }) }
async function scenario(browser, name, run, account = alice) {
  if (scenarioFilter && !scenarioFilter.test(name)) return
  fixture = makeFixture(); fixture.account = account
  const state = fixture, context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  try { await run(page, state); assert.deepEqual(errors, [], `${name}: uncaught browser errors`); assert.deepEqual(state.unknown, [], `${name}: unknown fixture requests`); results.push(name); console.log(`PASS ${name}`) }
  catch (error) {
    console.error(`FAIL ${name}: ${error.message}`)
    failures.push(new Error(`${name}: ${error.message}\nURL: ${page.url()}\nUI: ${await page.locator('body').innerText()}\nRequests: ${JSON.stringify(state.requests)}\nPage errors: ${JSON.stringify(errors)}`, { cause: error }))
  }
  finally { for (const gate of state.replyGates) gate.release(); await context.close() }
}

try {
  await vite.listen(); origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await engine.launch({ headless: true })
    try {
      await scenario(browser, `${name}: review recovery, account isolation, acknowledgement and reconciliation`, async (page, state) => {
        await page.goto(origin + stagePath, { waitUntil: 'networkidle' })
        await checkValue(page.getByRole('textbox', { name: 'Review', exact: true }), savedReview.body)
        await page.getByRole('textbox', { name: 'Review', exact: true }).fill('My retained unsaved review.')
        await selectPaperOption(page.getByRole('combobox', { name: 'Rating', exact: true }), '2')
        state.meFailure = true; await confirmSession(page)
        await page.getByRole('button', { name: 'Check connection / session' }).waitFor()
        assert.equal(await page.getByRole('textbox', { name: 'Review', exact: true }).count(), 0, 'Unconfirmed account cannot write its retained draft')
        state.meFailure = false; await page.getByRole('button', { name: 'Check connection / session' }).click()
        await enabled(page.getByRole('button', { name: 'Update review', exact: true }))
        await checkValue(page.getByRole('textbox', { name: 'Review', exact: true }), 'My retained unsaved review.')
        await checkValue(page.getByRole('combobox', { name: 'Rating', exact: true }), '2')
        state.failRefreshAfterWrite = true
        await page.getByRole('button', { name: 'Update review', exact: true }).click()
        await page.getByText('Your player review has been saved.', { exact: true }).waitFor()
        await enabled(page.getByRole('button', { name: 'Refresh player feedback' }))
        await page.getByRole('alert').filter({ hasText: 'Your review change was confirmed' }).waitFor()
        await checkValue(page.getByRole('textbox', { name: 'Review', exact: true }), 'My retained unsaved review.')
        await screenshot(page, `${name}-review-confirmed-refresh-failure.png`)
        assert.equal(state.reviewWrites.length, 1)
        await page.getByRole('button', { name: 'Refresh player feedback' }).click()
        await enabled(page.getByRole('button', { name: 'Update review', exact: true }))
        assert.equal(state.reviewWrites.length, 1, 'Refresh retry must never resend the confirmed write')
        await page.getByRole('textbox', { name: 'Review', exact: true }).fill('The next edit uses the acknowledged revision.')
        await page.getByRole('button', { name: 'Update review', exact: true }).click()
        await enabled(page.getByRole('button', { name: 'Update review', exact: true }))
        assert.equal(state.reviewWrites[1].expectedRevision, 2)
        state.reviewConflict = true
        await page.getByRole('textbox', { name: 'Review', exact: true }).fill('My local conflict edit stays intact.')
        await selectPaperOption(page.getByRole('combobox', { name: 'Rating', exact: true }), '1')
        await page.getByRole('button', { name: 'Update review', exact: true }).click()
        await page.getByRole('alert').filter({ hasText: 'The review changed in another tab.' }).waitFor()
        await page.getByRole('button', { name: 'Reload saved review' }).click()
        await enabled(page.getByRole('button', { name: 'Update review', exact: true }))
        await checkValue(page.getByRole('textbox', { name: 'Review', exact: true }), 'My local conflict edit stays intact.')
        await checkValue(page.getByRole('combobox', { name: 'Rating', exact: true }), '1')
        await page.getByRole('button', { name: 'Update review', exact: true }).click()
        await enabled(page.getByRole('button', { name: 'Update review', exact: true }))
        assert.equal(state.reviewWrites.at(-1).expectedRevision, 4)
        await page.getByRole('textbox', { name: 'Review', exact: true }).fill('Alice secret unsent draft.')
        state.account = bob; await confirmSession(page)
        await page.getByRole('button', { name: 'Publish review', exact: true }).waitFor()
        await checkValue(page.getByRole('textbox', { name: 'Review', exact: true }), '')
        await checkValue(page.getByRole('combobox', { name: 'Rating', exact: true }), '5')
        assert.equal(await page.evaluate(() => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented }), false, 'Confirmed different account clears draft registration')
      })

      await scenario(browser, `${name}: delayed reply scope reset and same-request retry`, async (page, state) => {
        state.replyGates = [deferred(), deferred()]
        await page.goto(origin + postPath, { waitUntil: 'networkidle' })
        await page.getByLabel('Your comment').fill('Only one floor despite a delayed response.')
        const firstRequest = page.waitForRequest(value => new URL(value.url()).pathname.endsWith('/comments') && value.method() === 'POST')
        await page.getByRole('button', { name: 'Post reply', exact: true }).click(); await firstRequest
        state.meFailure = true; await confirmSession(page)
        await page.getByText('Confirm your account to continue this draft.', { exact: true }).waitFor()
        assert.equal(await page.getByLabel('Your comment').count(), 0)
        state.meFailure = false; await page.getByRole('button', { name: 'Check connection / session' }).click()
        await enabled(page.getByRole('button', { name: 'Retry this floor', exact: true }))
        await checkValue(page.getByLabel('Your comment'), 'Only one floor despite a delayed response.')
        const secondRequest = page.waitForRequest(value => new URL(value.url()).pathname.endsWith('/comments') && value.method() === 'POST')
        await page.getByRole('button', { name: 'Retry this floor', exact: true }).click(); await secondRequest
        const firstResponse = page.waitForResponse(value => new URL(value.url()).pathname.endsWith('/comments') && value.request().method() === 'POST')
        state.replyGates[0].release(); assert.equal(await (await firstResponse).finished(), null); await paint(page)
        assert.equal(await page.getByRole('button', { name: 'Retry this floor', exact: true }).isDisabled(), true, 'A stale callback cannot unlock the newer request')
        const secondResponse = page.waitForResponse(value => new URL(value.url()).pathname.endsWith('/comments') && value.request().method() === 'POST')
        state.replyGates[1].release(); assert.equal(await (await secondResponse).finished(), null)
        await page.getByText('Your floor has been posted.', { exact: true }).waitFor()
        await checkValue(page.getByLabel('Your comment'), '')
        assert.equal(state.replyWrites.length, 2); assert.deepEqual(state.replyWrites[0], state.replyWrites[1]); assert.equal(state.floors.filter(floor => floor.body === state.replyWrites[0].body).length, 1)
        state.meFailure = true; await confirmSession(page)
        await page.waitForLoadState('networkidle')
        state.postReadFailures = 1; state.meFailure = false; await page.getByRole('button', { name: 'Check connection / session' }).click()
        await page.getByRole('alert').filter({ hasText: 'Discussion refresh is temporarily unavailable.' }).waitFor()
        await page.getByText(post.body, { exact: true }).waitFor()
        assert.equal(await page.getByText('That post is unavailable.').count(), 0)
        await screenshot(page, `${name}-discussion-readable-error.png`)
        await page.getByRole('button', { name: 'Retry discussion' }).click()
        await enabled(page.getByLabel('Your comment'))
      })

      await scenario(browser, `${name}: leave guard links, floor query, Back, keyboard and sign-out`, async (page, state) => {
        await page.goto(origin + '/community/forum', { waitUntil: 'networkidle' })
        await page.getByRole('link', { name: post.title, exact: true }).click()
        await page.getByLabel('Your comment').fill('Protected unsent comment.')
        assert.equal(await page.evaluate(() => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented }), true)
        await page.getByRole('link', { name: 'Learn', exact: true }).click()
        const dialog = await guard(page)
        assert.equal(await dialog.getByRole('button', { name: 'Keep editing' }).evaluate(node => node === document.activeElement), true)
        await page.keyboard.press('Tab')
        assert.equal(await dialog.getByRole('button', { name: 'Discard changes and leave' }).evaluate(node => node === document.activeElement), true)
        await page.keyboard.press('Tab')
        assert.equal(await dialog.getByRole('button', { name: 'Keep editing' }).evaluate(node => node === document.activeElement), true)
        await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' })
        assert.equal(new URL(page.url()).pathname, postPath)
        await page.getByRole('link', { name: '#1 · Fixture member', exact: true }).click(); await keep(page)
        assert.equal(new URL(page.url()).search, '')
        await checkValue(page.getByLabel('Your comment'), 'Protected unsent comment.')
        await page.getByRole('link', { name: '#1 · Fixture member', exact: true }).click(); await discard(page)
        await page.waitForURL(origin + postPath + '?floor=1#floor-1')
        await checkValue(page.getByLabel('Your comment'), '')
        await page.getByLabel('Your comment').fill('Back keeps this draft until discard.')
        // History actions are synchronous here; do not wait on page.goBack's document promise while blocked.
        await page.evaluate(() => history.back()); await keep(page)
        await page.waitForURL(origin + postPath + '?floor=1#floor-1')
        await checkValue(page.getByLabel('Your comment'), 'Back keeps this draft until discard.')
        await page.evaluate(() => history.back()); await discard(page)
        await page.waitForURL(origin + postPath)
        await checkValue(page.getByLabel('Your comment'), '')
        await page.getByLabel('Your comment').fill('Warn before signing this account out.')
        await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await keep(page)
        assert.equal(state.signOuts, 0, 'Cancelled sign-out sends no authentication write')
        await checkValue(page.getByLabel('Your comment'), 'Warn before signing this account out.')
        await page.getByRole('button', { name: 'Sign out', exact: true }).click()
        await screenshot(page, `${name}-leave-confirmation.png`)
        await discard(page)
        await page.waitForURL(origin + '/community'); await page.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
        assert.equal(state.signOuts, 1)
      })

      await scenario(browser, `${name}: sign-in returns to exact Community destination`, async page => {
        const destination = postPath + '?floor=1#floor-1'
        await page.goto(origin + destination, { waitUntil: 'networkidle' })
        const link = page.locator('.community-reply-composer').getByRole('link', { name: 'Sign in', exact: true })
        const href = await link.getAttribute('href')
        assert.equal(new URL(href, origin).searchParams.get('returnTo'), destination)
        await link.click(); await page.getByLabel('Username or email').fill('recovery_alice')
        await page.locator('input[name="password"]').fill('FixturePassword1!')
        await page.getByRole('button', { name: 'Sign in', exact: true }).click()
        await page.waitForURL(origin + destination); await page.getByLabel('Your comment').waitFor()
      }, null)

      await scenario(browser, `${name}: browser refresh and tab-close reminders`, async page => {
        await page.goto(origin + postPath, { waitUntil: 'networkidle' })
        await page.getByLabel('Your comment').fill('Retained after cancelling the browser reminder.')
        const reloadDialog = page.waitForEvent('dialog')
        const reload = page.reload({ waitUntil: 'domcontentloaded' }).catch(() => undefined)
        const refreshReminder = await reloadDialog
        assert.equal(refreshReminder.type(), 'beforeunload')
        await refreshReminder.dismiss(); await reload
        await checkValue(page.getByLabel('Your comment'), 'Retained after cancelling the browser reminder.')
        const closeDialog = page.waitForEvent('dialog')
        await page.close({ runBeforeUnload: true })
        const closeReminder = await closeDialog
        assert.equal(closeReminder.type(), 'beforeunload')
        await closeReminder.dismiss()
        assert.equal(page.isClosed(), false)
        await checkValue(page.getByLabel('Your comment'), 'Retained after cancelling the browser reminder.')
      })

      await scenario(browser, `${name}: map 21 pagination, stable fixed-version selection and narrow layout`, async page => {
        await page.goto(origin + '/community/forum/new', { waitUntil: 'networkidle' })
        const picker = page.getByRole('combobox', { name: 'Connect a public map (optional)', exact: true })
        assert.equal((await paperOptionValues(picker)).length, 21)
        await page.getByRole('button', { name: 'Load more maps', exact: true }).click()
        await (await paperOptions(picker)).filter({ hasText: 'Recovery stage 21 · version 1' }).waitFor()
        // Select the newly appended last option through the combobox's keyboard
        // controls; pointer auto-scrolling can close this long floating popup.
        await picker.press('End'); await picker.press('Enter')
        await checkValue(picker, `${maps[20].id}:1`)
        await page.getByLabel('Search public maps').fill('Recovery stage 1')
        await page.getByRole('button', { name: 'Search maps', exact: true }).click()
        await enabled(page.getByRole('button', { name: 'Search maps', exact: true }))
        await checkValue(picker, `${maps[20].id}:1`)
        assert.equal((await paperOptionValues(picker)).length, 3, 'Selected fixed version remains in searched results')
        await page.setViewportSize({ width: 390, height: 844 }); await paint(page)
        const size = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }))
        assert.ok(size.content <= size.width, `Map selection overflows narrow viewport: ${JSON.stringify(size)}`)
        await screenshot(page, `${name}-map-selection-390.png`)
      })

      await scenario(browser, `${name}: readable moderation evidence, later-page retry and queue refill`, async (page, state) => {
        await page.goto(origin + '/community/moderation/content', { waitUntil: 'networkidle' })
        const queue = page.getByRole('region', { name: 'Open content reports' })
        await page.getByText('Queued report 20.', { exact: true }).waitFor()
        assert.equal(await page.locator('.community-report-queue > article').count(), 20)
        for (const number of [1, 2, 3]) {
          const type = number === 1 ? 'post' : number === 2 ? 'comment' : 'review'
          await page.getByText(`Original reported ${type} text ${number}.`, { exact: true }).waitFor()
          await page.getByText(`Edited current ${type} text ${number}.`, { exact: true }).waitFor()
        }
        assert.equal(await queue.locator('pre').count(), 0, 'Moderators read content previews instead of raw JSON')
        await screenshot(page, `${name}-moderation-snapshot-current.png`, false)
        await page.getByLabel('Decision note').first().fill('Retain this decision note after a failed page read.')
        state.reportCursorFailures = 1
        await page.getByRole('button', { name: 'Load more reports', exact: true }).click()
        await page.getByRole('alert').filter({ hasText: 'Later content reports are temporarily unavailable.' }).waitFor()
        await checkValue(page.getByLabel('Decision note').first(), 'Retain this decision note after a failed page read.')
        assert.equal(await page.locator('.community-report-queue > article').count(), 20)
        await page.getByRole('button', { name: 'Retry more reports', exact: true }).click()
        await page.getByText('Queued report 21.', { exact: true }).waitFor()
        await page.getByText('Historical report: the text at report time was not saved.', { exact: true }).waitFor()
        assert.equal(await page.locator('.community-report-queue > article').count(), 21)
        // Refresh resets the visible batch; resolving the final row must refill from its existing cursor.
        await page.getByRole('button', { name: 'Refresh reports', exact: true }).click()
        await enabled(page.getByRole('button', { name: 'Refresh reports', exact: true }))
        assert.equal(await page.locator('.community-report-queue > article').count(), 20)
        for (let remaining = 20; remaining > 0; remaining--) {
          await page.getByLabel('Decision note').first().fill('Inspected and dismissed this fixture report.')
          await page.getByRole('button', { name: 'Dismiss report', exact: true }).first().click()
          if (remaining > 1) await page.waitForFunction(count => document.querySelectorAll('.community-report-queue > article').length === count, remaining - 1)
        }
        await page.getByText('Queued report 21.', { exact: true }).waitFor()
        assert.equal(await page.getByText('There are no open community content reports.', { exact: true }).count(), 0)
        await page.setViewportSize({ width: 390, height: 844 }); await paint(page)
        const width = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }))
        assert.ok(width.content <= width.viewport, `Report preview overflows narrow viewport: ${JSON.stringify(width)}`)
        await screenshot(page, `${name}-moderation-legacy-390.png`)
        await page.getByLabel('Decision note').fill('Last queued report inspected.')
        await page.getByRole('button', { name: 'Dismiss report', exact: true }).click()
        await page.getByText('There are no open community content reports.', { exact: true }).waitFor()
        assert.equal(state.reports.length, 0)
      }, admin)
    } finally { await browser.close() }
  }
  assert.ok(results.length + failures.length, 'The scenario filter must select at least one check')
  console.log(JSON.stringify({ evidence: 'Controlled HTTP fixtures in independent browser contexts; no application database writes.', scope: scenarioFilter?.source ?? 'all scenarios', checks: results, screenshots }, null, 2))
  if (failures.length) throw new AggregateError(failures, `${failures.length} Community browser scenario(s) failed.`)
} finally {
  await vite.close()
  apiServer.closeAllConnections(); await new Promise(resolve => apiServer.close(resolve))
}
