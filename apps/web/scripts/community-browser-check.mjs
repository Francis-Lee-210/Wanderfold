import { selectPaperOption } from './paper-select-helper.mjs'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { loadLocalEnvironment, readConfig } from '../../api/dist/config.js'
import { buildApp } from '../../api/dist/app.js'
import { createServices } from '../../api/dist/services.js'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = join(root, 'apps/web')
const evidence = process.env.ISSUE106_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-03-issue106')
const apiPort = process.env.ISSUE106_API_PORT ?? '3036'
const webPort = process.env.ISSUE106_WEB_PORT ?? '5196'
const run = randomUUID()
const startedAt = new Date()
const createdUsers = []
const syntheticUsers = []
const administrators = new Set()
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-issue106-'))
let vite
let app
let services

loadLocalEnvironment()
const databaseUrl = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(databaseUrl.protocol, 'postgresql:')
assert.equal(databaseUrl.hostname, '127.0.0.1')
assert.equal(databaseUrl.pathname, '/swaybound_test', 'Use only the dedicated loopback test database')
const authUrl = `http://127.0.0.1:${apiPort}`
const webOrigin = `http://127.0.0.1:${webPort}`
const config = readConfig({
  ...process.env,
  DATABASE_URL: databaseUrl.href,
  PORT: apiPort,
  BETTER_AUTH_URL: authUrl,
  WEB_ORIGIN: webOrigin,
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  LOCAL_MAIL_DIRECTORY: mailDirectory,
  ADMIN_USER_IDS: '',
})
services = createServices({ ...config, adminUserIds: administrators })
app = buildApp({}, services)

