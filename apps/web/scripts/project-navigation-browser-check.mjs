import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = fileURLToPath(new URL('../../../docs/evidence/2026-10-01-issue84/', import.meta.url))
const originalId = '8eebeb3a-1b30-400e-8626-748884bd69ed'
const originalDocument = createLevelV2('Project link rehearsal')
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
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (window.__failRecovery && key.startsWith('swaybound:recovery:')) throw new DOMException('Fixture recovery storage unavailable', 'QuotaExceededError')
        return setItem.call(this, key, value)
      }
      if (navigator.locks) {
        const request = navigator.locks.request.bind(navigator.locks)
        navigator.locks.request = (name, ...args) => {
          if (window.__holdRecovery && name.startsWith('swaybound:recovery:')) {
            return new Promise((resolve, reject) => window.__heldRecovery.push(() => request(name, ...args).then(resolve, reject)))
          }
          return request(name, ...args)
        }
      }
    })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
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
        const drafts = [...records.values()].filter(record => record.owner === activeUser.id).map(summary)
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
    if (name === 'Chromium') await page.screenshot({ path: `${evidence}project-link-chromium.png`, fullPage: true })

    await page.goto(origin)
    const openStage = page.getByRole('button', { name: /Open stage/ })
    try { await openStage.waitFor({ timeout: 5000 }) } catch { throw new Error(`${name}: collection did not show the expected stage. Page: ${await page.locator('body').innerText()}. API: ${apiRequests.join(', ')}`) }
    await openStage.click()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, `/projects/${originalId}`)
    await page.goBack()
    await page.getByRole('button', { name: /Open stage/ }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/')
    await page.goForward()
    await page.getByLabel('Level title').waitFor()
    assert.equal(new URL(page.url()).pathname, `/projects/${originalId}`)

    // Delay the actual BrowserDraft Web Lock, then traverse back to the still
    // mounted editor before its older navigation continuation can settle.
    await page.evaluate(() => { window.__holdRecovery = true })
    await page.getByLabel('Level title').fill('Retained through rapid history')
    await page.evaluate(() => history.back())
    await page.waitForFunction(() => window.__heldRecovery.length > 0)
    await page.evaluate(() => history.forward())
    await page.waitForFunction(id => location.pathname === '/projects/' + id, originalId)
    await page.evaluate(async () => {
      window.__holdRecovery = false
      await Promise.all(window.__heldRecovery.splice(0).map(release => release()))
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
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
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    assert.equal(await page.getByLabel('Level title').count(), 0)
    assert.equal(await page.getByText(original.title, { exact: true }).count(), 0)
    assert.ok(!apiRequests.slice(beforeSignedOut).includes('GET /api/v1/drafts/' + originalId), 'Signed-out entry must confirm access before requesting the private draft')

    activeUser = anotherAuthor
    await page.goto(`${origin}/projects/${originalId}`)
    await page.getByText('This Working Draft could not be opened in this account.').waitFor()
    assert.equal(await page.getByLabel('Level title').count(), 0, `${name}: another account must not see the private editor`)
    assert.equal(await page.getByText(original.title, { exact: true }).count(), 0, `${name}: another account must not see the private map title`)

    activeUser = author
    await page.goto(origin)
    await page.getByRole('button', { name: /Open stage/ }).click()
    await page.getByLabel('Level title').waitFor()
    await page.evaluate(() => { window.__failRecovery = true })
    await page.getByLabel('Level title').fill('Explicit recovery failure')
    await page.getByRole('button', { name: /^← My stages$/ }).click()
    await page.getByRole('button', { name: 'Leave without saving browser recovery' }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Explicit recovery failure')
    if (name === 'Chromium') await page.screenshot({ path: evidence + 'guarded-navigation-chromium.png', fullPage: true })
    await page.getByRole('button', { name: 'Leave without saving browser recovery' }).click()
    await page.getByRole('button', { name: /Open stage/ }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/')
    assert.equal(await page.getByLabel('Level title').count(), 0)
    // Explicit discard is scoped to that leave; a later ordinary history
    // traversal must still reject a recovery failure and retain the editor.
    await page.getByRole('button', { name: /Open stage/ }).click()
    await page.getByLabel('Level title').waitFor()
    await page.getByLabel('Level title').fill('Recovery guard remains active')
    await page.evaluate(() => history.back())
    await page.getByText(/latest changes could not be saved to browser recovery/i).waitFor()
    assert.equal(new URL(page.url()).pathname, '/projects/' + originalId)
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Recovery guard remains active')

    await page.goto(`${origin}/projects/${originalId}`)
    await page.getByLabel('Level title').waitFor()
    await page.getByRole('button', { name: 'New sheet' }).click()
    await page.getByText('2 to resolve').waitFor()
    const palette = page.getByRole('searchbox', { name: 'Search palette' })
    await palette.fill('Rest lantern')
    await page.getByRole('button', { name: /^Rest lantern\b/ }).click()
    const canvas = page.getByLabel('Level map canvas')
    const box = await canvas.boundingBox()
    assert.ok(box)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.getByRole('heading', { name: 'Rest lantern' }).waitFor()
    await page.getByText('2 to resolve').waitFor()
    assert.ok(await page.getByText(/Playable levels require exactly one spawn/).count() > 0)
    if (name === 'Chromium') await page.screenshot({ path: `${evidence}authoring-checks-with-selection-chromium.png`, fullPage: true })

    assert.deepEqual(errors, [], `${name}: uncaught browser errors`)
    console.log(`${name}: direct links, clipboard, history/async recovery, session retry, signed-out/wrong-account denial, explicit leave and retained recovery guard, selected-component authoring checks passed`)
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
