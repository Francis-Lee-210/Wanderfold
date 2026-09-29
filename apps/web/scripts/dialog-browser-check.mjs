import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const evidence = fileURLToPath(new URL('../../../docs/evidence/2026-09-29-issue47/', import.meta.url))
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await browserType.launch({ headless: true })
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route('http://127.0.0.1:3000/**', route => route.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }, body: JSON.stringify({ code: 'UNAUTHORIZED', message: 'Sign in' }) }))
      await page.goto(origin)
      await page.getByRole('button', { name: /browser-only sketchbook/ }).click()
      await page.getByRole('button', { name: 'Select tool' }).click()
      await page.getByLabel('Map columns').fill('31')
      await page.getByRole('button', { name: 'Preview size' }).click()
      const trigger = page.getByRole('button', { name: 'Apply resize' })
      await trigger.focus()
      await trigger.click()
      const dialog = page.getByRole('dialog', { name: 'Remove painted cells?' })
      await dialog.waitFor()
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Keep map')
      assert.equal(await page.locator('.workshop-header').evaluate(node => node.inert), true)
      await page.keyboard.press('Shift+Tab')
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Confirm resize')
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Keep map')
      await page.keyboard.press('b')
      assert.equal(await page.getByRole('button', { name: 'Select tool' }).getAttribute('aria-pressed'), 'true')
      await page.screenshot({ path: `${evidence}${name}-resize-dialog.png` })
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'detached' })
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true)
      assert.equal(await page.locator('.workshop-header').evaluate(node => node.inert), false)
      assert.deepEqual(errors, [])
      console.log(`${name}: dialog focus, inert background, Escape and canvas isolation passed`)
    } finally { await browser.close() }
  }
} finally { await server.close() }
