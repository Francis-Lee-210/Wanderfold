import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const requestedEvidence = process.env.PASSWORD_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR
const evidence = requestedEvidence ? `${requestedEvidence.replace(/\/$/, '')}/` : fileURLToPath(new URL('../../../docs/evidence/2026-10-01-passwords/', import.meta.url))
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
await mkdir(evidence, { recursive: true })
try {
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await engine.launch({ headless: true })
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })
      let submissions = 0
      await page.route('http://127.0.0.1:3000/**', route => {
        const signedOut = new URL(route.request().url()).pathname === '/api/v1/me'
        if (!signedOut) submissions++
        return route.fulfill({ status: signedOut ? 401 : 200, contentType: 'application/json', body: JSON.stringify(signedOut ? { code: 'UNAUTHORIZED' } : {}) })
      })
      await page.goto(origin)
      await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
      assert.equal(await page.getByLabel('Password', { exact: true }).getAttribute('minlength'), null)
      assert.equal(await page.getByLabel('Confirm password', { exact: true }).count(), 0)
      await page.getByRole('button', { name: 'Create an account', exact: true }).click()
      await page.getByLabel('Your name').fill('Password UI fixture')
      await page.getByLabel('Email address').fill('password-ui@swaybound.test')
      const password = page.getByLabel('Password', { exact: true })
      const confirm = page.getByLabel('Confirm password', { exact: true })
      await password.fill('Aa12bb34')
      await confirm.fill('Aa12bb35')
      assert.equal(await page.locator('.password-requirements .is-met').count(), 4)
      await page.getByRole('button', { name: 'Create account', exact: true }).click()
      await page.getByRole('alert').filter({ hasText: 'Passwords do not match.' }).waitFor()
      assert.equal(submissions, 0)
      assert.equal(await confirm.getAttribute('aria-invalid'), 'true')
      await page.screenshot({ path: `${evidence}/${name}-confirmation.png`, fullPage: true })
      await page.getByRole('button', { name: 'Show password', exact: true }).click()
      assert.equal(await password.getAttribute('type'), 'text')
      assert.equal(await confirm.getAttribute('type'), 'password')
      await page.getByRole('button', { name: 'Hide password', exact: true }).click()
      await confirm.fill('Aa12bb34')
      await page.getByRole('button', { name: 'Create account', exact: true }).click()
      await page.getByRole('heading', { name: 'Check your email inbox.' }).waitFor()
      assert.equal(submissions, 1)
      await page.goto(`${origin}/reset-password?token=synthetic-browser-fixture`)
      await page.getByRole('heading', { name: 'Set a new password', exact: true }).waitFor()
      assert.equal(await page.getByLabel('Confirm password', { exact: true }).getAttribute('autocomplete'), 'new-password')
      await page.setViewportSize({ width: 390, height: 1000 })
      await page.screenshot({ path: `${evidence}/${name}-reset-mobile.png`, fullPage: true })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: mobile overflow`)
      console.log(`${name}: password confirmation, visibility, login compatibility and responsive reset passed`)
    } finally { await browser.close() }
  }
} finally { await server.close() }
