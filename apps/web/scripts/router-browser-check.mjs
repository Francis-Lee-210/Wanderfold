// Navigation acceptance uses fictional API fixtures, not live authentication/DB evidence.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { retainedFixtureDocument, includedByAppearance } from './retained-browser-fixture.mjs'
import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'

const evidence = process.env.EVIDENCE_DIR ?? '/tmp/swaybound-router-evidence'
const root = fileURLToPath(new URL('..', import.meta.url))
const authorId = '792d3b52-dea7-403b-bb87-3e79166cefe1'
const publicationId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const versionId = '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c'
const document = retainedFixtureDocument(createLevelV2('Router fixed stage'))
const profile = { id: authorId, displayName: 'Router author', bio: 'Public profile fixture' }
const version = { id: versionId, number: 1, description: 'An immutable stage fixture.', difficulty: 'gentle', sources: [], approvedAt: '2026-10-03T00:00:00.000Z', snapshot: { id: versionId, title: document.title, contentHash: await canonicalHash(document), schemaVersion: 2, rulesVersion: document.rulesVersion, assetPackId: document.assetPackId } }
const publication = { id: publicationId, author: profile, version }
await mkdir(evidence, { recursive: true })
const apiOrigin = 'http://127.0.0.1:3000'
const server = await createServer({ root, logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const [name, engine] of [['Chromium', chromium], ['WebKit', webkit]]) {
    const browser = await engine.launch({ headless: true })
    try {
      let signedIn = true
      let signOutResponse = null
      const errors = [], documents = [], requests = []
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      page.on('pageerror', error => errors.push(error.message))
      page.on('request', request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents.push(request.url()) })
      await page.route(apiOrigin + '/**', async route => {
        const request = route.request(), url = new URL(request.url()), path = url.pathname
        const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS', 'access-control-allow-private-network': 'true' }
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
        requests.push(`${request.method()} ${path}`)
        let value, status = 200
        if (path === '/api/v1/me') { status = signedIn ? 200 : 401; value = signedIn ? { id: authorId, name: 'Router account', username: 'router_author', email: null, emailVerified: false, role: 'author' } : { code: 'UNAUTHORIZED', message: 'Sign in' } }
        else if (path === '/api/auth/sign-in/identity' && request.method() === 'POST') { signedIn = true; value = {} }
        else if (path === '/api/auth/sign-out') {
          const succeed = signOutResponse ? await signOutResponse : true
          if (succeed) { signedIn = false; value = {} }
          else { status = 503; value = { code: 'UNAVAILABLE', message: 'Sign-out connection failed' } }
        }
        else if (path === '/api/v1/drafts') value = { drafts: [], nextCursor: null }
        else if (path === '/api/v1/author-profile') value = { profile: { ...profile, revision: 1 } }
        else if (path === '/api/v1/author/publications' || path === '/api/v1/community/my-reports') value = { items: [], nextCursor: null }
        else if (path === '/api/v1/community/publications') value = { items: includedByAppearance(url, document) ? [publication] : [], nextCursor: null }
        else if ([`/api/v1/community/publications/${publicationId}/feedback`, `/api/v1/community/publications/${publicationId}/my-feedback`].includes(path)) {
          const privateRead = path.endsWith('/my-feedback')
          if (privateRead && !signedIn) { status = 401; value = { code: 'UNAUTHENTICATED', message: 'Sign in to continue' } }
          else value = { publicationId, currentVersionId: versionId, voteCount: 0, voted: false, reviewCount: 0, averageRating: null, canVote: !privateRead, canReview: !privateRead }
        }
        else if ([`/api/v1/community/publications/${publicationId}/versions/1/player-reviews`, `/api/v1/community/publications/${publicationId}/versions/1/my-review`].includes(path)) {
          const privateRead = path.endsWith('/my-review')
          if (privateRead && !signedIn) { status = 401; value = { code: 'UNAUTHENTICATED', message: 'Sign in to continue' } }
          else value = { publicationId, version: 1, current: true, averageRating: null, reviewCount: 0, items: [], nextCursor: null, ...(privateRead ? { canReview: false, myReview: null } : {}) }
        }
        else if (path === `/api/v1/community/authors/${authorId}`) value = { author: profile }
        else if (path === `/api/v1/community/publications/${publicationId}/versions`) value = { items: includedByAppearance(url, document) ? [version] : [], nextCursor: null }
        else if (path === `/api/v1/community/publications/${publicationId}/versions/1`) value = { ...publication, document }
        else { status = 404; value = { code: 'NOT_FOUND', message: path } }
        await route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(value) })
      })
      await page.goto(origin + '/projects')
      await page.getByRole('button', { name: 'Create stage', exact: true }).waitFor()
      await page.getByRole('link', { name: 'Account settings' }).click()
      await page.getByRole('heading', { name: 'Account settings' }).waitFor()
      await page.getByRole('link', { name: 'Community', exact: true }).click()
      try { await page.getByRole('heading', { name: document.title }).waitFor({ timeout: 10000 }) } catch { throw new Error(`${name}: ${await page.locator('body').innerText()}. Requests: ${requests.join(', ')}`) }
      await page.getByRole('link', { name: 'Author’s desk' }).click()
      await page.getByLabel('About your stages').waitFor()
      assert.equal(await page.getByLabel('About your stages').inputValue(), profile.bio)
      await page.getByRole('link', { name: 'Community', exact: true }).click()
      await page.getByRole('link', { name: profile.displayName, exact: true }).click()
      await page.getByRole('heading', { name: profile.displayName }).waitFor()
      await page.screenshot({ path: `${evidence}/${name.toLowerCase()}-public-profile.png`, fullPage: true })
      await page.getByRole('searchbox', { name: 'Search stages' }).fill('first')
      await page.getByRole('searchbox', { name: 'Search stages' }).evaluate(node => { window.__previousFilter = node })
      await page.getByRole('button', { name: 'Find stages' }).click()
      await page.waitForFunction(() => !window.__previousFilter.isConnected)
      await page.waitForURL(`**/community/authors/${authorId}?q=first`)
      await page.getByRole('heading', { name: profile.displayName }).waitFor()
      await page.getByRole('searchbox', { name: 'Search stages' }).fill('second')
      await page.getByRole('searchbox', { name: 'Search stages' }).evaluate(node => { window.__previousFilter = node })
      await page.getByRole('button', { name: 'Find stages' }).click()
      await page.waitForFunction(() => !window.__previousFilter.isConnected)
      await page.waitForURL(`**/community/authors/${authorId}?q=second`)
      await page.getByRole('heading', { name: profile.displayName }).waitFor()
      await page.goBack()
      await page.waitForFunction(() => document.querySelector('input[type="search"]')?.value === 'first')
      await page.goForward()
      await page.waitForFunction(() => document.querySelector('input[type="search"]')?.value === 'second')
      await page.getByRole('link', { name: document.title, exact: true }).click()
      await page.getByRole('heading', { name: document.title, exact: true }).waitFor()
      await page.getByRole('link', { name: 'Learn', exact: true }).click()
      await page.getByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1, exact: true }).waitFor()
      await page.getByRole('link', { name: 'Meet the traveller: movement and jump' }).click()
      await page.getByRole('heading', { name: 'Meet the traveller: movement and jump' }).waitFor()
      await page.getByRole('link', { name: 'Map size and the grid' }).click()
      await page.getByRole('heading', { name: 'Map size and the grid' }).waitFor()
      await page.goBack()
      await page.getByRole('heading', { name: 'Meet the traveller: movement and jump' }).waitFor()
      await page.goForward()
      await page.getByRole('heading', { name: 'Map size and the grid' }).waitFor()
      await page.getByRole('link', { name: 'Community', exact: true }).click()
      try { await page.getByRole('heading', { name: document.title }).waitFor({ timeout: 10000 }) } catch { throw new Error(`${name}: ${await page.locator('body').innerText()}. Requests: ${requests.join(', ')}`) }
      const initialSignOut = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/sign-out' && response.request().method() === 'POST')
      await page.getByRole('button', { name: 'Sign out' }).click()
      const initialSignOutResponse = await initialSignOut
      assert.equal(initialSignOutResponse.status(), 200)
      assert.equal(await initialSignOutResponse.finished(), null)
      // The shared header hides account actions immediately on invalidation.
      // Wait for completed sign-out before restoring the next fixture account.
      await page.getByRole('status').filter({ hasText: 'Signing out…' }).waitFor({ state: 'hidden' })
      await page.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: 'Sign in', exact: true }).getAttribute('href'), '/?returnTo=%2Fcommunity')
      assert.equal(await page.getByRole('link', { name: 'Author’s desk' }).count(), 0)
      assert.equal(documents.length, 1, 'All ordinary cross-page, filter and hash navigation stays in the same document')
      await page.screenshot({ path: `${evidence}/${name.toLowerCase()}-community.png`, fullPage: true })
      await page.getByRole('link', { name: 'Sign in', exact: true }).click()
      await page.getByLabel('Username or email').fill('router_author')
      await page.locator('input[name="password"]').fill('RouterFixturePassword1!')
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.waitForURL(origin + '/community')
      await page.getByRole('button', { name: 'Sign out' }).waitFor()
      await page.getByRole('heading', { name: document.title }).waitFor()
      assert.equal(documents.length, 1, 'Sign-in returns to Community without a document navigation')
      // Hold the real fetch response across client navigation; no sleeps or
      // replacement navigation implementation are used to trigger this race.
      for (const scenario of ['stay', 'leave', 'fail', 'leave-fail']) {
        // Sign-out mounts anonymous feedback readers. Settle their fixture
        // responses before replacing the document for the next scenario.
        await page.waitForLoadState('networkidle')
        signedIn = true
        let release
        signOutResponse = new Promise(resolve => { release = resolve })
        await page.goto(origin + '/community/authoring')
        try { await page.getByLabel('About your stages').waitFor() }
        catch (failure) {
          await page.screenshot({ path: `${evidence}/${name.toLowerCase()}-${scenario}-entry-failure.png`, fullPage: true })
          throw new Error(`${name}/${scenario}: author desk fixture did not become visible; signedIn=${signedIn}; URL=${page.url()}; body=${await page.locator('body').innerText()}; requests=${requests.join(', ')}; pageerrors=${errors.join(', ')}`, { cause: failure })
        }
        await page.evaluate(() => {
          sessionStorage.setItem('swaybound:playtest-tab:v1:sign-out-fixture', 'fixture')
          window.__signOutMessages = 0
          window.__signOutObserver = new BroadcastChannel('swaybound-session')
          window.__signOutObserver.onmessage = () => { window.__signOutMessages++ }
        })
        const requested = page.waitForRequest(request => new URL(request.url()).pathname === '/api/auth/sign-out' && request.method() === 'POST')
        await page.getByRole('button', { name: 'Sign out' }).click()
        await requested
        assert.equal(new URL(page.url()).pathname, '/community/authoring')
        assert.equal(await page.getByLabel('About your stages').isVisible(), false)
        const leave = scenario.startsWith('leave'), fail = scenario.endsWith('fail')
        if (leave) {
          await page.getByRole('link', { name: 'Learn', exact: true }).click()
          await page.getByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1, exact: true }).waitFor()
        }
        const received = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/sign-out' && response.request().method() === 'POST')
        release(!fail)
        await received
        if (!fail) await page.waitForFunction(() => window.__signOutMessages === 1 && sessionStorage.getItem('swaybound:playtest-tab:v1:sign-out-fixture') === null)
        if (leave) {
          // Settle the completed fetch and subsequent React render before
          // asserting that an obsolete callback did not replace the page.
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          assert.equal(new URL(page.url()).pathname, '/learn')
          await page.getByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1, exact: true }).waitFor()
          assert.equal(await page.getByRole('alert').count(), 0)
          if (!fail) await page.screenshot({ path: `${evidence}/${name.toLowerCase()}-late-sign-out.png`, fullPage: true })
        } else if (fail) {
          await page.getByRole('alert').filter({ hasText: 'Sign-out connection failed' }).waitFor()
          assert.equal(new URL(page.url()).pathname, '/community/authoring')
          assert.equal(await page.getByLabel('About your stages').isVisible(), false)
          await page.getByRole('button', { name: 'Check connection / session' }).click()
          await page.getByLabel('About your stages').waitFor()
          assert.equal(await page.getByRole('alert').count(), 0)
          signOutResponse = null
          await page.getByRole('button', { name: 'Sign out' }).click()
          await page.waitForURL(origin + '/community')
          await page.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
          assert.equal(await page.getByRole('link', { name: 'Sign in', exact: true }).getAttribute('href'), '/?returnTo=%2Fcommunity')
          assert.equal(new URL(page.url()).pathname, '/community')
        } else {
          await page.waitForURL(origin + '/community')
          await page.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
          assert.equal(await page.getByRole('link', { name: 'Sign in', exact: true }).getAttribute('href'), '/?returnTo=%2Fcommunity')
          assert.equal(new URL(page.url()).pathname, '/community')
        }
        if (leave && fail) {
          assert.equal(await page.evaluate(() => window.__signOutMessages), 0)
          assert.equal(await page.evaluate(() => sessionStorage.getItem('swaybound:playtest-tab:v1:sign-out-fixture')), 'fixture')
        }
        await page.evaluate(() => { window.__signOutObserver.close(); sessionStorage.removeItem('swaybound:playtest-tab:v1:sign-out-fixture') })
        signOutResponse = null
      }
      signedIn = false
      for (const [path, heading] of [
        [`/community/authors/${authorId}`, profile.displayName],
        [`/community/stages/${publicationId}/versions/1`, document.title],
        ['/learn#movement', 'Meet the traveller: movement and jump'],
        ['/account', 'Sign in'],
        ['/community/authoring', 'Open your author’s desk.'],
        ['/community/stages/invalid/versions/1', 'That stage link is incomplete.'],
      ]) {
        await page.goto(origin + path)
        await page.getByRole('heading', { name: heading, exact: true }).waitFor()
        await page.waitForLoadState('networkidle')
        await page.reload()
        await page.getByRole('heading', { name: heading, exact: true }).waitFor()
        await page.waitForLoadState('networkidle')
      }
      assert.deepEqual(errors, [], `Unexpected browser exceptions; requests: ${requests.join(', ')}`)
      console.log(`${name}: client-only account/community/profile/fixed-version/Learn navigation, filter/hash Back/Forward, Community sign-in return, delayed sign-out stay/leave/failure/recovery, session cleanup/broadcast, 6 direct-entry/refresh routes and invalid-link guards passed`)
    } finally { await browser.close() }
  }
} finally { await server.close() }
