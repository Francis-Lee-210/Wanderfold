import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const widths = [360, 390, 768, 899, 900, 1024, 1280, 1440]

async function settleLayout(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

async function assertNoPageOverflow(page, description) {
  await settleLayout(page)
  const { viewport, content } = await page.evaluate(() => ({ viewport: window.innerWidth, content: document.documentElement.scrollWidth }))
  assert.ok(content <= viewport, `${description}: document scroll width ${content}px exceeds viewport ${viewport}px`)
}

async function checkBrowser(name, browserType, origin) {
  const browser = await browserType.launch({ headless: true })
  const navigation = []
  let page
  try {
    page = await browser.newPage({ viewport: { width: 900, height: 900 } })
    const record = event => { navigation.push(event); if (navigation.length > 20) navigation.shift() }
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) record(`navigation: ${frame.url()}`) })
    page.on('console', message => { if (message.text().startsWith('[vite]')) record(message.text()) })
    page.on('websocket', socket => socket.on('framereceived', event => {
      if (typeof event.payload === 'string' && event.payload.includes('full-reload')) record(`Vite reload: ${event.payload}`)
    }))
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const accountFixture = await installAccountBrowserFixture(page, origin, { signedIn: false })

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`${origin}/`)
      await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
      assert.ok(await page.getByRole('button', { name: 'Create an account' }).isVisible())
      assert.equal(await page.getByRole('button', { name: /sketchbook/i }).count(), 0)
      await assertNoPageOverflow(page, `${name} account at ${width}px`)

      await page.getByRole('button', { name: 'Create an account', exact: true }).click()
      await page.getByRole('heading', { name: 'Create account', exact: true }).waitFor()
      await assertNoPageOverflow(page, `${name} registration at ${width}px`)
      await page.getByRole('button', { name: 'Back to sign in', exact: true }).click()
      await page.getByRole('button', { name: 'Forgot password?', exact: true }).click()
      await page.getByRole('heading', { name: 'Recover your password', exact: true }).waitFor()
      await assertNoPageOverflow(page, `${name} recovery at ${width}px`)
      await page.goto(`${origin}/reset-password?token=responsive-fixture`)
      await page.getByRole('heading', { name: 'Set a new password', exact: true }).waitFor()
      await assertNoPageOverflow(page, `${name} new password at ${width}px`)

      await page.goto(`${origin}/community`)
      await page.getByRole('heading', { name: 'No stages here yet.' }).waitFor()
      assert.ok(await page.getByRole('link', { name: 'Sign in', exact: true }).isVisible())
      await assertNoPageOverflow(page, `${name} community at ${width}px`)
    }

    await page.setViewportSize({ width: 900, height: 900 })
    accountFixture.signIn()
    await page.goto(`${origin}/projects`)
    await page.getByRole('button', { name: /Open stage/ }).click()
    const editor = page.locator('.editor-body')
    const fallback = page.locator('.workshop-fallback')
    await editor.waitFor({ state: 'visible' })
    assert.ok(await editor.isVisible(), `${name}: editor should be visible at 900px`)
    assert.ok(!await fallback.isVisible(), `${name}: fallback should be hidden at 900px`)
    const canvas = await page.locator('.map-canvas').elementHandle()
    assert.ok(canvas, `${name}: missing editor canvas`)
    await page.getByLabel('Level title').fill('Responsive browser regression')
    await page.getByLabel('Level title').blur()
    await assertNoPageOverflow(page, `${name} workshop at 900px`)

    for (const width of widths.filter(width => width < 900)) {
      await page.setViewportSize({ width, height: 900 })
      await settleLayout(page)
      assert.ok(await fallback.isVisible(), `${name}: fallback should be visible at ${width}px`)
      assert.ok(!await editor.isVisible(), `${name}: editor should be hidden at ${width}px`)
      assert.deepEqual(await page.locator('.workshop button:visible').allTextContents(), ['← My stages'], `${name}: only guarded navigation should remain at ${width}px`)
      assert.ok(!await page.getByLabel('Import level JSON').isVisible(), `${name}: import should be hidden at ${width}px`)
      await assertNoPageOverflow(page, `${name} workshop at ${width}px`)
    }

    await page.setViewportSize({ width: 900, height: 900 })
    await settleLayout(page)
    assert.ok(await editor.isVisible(), `${name}: editor should return at 900px`)
    assert.ok(!await fallback.isVisible(), `${name}: fallback should hide at 900px`)
    assert.ok(await page.getByRole('button', { name: 'Save draft', exact: true }).isVisible())
    assert.ok(await page.getByRole('button', { name: 'Export JSON', exact: true }).isVisible())
    assert.equal(await page.getByLabel('Level title').inputValue(), 'Responsive browser regression')
    assert.ok(await page.evaluate(node => document.querySelector('.map-canvas') === node, canvas), `${name}: resizing remounted the canvas`)
    await assertNoPageOverflow(page, `${name} restored workshop at 900px`)
    assert.deepEqual(errors, [], `${name}: uncaught browser errors`)
    console.log(`${name}: sign-in, registration, recovery, community and editor responsive checks passed at ${widths.join('/')}px`)
  } catch (failure) {
    console.error(`${name}: responsive browser failure at ${page?.url()}; recent navigation: ${navigation.join('\n')}`)
    throw failure
  } finally {
    await browser.close()
  }
}

const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['Chromium', chromium], ['WebKit', webkit]]) await checkBrowser(name, browserType, origin)
} finally {
  await server.close()
}
