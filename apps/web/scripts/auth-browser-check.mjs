import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const screenshots = process.env.EVIDENCE_DIR ?? join(root, 'docs/evidence/2026-09-29-issue48')
const webOrigin = 'http://127.0.0.1:5173'
const apiOrigin = 'http://127.0.0.1:3000'
const inboxOrigin = 'http://127.0.0.1:8025'
assert.equal(new URL(process.env.TEST_DATABASE_URL ?? '').pathname, '/swaybound_test', 'Use the dedicated test database')

async function ready(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(url)).ok) return } catch { /* Server is starting. */ }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error(`Local service did not become ready: ${url}`)
}

async function accountFlow(name, browserType) {
  const browser = await browserType.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const email = `auth-${name.toLowerCase()}-${randomUUID()}@swaybound.test`
  const password = 'Fictional-auth-browser-734!'
  const newPassword = 'Fictional-reset-browser-734!'
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(webOrigin)
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    await page.getByRole('button', { name: 'Create an account' }).click()
    await page.getByLabel('Your name').fill(`${name} author`)
    await page.getByLabel('Email address').fill(email)
    await page.locator('input[name="password"]').fill(password)
    // Creation confirmation was added in #67. Keep this journey compatible
    // with independently reviewed follow-up branches based on earlier main.
    const confirmation = page.locator('input[name="confirmPassword"]')
    if (await confirmation.count()) await confirmation.fill(password)
    await page.getByRole('button', { name: /Create account/ }).click()
    await page.getByRole('heading', { name: 'Check your local inbox.' }).waitFor()
    assert.equal((await page.evaluate(async url => (await fetch(`${url}/api/v1/me`, { credentials: 'include' })).status, apiOrigin)), 401)
    await page.screenshot({ path: join(screenshots, `${name.toLowerCase()}-verification-pending.png`), fullPage: true })

    const inbox = await context.newPage()
    await inbox.goto(inboxOrigin)
    const verification = inbox.locator('article').filter({ hasText: email }).filter({ hasText: 'Verify your Swaybound email' })
    await verification.getByRole('link', { name: /Open local verification/ }).click()
    await inbox.getByText('Verification link returned. Sign in to let the server confirm your email and session.').waitFor()
    await page.getByRole('button', { name: 'Back to sign in' }).click()
    await page.locator('input[name="password"]').fill(password)
    await page.getByRole('button', { name: /Sign in/ }).click()
    await page.getByText(`${email} · Verified email · Signed in`).waitFor()
    await page.screenshot({ path: join(screenshots, `${name.toLowerCase()}-verified-session.png`), fullPage: true })

    await page.getByRole('button', { name: 'Sign out' }).click()
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    await page.getByRole('button', { name: 'Forgot password?' }).click()
    await page.getByLabel('Email address').fill(email)
    await page.getByRole('button', { name: 'Send recovery link' }).click()
    await page.getByRole('status').getByText(/If this address has an account/).waitFor()
    await inbox.goto(inboxOrigin)
    const recovery = inbox.locator('article').filter({ hasText: email }).filter({ hasText: 'Reset your Swaybound password' })
    await recovery.getByRole('link', { name: /Open local verification or recovery link/ }).click()
    await inbox.getByRole('heading', { name: 'A fresh beginning.' }).waitFor()
    await inbox.locator('input[name="password"]').fill(newPassword)
    await inbox.locator('input[name="confirmPassword"]').fill(newPassword)
    await inbox.getByRole('button', { name: 'Update password' }).click()
    await inbox.getByRole('status').getByText(/Existing sessions were revoked/).waitFor()
    await inbox.screenshot({ path: join(screenshots, `${name.toLowerCase()}-password-reset.png`), fullPage: true })
    await inbox.getByLabel('Username or email').fill(email)
    await inbox.locator('input[name="password"]').fill(newPassword)
    assert.equal(await inbox.getByRole('status').getByText(/Existing sessions were revoked/).isVisible(), true, `${name}: reset confirmation survives sign-in form interaction`)
    await inbox.getByRole('button', { name: /Sign in/ }).click()
    await inbox.getByText(`${email} · Verified email · Signed in`).waitFor()
    assert.deepEqual(errors, [], `${name}: uncaught browser errors`)
    console.log(`${name}: real registration, local mail, verification, session and recovery passed`)
  } finally {
    await context.close()
    await browser.close()
  }
}

const children = []
const mailDirectory = await mkdtemp(join(tmpdir(), 'swaybound-auth-browser-'))
const environment = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL, LOCAL_MAIL_DIRECTORY: mailDirectory }
let vite
try {
  await mkdir(screenshots, { recursive: true })
  for (const source of ['apps/api/src/server.ts', 'apps/api/src/mail/server.ts']) {
    children.push(spawn(process.execPath, ['--import', 'tsx', source], { cwd: root, env: environment, stdio: 'inherit' }))
  }
  vite = await createServer({ root: webRoot, logLevel: 'error', server: { host: '127.0.0.1', port: 5173, strictPort: true } })
  await vite.listen()
  await Promise.all([ready(`${apiOrigin}/api/v1/ready`), ready(inboxOrigin)])
  for (const [name, type] of [['Chromium', chromium], ['WebKit', webkit]]) await accountFlow(name, type)
} finally {
  await vite?.close()
  for (const child of children) child.kill('SIGTERM')
  await rm(mailDirectory, { recursive: true, force: true })
}