async function request(client, path, body, method = body === undefined ? 'GET' : 'POST', expected = 200) {
  const response = await fetch(new URL(path, authUrl), {
    method,
    redirect: 'manual',
    headers: {
      origin: webOrigin,
      'content-type': 'application/json',
      ...(client?.cookie ? { cookie: client.cookie, 'x-swaybound-account': client.id } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  if (response.status !== expected) throw new Error(`${method} ${path}: expected ${expected}, received ${response.status}: ${await response.text()}`)
  return response
}

async function register(name) {
  const email = `issue106-${name}-${run}@swaybound.test`
  const password = `Ab1!${randomBytes(24).toString('base64url')}`
  const signup = await request(null, '/api/auth/sign-up/email', { name, email, password })
  const client = { id: (await signup.json()).user.id, email, password, cookie: '' }
  createdUsers.push(client.id)
  await services.mail.flush()
  const mail = (await services.mail.list()).find(item => item.to === email)
  assert.ok(mail, `${name}: the local verification mail was captured`)
  const verified = await fetch(mail.url, { redirect: 'manual' })
  assert.ok([200, 302].includes(verified.status), `${name}: the account was verified`)
  const login = await request(null, '/api/auth/sign-in/email', { email, password })
  client.cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  return client
}

async function signIn(page, client) {
  await openPage(page, webOrigin)
  await page.getByLabel('Username or email').fill(client.email)
  await page.locator('input[name="password"]').fill(client.password)
  await page.getByRole('button', { name: /Sign in/ }).click()
  await page.getByRole('link', { name: 'Home', exact: true }).waitFor()
  await page.getByRole('link', { name: 'My stages', exact: true }).click()
  await page.getByRole('button', { name: /Create stage/ }).waitFor({ timeout: 10000 })
}

async function restoreSession(page, client, role = 'Author') {
  await useSession(page, client)
  await openPage(page, `${webOrigin}/projects`)
  await page.getByText(`${client.email} · Verified email · Signed in · ${role}`).waitFor()
}

async function openPage(page, url) {
  // A heading can appear before account-scoped follow-up reads finish. Keep
  // deliberate document navigation from racing those reads in the old page.
  if (page.url() !== 'about:blank') await page.waitForLoadState('networkidle')
  await page.goto(url, { waitUntil: 'networkidle' })
}

async function useSession(page, client) {
  const cookies = client.cookie.split(/;\s*/).map(cookie => {
    const separator = cookie.indexOf('=')
    return { name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: webOrigin, httpOnly: true, sameSite: 'Lax' }
  })
  await page.context().clearCookies()
  await page.context().addCookies(cookies)
}

async function switchCommunitySession(page, client) {
  await page.waitForLoadState('networkidle')
  const pathname = new URL(page.url()).pathname
  const post = pathname.match(/^\/community\/forum\/posts\/([^/]+)$/)
  const followupPath = post ? `/api/v1/community/forum/posts/${post[1]}/comments/mine`
    : pathname === '/community/forum/new' ? '/api/v1/community/publications' : null
  assert.ok(followupPath, 'Account-switch acceptance must identify the remounted page read')
  const followup = page.waitForResponse(value => new URL(value.url()).pathname === followupPath
    && value.request().headers()['x-swaybound-account'] === client.id && value.status() === 200)
  await useSession(page, client)
  const response = page.waitForResponse(value => value.url() === `${authUrl}/api/v1/me` && value.status() === 200)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await (await response).finished()
  // A /me response precedes React's remount and chained post/comments reads;
  // networkidle alone can observe the gap before those requests begin. Await
  // the new account's actual final read before changing cookies or navigating.
  await (await followup).finished()
  await page.waitForLoadState('networkidle')
}

async function makeApprovedMap(owner, moderator, name, document) {
  await services.publishing.saveProfile(owner.id, { expectedRevision: 0, displayName: `${name} map author`, bio: 'A disposable Issue 106 browser fixture.' })
  const draft = await services.drafts.create(owner.id, randomUUID(), document)
  const pending = await services.publishing.submit(owner.id, draft.draft.id, {
    requestId: randomUUID(), expectedRevision: 1, description: 'A fixed approved map for community acceptance checks.', difficulty: 'gentle',
  })
  const approved = await services.publishing.decide(moderator.id, pending.submission.id, { decision: 'approved', reason: 'Reviewed this disposable community fixture.' })
  assert.equal(approved.submission.status, 'approved')
  return { publicationId: pending.publication.id, draftId: draft.draft.id, versionId: approved.submission.id, title: approved.submission.snapshot.title }
}

async function addFixtureReviewer(name) {
  const now = new Date()
  const id = randomUUID()
  const user = await services.database.user.create({ data: {
    id, name, email: `${randomBytes(32).toString('hex')}@identity.swaybound.invalid`, username: `fixture-${id.replaceAll('-', '').slice(0, 20)}`,
    emailEnabled: false, emailVerified: false, createdAt: now, updatedAt: now,
  } })
  syntheticUsers.push(user.id)
  return user
}

async function noHorizontalOverflow(page, browserName, route, width) {
  await page.setViewportSize({ width, height: 900 })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  assert.ok(scrollWidth <= width, `${browserName} ${route} at ${width}px has horizontal overflow (${scrollWidth}px)`)
}

async function journey(browserType, browserName, document) {
  const owner = await register(`${browserName}-map-owner`)
  const moderator = await register(`${browserName}-moderator`)
  const member = await register(`${browserName}-member`)
  const reporter = await register(`${browserName}-reporter`)
  administrators.add(moderator.id)

  const map = await makeApprovedMap(owner, moderator, browserName, document)
  await request(owner, `/api/v1/community/publications/${map.publicationId}/vote`, { voted: true }, 'PUT', 403)
  await request(owner, `/api/v1/community/publications/${map.publicationId}/versions/1/my-review`, { expectedRevision: 0, rating: 5, body: 'Authors cannot review their own map.' }, 'PUT', 403)

  const reviewerUsers = [reporter, await addFixtureReviewer(`${browserName} reviewer one`), await addFixtureReviewer(`${browserName} reviewer two`), await addFixtureReviewer(`${browserName} reviewer three`)]
  for (const [index, reviewer] of reviewerUsers.entries()) {
    const rating = [4, 3, 3, 4][index]
    if (reviewer.id === reporter.id) {
      await request(reviewer, `/api/v1/community/publications/${map.publicationId}/versions/1/my-review`, { expectedRevision: 0, rating, body: `Fixed version review ${index + 1}.` }, 'PUT')
    } else {
      await services.community.saveReview(reviewer.id, map.publicationId, 1, { expectedRevision: 0, rating, body: `Fixed version review ${index + 1}.` })
    }
  }
  const rankingBeforeBrowserReview = await (await request(null, `/api/v1/community/rankings?sort=rating`)).json()
  const initialRank = rankingBeforeBrowserReview.items.find(item => item.id === map.publicationId)
  assert.equal(initialRank, undefined, 'Rating rankings require at least five reviews')

  const browser = await browserType.launch({ headless: true })
  const memberContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const reporterContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const moderatorContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const guestContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const memberPage = await memberContext.newPage()
  const reporterPage = await reporterContext.newPage()
  const moderatorPage = await moderatorContext.newPage()
  const guestPage = await guestContext.newPage()
  const errors = []
  for (const page of [memberPage, reporterPage, moderatorPage, guestPage]) page.on('pageerror', error => errors.push(`${browserName} ${new URL(page.url()).pathname}: ${error.message}`))
  let postId
  try {
    await signIn(memberPage, member)
    await openPage(memberPage, `${webOrigin}/community/forum/new`)
    const postTitle = memberPage.getByLabel('Post title')
    await postTitle.waitFor()
    for (let tabs = 0; tabs < 24 && !await postTitle.evaluate(element => element === document.activeElement); tabs++) await memberPage.keyboard.press('Tab')
    assert.equal(await postTitle.evaluate(element => element === document.activeElement), true, 'Keyboard Tab reaches the labeled post title input')
    await memberPage.keyboard.type(`${browserName} community map discussion`)
    assert.equal(await postTitle.inputValue(), `${browserName} community map discussion`, 'The focused title accepts keyboard input')
    await memberPage.getByLabel('Post', { exact: true }).fill('A player post linked to a fixed approved map version.')
    await selectPaperOption(memberPage.getByRole('combobox', { name: 'Connect a public map (optional)', exact: true }), { label: `${map.title} · version 1` })
    await memberPage.getByRole('button', { name: 'Publish post' }).click()
    await memberPage.getByRole('heading', { name: 'Your post is live.' }).waitFor()
    await memberPage.getByRole('link', { name: 'View post ↗' }).click()
    await memberPage.getByRole('heading', { name: `${browserName} community map discussion` }).waitFor()
    postId = new URL(memberPage.url()).pathname.split('/').at(-1)
    await memberPage.getByRole('link', { name: `Open ${map.title} · version 1 ↗` }).waitFor()

    await memberPage.getByLabel('Your comment').fill('The folded bridge is easier to cross from the western path.')
    await memberPage.getByRole('button', { name: 'Post reply' }).click()
    await memberPage.getByText('Your floor has been posted.').waitFor()
    await memberPage.locator('#floor-1').getByText('The folded bridge is easier to cross from the western path.').waitFor()
    await memberPage.locator('#floor-1').getByRole('button', { name: 'Reply to this floor' }).click()
    await memberPage.getByLabel('Your comment').fill('I found that path too; the bridge lines up from there.')
    await memberPage.getByRole('button', { name: 'Post reply' }).click()
    await memberPage.locator('#floor-2').getByRole('link', { name: '#1 · Community member' }).waitFor()
    memberPage.once('dialog', dialog => dialog.accept())
    await memberPage.locator('#floor-2').getByRole('button', { name: 'Delete' }).click()
    await memberPage.locator('#floor-2').getByText('This floor was deleted. Its number remains in place.').waitFor()

    const concurrent = await Promise.all(Array.from({ length: 3 }, (_, index) => request(member,
      `/api/v1/community/forum/posts/${postId}/comments`, { requestId: randomUUID(), body: `Concurrent floor ${index + 1}.`, replyToCommentId: null }, 'POST', 201)))
    const concurrentFloors = concurrent.map(async response => (await response.json()).comment.floorNumber)
    assert.deepEqual((await Promise.all(concurrentFloors)).sort((a, b) => a - b), [3, 4, 5])
    const retryBody = { requestId: randomUUID(), body: 'This floor request is safe to retry.', replyToCommentId: null }
    const firstAttempt = await request(member, `/api/v1/community/forum/posts/${postId}/comments`, retryBody, 'POST', 201)
    const retry = await request(member, `/api/v1/community/forum/posts/${postId}/comments`, retryBody, 'POST', 200)
    const firstAttemptValue = await firstAttempt.json()
    const retryValue = await retry.json()
    assert.equal(firstAttemptValue.comment.floorNumber, retryValue.comment.floorNumber)
    assert.equal(retryValue.created, false)
    await request(member, `/api/v1/community/forum/posts/${postId}/comments`, { ...retryBody, body: 'Different content under the same request ID.' }, 'POST', 409)
    const firstPage = await (await request(null, `/api/v1/community/forum/posts/${postId}/comments?limit=2`)).json()
    assert.equal(firstPage.nextCursor, '2')
    assert.equal(firstPage.items[1].deleted, true)
    const continued = await (await request(null, `/api/v1/community/forum/posts/${postId}/comments?limit=2&cursor=${firstPage.nextCursor}`)).json()
    assert.deepEqual(continued.items.map(item => item.floorNumber), [3, 4], 'Returned floor cursors continue without renumbering deleted floors')

    await memberPage.waitForLoadState('networkidle')
    await memberPage.reload({ waitUntil: 'networkidle' })
    const editableFloor = memberPage.locator('#floor-3')
    await editableFloor.getByRole('button', { name: 'Edit', exact: true }).click()
    const floorEdit = memberPage.getByLabel('Edit floor #3')
    await floorEdit.waitFor()
    assert.equal(await floorEdit.evaluate(element => element === document.activeElement), true, 'Edit reveals and focuses the floor editor')
    const floorEditForm = memberPage.locator('form').filter({ has: floorEdit })
    const editBody = `${browserName} retained floor edit after a failed connection.`
    await floorEdit.fill(editBody)
    const commentUrl = `${authUrl}/api/v1/community/forum/comments/${continued.items[0].id}`
    let failEdit = true
    await memberPage.route(commentUrl, async route => {
      if (route.request().method() === 'PATCH' && failEdit) {
        failEdit = false
        await route.abort('failed')
      } else await route.continue()
    })
    await floorEditForm.getByRole('button', { name: 'Save floor edit' }).click()
    await floorEditForm.getByRole('alert').waitFor()
    assert.equal(await floorEdit.inputValue(), editBody, 'A failed floor edit retains its text')
    const stillSaved = await (await request(null, `/api/v1/community/forum/posts/${postId}/comments?afterFloor=2&limit=1`)).json()
    assert.equal(stillSaved.items[0].body, continued.items[0].body, 'The failed connection did not write the edit')
    await floorEditForm.getByRole('button', { name: 'Retry floor edit' }).click()
    await floorEdit.waitFor({ state: 'detached' })
    await editableFloor.getByText(editBody, { exact: true }).waitFor()
    await memberPage.unroute(commentUrl)

    await restoreSession(reporterPage, reporter)
    await openPage(reporterPage, `${webOrigin}/community/forum/posts/${postId}`)
    await reporterPage.locator('#floor-1').getByRole('button', { name: 'Report' }).click()
    await reporterPage.locator('#floor-1').getByLabel('Details').fill('Please review this comment for the community guidelines.')
    await reporterPage.locator('#floor-1').getByRole('button', { name: 'Send report' }).click()
    await reporterPage.getByText('Thanks. A moderator will review this report.').waitFor()

    await restoreSession(moderatorPage, moderator, 'Administrator')
    await openPage(moderatorPage, `${webOrigin}/community/moderation/content`)
    await moderatorPage.getByRole('heading', { name: 'Content reports.' }).waitFor()
    const reportCard = moderatorPage.locator('.community-report-queue article').filter({ hasText: 'COMMENT' }).first()
    await reportCard.getByLabel('Decision note').fill('Reviewed and hidden under the community conduct rules.')
    await reportCard.getByRole('button', { name: 'Hide content and resolve' }).click()
    await reportCard.waitFor({ state: 'detached' })
    await openPage(reporterPage, `${webOrigin}/community/forum/posts/${postId}`)
    await reporterPage.locator('#floor-1').getByText('This floor was hidden by a moderator. Its number remains in place.').waitFor()
    const publicFloors = await (await request(null, `/api/v1/community/forum/posts/${postId}/comments`)).json()
    assert.equal(publicFloors.items.find(item => item.floorNumber === 1).body, '', 'Hidden comment text must not be returned publicly')
    assert.equal(publicFloors.items.find(item => item.floorNumber === 1).hidden, true)

    await openPage(memberPage, `${webOrigin}/community/forum/posts/${postId}/edit`)
    await memberPage.getByText('The map link stays with this post.').waitFor()
    await memberPage.getByLabel('Post title').fill(`${browserName} edited map discussion`)
    await memberPage.locator('.community-post-editor textarea').fill('The discussion title and body were edited with an expected revision.')
    await memberPage.getByRole('button', { name: 'Save changes' }).click()
    await memberPage.getByRole('heading', { name: 'Your post is live.' }).waitFor()
    await memberPage.getByRole('link', { name: 'View post ↗' }).click()
    await memberPage.getByRole('heading', { name: `${browserName} edited map discussion` }).waitFor()

    await memberPage.getByLabel('Your comment').fill(`${browserName} private unsent reply`)
    await switchCommunitySession(memberPage, reporter)
    await memberPage.waitForFunction(() => document.querySelector('.community-reply-composer textarea')?.value === '')
    assert.equal(await memberPage.getByLabel('Your comment').inputValue(), '', 'An account switch discards the previous account’s reply draft')
    await switchCommunitySession(memberPage, member)

    await openPage(memberPage, `${webOrigin}/community/forum/new`)
    await memberPage.getByLabel('Post title').fill(`${browserName} private unfinished post`)
    await memberPage.getByLabel('Post', { exact: true }).fill('Private draft content must not transfer to the next account.')
    await switchCommunitySession(memberPage, reporter)
    await memberPage.waitForFunction(() => document.querySelector('.community-post-editor textarea')?.value === '')
    assert.equal(await memberPage.getByLabel('Post title').inputValue(), '', 'An account switch discards the previous account’s post title')
    assert.equal(await memberPage.getByLabel('Post', { exact: true }).inputValue(), '', 'An account switch discards the previous account’s post body')
    await switchCommunitySession(memberPage, member)

    const expiredDraft = `${browserName} private draft before session expiry`
    await memberPage.getByLabel('Post title').fill(expiredDraft)
    await memberPage.getByLabel('Post', { exact: true }).fill('An expired session must remove this unfinished private post.')
    await memberContext.clearCookies()
    const expiredAccount = memberPage.waitForResponse(value => value.url() === `${authUrl}/api/v1/me` && value.status() === 401)
    await memberPage.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expiredAccount
    await memberPage.getByRole('heading', { name: 'Open your author’s desk.' }).waitFor()
    assert.equal(await memberPage.locator('.community-post-editor').count(), 0, 'An expired session removes the private post editor')
    assert.equal((await memberPage.content()).includes(expiredDraft), false, 'The expired account’s private draft is absent from the page')
    await switchCommunitySession(memberPage, member)
    assert.equal(await memberPage.getByLabel('Post title').inputValue(), '', 'Restoring the same account does not restore an expired private title')
    assert.equal(await memberPage.getByLabel('Post', { exact: true }).inputValue(), '', 'Restoring the same account does not restore an expired private body')

    await openPage(memberPage, `${webOrigin}/community/stages/${map.publicationId}/versions/1`)
    await memberPage.getByRole('heading', { name: map.title }).waitFor()
    const vote = memberPage.getByRole('button', { name: 'Recommend this map' })
    await vote.click()
    await memberPage.getByRole('button', { name: 'Withdraw recommendation' }).waitFor()
    assert.equal(await memberPage.getByRole('button', { name: 'Withdraw recommendation' }).getAttribute('aria-pressed'), 'true')
    await request(member, `/api/v1/community/publications/${map.publicationId}/vote`, { voted: true }, 'PUT')
    const feedback = await (await request(null, `/api/v1/community/publications/${map.publicationId}/feedback`)).json()
    assert.equal(feedback.voteCount, 1, 'A repeated vote must remain one publication vote')

    await selectPaperOption(memberPage.getByRole('combobox', { name: 'Rating', exact: true }), '5')
    await memberPage.getByRole('textbox', { name: 'Review', exact: true }).fill('A thoughtful route with a satisfying final fold.')
    await memberPage.getByRole('button', { name: 'Publish review' }).click()
    await memberPage.getByText('Your player review has been saved.').waitFor()
    const reviewPath = `/api/v1/community/publications/${map.publicationId}/versions/1/my-review`
    await request(member, reviewPath, { expectedRevision: 0, rating: 4, body: 'Stale review revision.' }, 'PUT', 409)
    const ratings = await (await request(null, '/api/v1/community/rankings?sort=rating')).json()
    const rank = ratings.items.find(item => item.id === map.publicationId)
    assert.equal(rank.reviewCount, 5)
    assert.equal(rank.rankingScore, 3.4, 'The disclosed 3-star prior with five prior reviews is applied')
    assert.equal(ratings.formula, 'rating-v1')

    await memberPage.getByRole('button', { name: 'Withdraw recommendation' }).click()
    await memberPage.getByRole('button', { name: 'Recommend this map', exact: true }).waitFor()
    assert.equal((await (await request(null, `/api/v1/community/publications/${map.publicationId}/feedback`)).json()).voteCount, 0, 'Withdrawing the vote updates persisted totals')
    await memberPage.getByRole('button', { name: 'Recommend this map', exact: true }).click()
    await memberPage.getByRole('button', { name: 'Withdraw recommendation' }).waitFor()
    assert.equal((await (await request(null, `/api/v1/community/publications/${map.publicationId}/feedback`)).json()).voteCount, 1, 'Recommending again restores one persisted vote')

    await selectPaperOption(memberPage.getByRole('combobox', { name: 'Rating', exact: true }), '4')
    await memberPage.getByRole('textbox', { name: 'Review', exact: true }).fill('Updated after playing the route again.')
    await memberPage.getByRole('button', { name: 'Update review' }).click()
    await memberPage.getByText('Your player review has been saved.').waitFor()
    const updatedReview = await (await request(member, reviewPath)).json()
    assert.equal(updatedReview.reviewCount, 5, 'Updating a review does not add another reviewer')
    assert.equal(updatedReview.myReview.rating, 4)
    assert.equal(updatedReview.myReview.body, 'Updated after playing the route again.')
    const updatedRankings = await (await request(null, '/api/v1/community/rankings?sort=rating')).json()
    assert.equal(updatedRankings.items.find(item => item.id === map.publicationId)?.rankingScore, 3.3, 'Rankings use the updated player rating')

    await memberPage.getByRole('button', { name: 'Remove review' }).click()
    await memberPage.getByText('Your player review has been removed.').waitFor()
    assert.equal((await (await request(null, `/api/v1/community/publications/${map.publicationId}/feedback`)).json()).reviewCount, 4, 'Removing a review lowers the persisted review count')
    const removedRankings = await (await request(null, '/api/v1/community/rankings?sort=rating')).json()
    assert.equal(removedRankings.items.some(item => item.id === map.publicationId), false, 'Maps below five reviews leave the rating leaderboard')

    await selectPaperOption(memberPage.getByRole('combobox', { name: 'Rating', exact: true }), '5')
    await memberPage.getByRole('textbox', { name: 'Review', exact: true }).fill('A thoughtful route with a satisfying final fold.')
    await memberPage.getByRole('button', { name: 'Publish review' }).click()
    await memberPage.getByText('Your player review has been saved.').waitFor()
    const restoredRankings = await (await request(null, '/api/v1/community/rankings?sort=rating')).json()
    const restoredRank = restoredRankings.items.find(item => item.id === map.publicationId)
    assert.equal(restoredRank.reviewCount, 5)
    assert.equal(restoredRank.rankingScore, 3.4, 'Republishing the player review restores ranking eligibility and its original score')

    await openPage(guestPage, `${webOrigin}/community/stages/${map.publicationId}/versions/1`)
    await guestPage.locator('.community-player-reviews h3').filter({ hasText: '5 player reviews' }).waitFor()
    await guestPage.getByText('A thoughtful route with a satisfying final fold.').waitFor()
    assert.equal(await guestPage.locator('.community-review-form').count(), 0, 'Visitors can read reviews without receiving an editable private review form')
    await guestPage.getByRole('link', { name: 'Sign in to write a player review ↗' }).waitFor()
    await guestPage.screenshot({ path: join(evidence, `${browserName}-guest-feedback.png`), fullPage: true })

    await openPage(memberPage, `${webOrigin}/community/rankings?sort=rating`)
    await memberPage.getByRole('heading', { name: 'Find a stage to play.' }).waitFor()
    await memberPage.getByRole('link', { name: map.title }).waitFor()
    await memberPage.getByText('neutral 3-star prior', { exact: false }).waitFor()

    const screenshots = [
      ['forum', `${webOrigin}/community/forum`, memberPage, `${browserName}-forum.png`, `${browserName} edited map discussion`],
      ['post', `${webOrigin}/community/forum/posts/${postId}`, memberPage, `${browserName}-forum-floors.png`, 'Floors · 4 replies'],
      ['map', `${webOrigin}/community/stages/${map.publicationId}/versions/1`, memberPage, `${browserName}-map-feedback.png`, map.title],
      ['rankings', `${webOrigin}/community/rankings?sort=rating`, memberPage, `${browserName}-map-rankings.png`, 'Find a stage to play.'],
    ]
    for (const [routeName, url, page, file, expected] of screenshots) {
      await openPage(page, url)
      await page.getByText(expected, { exact: false }).first().waitFor()
      if (routeName === 'forum') {
        const writePost = page.getByRole('link', { name: 'Write a post' })
        assert.equal(await writePost.evaluate(element => getComputedStyle(element).color), 'rgb(240, 230, 210)', 'The primary forum action keeps the paper-theme foreground color.')
      }
      for (const width of [360, 390, 768, 1280]) {
        await noHorizontalOverflow(page, browserName, routeName, width)
        if (routeName === 'post' && width === 390) await page.screenshot({ path: join(evidence, `${browserName}-forum-floors-390.png`), fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.screenshot({ path: join(evidence, file), fullPage: true })
    }

    const nextDraft = await services.drafts.get(owner.id, map.draftId)
    const changedDocument = { ...nextDraft.document, title: `${browserName} second approved version` }
    await services.drafts.save(owner.id, nextDraft.id, nextDraft.revision, changedDocument)
    const nextVersion = await services.publishing.submit(owner.id, nextDraft.id, { requestId: randomUUID(), expectedRevision: nextDraft.revision + 1, description: 'A newer fixed version for feedback isolation checks.', difficulty: 'gentle' })
    await services.publishing.decide(moderator.id, nextVersion.submission.id, { decision: 'approved', reason: 'Reviewed the second disposable version.' })
    const oldReviews = await services.community.reviews(map.publicationId, 1, {}, member.id)
    const newReviews = await services.community.reviews(map.publicationId, 2, {}, member.id)
    assert.equal(oldReviews.reviewCount, 5)
    assert.equal(oldReviews.current, false)
    assert.equal(newReviews.reviewCount, 0)
    assert.equal(newReviews.myReview, null)
    assert.deepEqual(errors, [], `${browserName}: browser errors`)

    console.log(`${browserName}: real PostgreSQL, authenticated forum floors/replies, retry and concurrency, moderation privacy, publication votes, fixed-version reviews, ranking threshold/formula and responsive Chromium/WebKit journeys passed`)
    return { browser: browserName, postId, publicationId: map.publicationId, reviewCountAtRanking: 5, rankingScore: 3.4, guestFeedbackVisible: true, numericFloorCursorContinued: true, accountSwitchClearsPostAndReply: true, expiredSessionClearsPost: true, keyboardTitleEntry: true, voteWithdrawalAndRestore: true, reviewUpdateRemovalAndRepublish: true, failedFloorEditRetainedAndRetried: true, narrowViewportScreenshot: `${browserName}-forum-floors-390.png`, browserErrors: errors.length }
  } finally {
    await memberContext.close(); await reporterContext.close(); await moderatorContext.close(); await guestContext.close(); await browser.close()
    administrators.delete(moderator.id)
  }
}

try {
  await mkdir(evidence, { recursive: true })
  await app.listen({ host: config.host, port: config.port })
  vite = await createServer({
    root: webRoot,
    logLevel: 'error',
    define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(authUrl) },
    server: { host: '127.0.0.1', port: Number(webPort), strictPort: true },
  })
  await vite.listen()
  const document = retainedFixtureDocument(JSON.parse(await readFile(join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json'), 'utf8')))
  const results = []
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]]) {
    // The real authentication counter permits five sign-ins/registrations per
    // minute. Keep its normal window instead of clearing unrelated rate rows.
    if (results.length) await new Promise(resolve => setTimeout(resolve, 61000))
    results.push(await journey(browserType, name, document))
  }
  await writeFile(join(evidence, 'acceptance.json'), JSON.stringify({ status: 'passed', generatedAt: new Date().toISOString(), scope: 'Real local Fastify API and dedicated PostgreSQL swaybound_test; authenticated browser journeys; no production service used.', results }, null, 2) + '\n')
} finally {
  await vite?.close()
  if (services) {
    try {
      await services.database.forumPost.deleteMany({ where: { authorUserId: { in: createdUsers } } })
      await services.database.draft.deleteMany({ where: { ownerId: { in: createdUsers } } })
      await services.database.communityRankingSnapshot.deleteMany({ where: { createdAt: { gte: startedAt } } })
      await services.database.user.deleteMany({ where: { id: { in: [...createdUsers, ...syntheticUsers] } } })
    } finally {
      await app?.close()
      await rm(mailDirectory, { recursive: true, force: true })
    }
  }
}
