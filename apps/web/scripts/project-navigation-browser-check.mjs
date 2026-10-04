import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { retainedFixtureDocument, includedByAppearance } from './retained-browser-fixture.mjs'
import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = process.env.PROJECT_NAVIGATION_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-01-issue84/', import.meta.url))
const originalId = '8eebeb3a-1b30-400e-8626-748884bd69ed'
const originalDocument = retainedFixtureDocument(createLevelV2('Project link rehearsal'))
const originalHash = await canonicalHash(originalDocument)

const author = { id: 'author-84', name: 'Fixture Author', email: 'author@swaybound.test', emailVerified: true, role: 'author' }
const anotherAuthor = { id: 'author-85', name: 'Other Author', email: 'other@swaybound.test', emailVerified: true, role: 'author' }
const original = { id: originalId, title: originalDocument.title, document: originalDocument, schemaVersion: 2, revision: 3, contentHash: originalHash, archivedAt: null, createdAt: '2026-10-01T00:00:00.000Z', updatedAt: '2026-10-01T00:00:00.000Z', owner: author.id }

function summary(record) {
  return {
    id: record.id,
    title: record.title,
    schemaVersion: record.schemaVersion,
    revision: record.revision,
    contentHash: record.contentHash,
    archivedAt: record.archivedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

async function checkBrowser(name, browserType, origin) {
  const browser = await browserType.launch({ headless: true })
  try {
    const errors = []
    const apiRequests = []
    const records = new Map([[originalId, original]])
    let activeUser = author
    let failSessionCheck = false
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.addInitScript(() => {
      window.__copiedProjectLink = ''
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.__copiedProjectLink = value } } })
      window.__holdRecovery = false
      window.__heldRecovery = []
      window.__failRecovery = false
      window.__recoveryRequests = 0
      window.__recoveryCompleted = 0
      window.__popstateSequence = 0
      window.__navigationTrace = []
      const trace = type => {
        const title = document.querySelector('.document-heading input')
        window.__navigationTrace.push({ type, sequence: window.__popstateSequence, path: location.pathname, history: history.state, title: title?.value, modelTitle: title?.defaultValue, focused: title === document.activeElement, recovery: document.querySelector('.recovery-status')?.textContent, hold: window.__holdRecovery, held: window.__heldRecovery.length, requested: window.__recoveryRequests, completed: window.__recoveryCompleted })
        if (window.__navigationTrace.length > 40) window.__navigationTrace.shift()
      }
      window.addEventListener('popstate', () => { window.__popstateSequence++; trace('popstate') })
      for (const type of ['pageshow', 'pagehide', 'input', 'change', 'focusout']) window.addEventListener(type, () => trace(type))
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (window.__failRecovery && key.startsWith('swaybound:recovery:')) throw new DOMException('Fixture recovery storage unavailable', 'QuotaExceededError')
        return setItem.call(this, key, value)
      }
      if (navigator.locks) {
        // The instance override disappeared in WebKit diagnostics. Intercept
        // the prototype and still run the native lock for every recovery write.
        const prototype = Object.getPrototypeOf(navigator.locks)
        const request = prototype.request
        const intercepted = function (name, ...args) {
          if (!name.startsWith('swaybound:recovery:')) return request.call(this, name, ...args)
          window.__recoveryRequests++
          const run = () => request.call(this, name, ...args).finally(() => { window.__recoveryCompleted++; trace('recovery-completed') })
          if (window.__holdRecovery) {
            const pending = new Promise((resolve, reject) => window.__heldRecovery.push(() => run().then(resolve, reject)))
            trace('recovery-held')
            return pending
          }
          trace('recovery-requested')
          return run()
        }
        prototype.request = intercepted
        window.__hasRecoveryHook = () => navigator.locks.request === intercepted
      }
    })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    async function waitForNavigation(description, predicate, argument) {
      try { await page.waitForFunction(predicate, argument) } catch (cause) {
        const state = await page.evaluate(() => ({ url: location.href, history: history.state, lockIntercepted: window.__hasRecoveryHook?.() ?? false, held: window.__heldRecovery.length, requested: window.__recoveryRequests, completed: window.__recoveryCompleted, trace: window.__navigationTrace, body: document.body.innerText }))
        throw new Error(`${name}: ${description}. State: ${JSON.stringify(state)}. API: ${apiRequests.join(', ')}`, { cause })
      }
    }
    async function traverseHistory(direction, pathname) {
      const sequence = await page.evaluate(direction => {
        const previous = window.__popstateSequence
        history[direction]()
        return previous
      }, direction)
      await waitForNavigation(`history.${direction} did not dispatch popstate for ${pathname}`, ({ sequence, pathname }) => window.__navigationTrace.some(event => event.type === 'popstate' && event.sequence > sequence && event.path === pathname), { sequence, pathname })
    }
    await context.route('http://127.0.0.1:3000/**', async route => {
      const request = route.request()
      const url = new URL(request.url())
      const path = url.pathname
      apiRequests.push(`${request.method()} ${path}`)
      const headers = {
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
        'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
        'access-control-allow-headers': 'Content-Type, X-Swaybound-Account',
      }
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) })

      if (path === '/api/v1/me') {
        if (failSessionCheck) return route.abort('failed')
        return activeUser ? json(200, activeUser) : json(401, { code: 'SIGN_IN_REQUIRED', message: 'Sign in to open account projects.' })
      }
      if (path === '/api/v1/drafts' && request.method() === 'GET') {
        if (!activeUser) return json(401, { code: 'SIGN_IN_REQUIRED', message: 'Sign in to open account projects.' })
        const drafts = [...records.values()].filter(record => record.owner === activeUser.id && includedByAppearance(url, record.document)).map(summary)
        return json(200, { drafts, nextCursor: null })
      }
      const draft = /^\/api\/v1\/drafts\/([0-9a-f-]+)$/i.exec(path)
      if (draft) {
        const record = records.get(draft[1])
        const owner = request.headers()['x-swaybound-account']
        if (!record || !activeUser || owner !== activeUser.id || (record.owner && record.owner !== owner)) return json(404, { code: 'DRAFT_NOT_FOUND', message: 'This Working Draft could not be opened in this account.' })
        return json(200, record)
      }
      return json(404, { code: 'NOT_FOUND', message: path })
    })

    await page.goto(`${origin}/projects/${originalId}`)
    await page.getByLabel('Level title').waitFor()
    assert.equal(await page.getByLabel('Level title').inputValue(), original.title)
    await page.reload()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, `/projects/${originalId}`)
    await page.getByRole('button', { name: 'Copy project link' }).click()
    assert.equal(await page.evaluate(() => window.__copiedProjectLink), `${origin}/projects/${originalId}`)
    // Capture after the clipboard action so the evidence includes its confirmation.
    if (name === 'Chromium') await page.screenshot({ path: join(evidence, 'project-link-chromium.png'), fullPage: true })

    await page.goto(origin + '/projects')
    const openStage = page.getByRole('button', { name: /Open stage/ })
    try { await openStage.waitFor({ timeout: 5000 }) } catch { throw new Error(`${name}: collection did not show the expected stage. Page: ${await page.locator('body').innerText()}. API: ${apiRequests.join(', ')}`) }
    await openStage.click()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, `/projects/${originalId}`)
    await page.goBack()
    await page.getByRole('button', { name: /Open stage/ }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects')
    await page.goForward()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, `/projects/${originalId}`)

    // Delay the actual BrowserDraft Web Lock, then cancel the blocked
    // navigation before its older recovery continuation can settle.
    await waitForNavigation('initial project recovery did not settle', () => document.querySelector('.recovery-status')?.classList.contains('is-saved'))
    assert.ok(await page.evaluate(() => window.__hasRecoveryHook?.()), `${name}: recovery fixture must intercept the actual Web Lock method`)
    await page.evaluate(() => { window.__holdRecovery = true; window.__historyEditor = document.querySelector('.project-editor') })
    await page.getByLabel('Level title').fill('Retained through rapid history')
    assert.ok(await page.getByLabel('Level title').evaluate(input => input === document.activeElement), 'History navigation must commit the still-focused title field')
    await traverseHistory('back', '/projects')
    await waitForNavigation('delayed browser recovery did not request its Web Lock', () => window.__heldRecovery.length > 0)
    assert.ok(await page.evaluate(() => window.__historyEditor.isConnected), 'The editor must remain mounted while recovery is held')
    await waitForNavigation('blocked Back did not restore the editor URL', id => location.pathname === '/projects/' + id, originalId)
    await page.getByRole('button', { name: 'Keep editing', exact: true }).click()
    await page.evaluate(async () => {
      window.__holdRecovery = false
      await Promise.all(window.__heldRecovery.splice(0).map(release => release()))
    })
    await waitForNavigation('released recovery did not settle in the retained editor', id => location.pathname === '/projects/' + id && window.__historyEditor.isConnected && document.querySelector('.project-editor') === window.__historyEditor && window.__recoveryCompleted === window.__recoveryRequests && document.querySelector('.recovery-status')?.classList.contains('is-saved'), originalId)
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Retained through rapid history')

    failSessionCheck = true
    await page.goto(origin + '/projects/' + originalId)
    await page.getByRole('button', { name: 'Check connection / session' }).waitFor()
    assert.equal(await page.getByLabel('Level title').count(), 0)
    failSessionCheck = false
    await page.getByRole('button', { name: 'Check connection / session' }).click()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)

    activeUser = null
    const beforeSignedOut = apiRequests.length
    await page.goto(origin + '/projects/' + originalId)
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    assert.equal(await page.getByLabel('Level title').count(), 0)
    assert.equal(await page.getByText(original.title, { exact: true }).count(), 0)
    assert.ok(!apiRequests.slice(beforeSignedOut).includes('GET /api/v1/drafts/' + originalId), 'Signed-out entry must confirm access before requesting the private draft')

    activeUser = anotherAuthor
    await page.goto(`${origin}/projects/${originalId}`)
    await page.getByText('This Working Draft could not be opened in this account.').waitFor()
    assert.equal(await page.getByLabel('Level title').count(), 0, `${name}: another account must not see the private editor`)
    assert.equal(await page.getByText(original.title, { exact: true }).count(), 0, `${name}: another account must not see the private map title`)

    activeUser = author
    await page.goto(origin + '/projects')
    await page.getByRole('button', { name: /Open stage/ }).click()
    await page.getByLabel('Level title').waitFor()
    await page.evaluate(() => { window.__failRecovery = true })
    await page.getByLabel('Level title').fill('Explicit recovery failure')
    await page.getByRole('button', { name: /^← My stages$/ }).click()
    await page.getByRole('button', { name: 'Leave without saving browser recovery' }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Explicit recovery failure')
    if (name === 'Chromium') await page.screenshot({ path: join(evidence, 'guarded-navigation-chromium.png'), fullPage: true })
    await page.getByRole('button', { name: 'Leave without saving browser recovery' }).click()
    await page.getByRole('button', { name: /Open stage/ }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects')
    assert.equal(await page.getByLabel('Level title').count(), 0)
    // Explicit discard is scoped to that leave; a later ordinary history
    // traversal must still reject a recovery failure and retain the editor.
    await page.getByRole('button', { name: /Open stage/ }).click()
    await page.getByLabel('Level title').waitFor()
    await page.getByLabel('Level title').fill('Recovery guard remains active')
    await traverseHistory('back', '/projects')
    await page.getByText(/latest changes could not be saved to browser recovery/i).waitFor()
    await waitForNavigation('failed recovery did not restore the project URL', id => location.pathname === '/projects/' + id, originalId)
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Recovery guard remains active')

    await page.goto(`${origin}/projects/${originalId}`)
    await page.getByLabel('Level title').waitFor()
    await page.getByRole('button', { name: 'New sheet' }).click()
    await page.getByRole('region', { name: 'Authoring checks' }).getByText('2 to resolve').waitFor()
    const palette = page.getByRole('searchbox', { name: 'Search palette' })
    await palette.fill('Rest lantern')
    await page.getByRole('button', { name: /^Rest lantern\b/ }).click()
    const canvas = page.getByLabel('Level map canvas')
    const box = await canvas.boundingBox()
    assert.ok(box)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.getByRole('complementary', { name: 'Map inspector' }).getByRole('heading', { name: 'Rest lantern' }).waitFor()
    await page.getByRole('complementary', { name: 'Map inspector' }).locator('details > summary').filter({ hasText: /^Authoring checks/ }).click()
    await page.getByRole('region', { name: 'Authoring checks' }).getByText('2 to resolve').waitFor()
    assert.ok(await page.getByText(/Playable levels require exactly one spawn/).count() > 0)
    if (name === 'Chromium') await page.screenshot({ path: join(evidence, 'authoring-checks-with-selection-chromium.png'), fullPage: true })

    const checks = page.getByRole('region', { name: 'Authoring checks' })
    await page.getByLabel('Level title').fill('   ')
    await page.getByLabel('Level title').press('Tab')
    await checks.getByText('3 to resolve').waitFor()
    assert.equal(await checks.getByRole('button', { name: /Playable levels require exactly one (spawn|goal)/ }).count(), 0, 'Missing components must not claim a selection target')
    await checks.getByRole('button', { name: /Edit level title/ }).click()
    assert.ok(await page.getByLabel('Level title').evaluate(input => input === document.activeElement), 'Title validation must focus the editable title field')
    await page.getByRole('complementary', { name: 'Map inspector' }).getByRole('heading', { name: 'Rest lantern' }).waitFor()
    if (name === 'Chromium') await page.screenshot({ path: join(evidence, 'title-check-chromium.png'), fullPage: true })
    await page.getByLabel('Level title').fill('A named stage')
    await page.getByLabel('Level title').press('Tab')
    await checks.getByText('2 to resolve').waitFor()
    assert.equal(await checks.getByRole('button', { name: /Edit level title/ }).count(), 0)

    assert.deepEqual(errors, [], `${name}: uncaught browser errors`)
    console.log(`${name}: direct links, clipboard, history/async recovery, session retry, signed-out/wrong-account denial, explicit leave and retained recovery guard, selected-component authoring checks, title-field focus and untargeted document issues passed`)
    await context.close()
  } finally {
    await browser.close()
  }
}

await mkdir(evidence, { recursive: true })
const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['Chromium', chromium], ['WebKit', webkit]]) await checkBrowser(name, browserType, origin)
} finally {
  await server.close()
}
