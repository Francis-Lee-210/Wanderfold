import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer, preview } from 'vite'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const evidence = fileURLToPath(new URL('../../../integration-evidence/', import.meta.url))
const report = { source: 'Wanderfold candidate plus PR #110 f05eb976', environment: 'Isolated fictional API transport; no real API, account, mail or database', checks: [] }
const password = 'FixtureOnly1!'
await mkdir(evidence, { recursive: true })

async function fit(page, label) {
  const width = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }))
  assert.ok(width.content <= width.viewport + 1, `${label}: ${JSON.stringify(width)}`)
}
async function mailMode(page, production) {
  assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), production ? 0 : 1)
  if (production) assert.doesNotMatch(await page.locator('body').innerText(), /local inbox|No external email is sent/)
}
async function brand(page) {
  assert.equal(await page.title(), 'Wanderfold · Workshop')
  assert.ok(await page.locator('img[src="/wanderfold.svg"]').count())
  assert.doesNotMatch(await page.locator('body').innerText(), /\bSwaybound\b|\bPaper Workshop\b/)
}
async function check(type, name, origin, production) {
  const browser = await type.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = [], requests = [], authBodies = []
  const check = { browser: name, production, auth: [], mail: [], requests, screenshots: [] }
  report.checks.push(check)
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) requests.push(request.url()) })
  const fixture = await installUiBrowserFixture(page, origin, { sessions: true })
  let authenticated = false, signInStatus = 403, networkFailure = false, resetStatus = 200
  await page.route('**/api/v1/me', route => route.fulfill({ status: authenticated ? 200 : 401, contentType: 'application/json', body: JSON.stringify(authenticated ? fixture.account : { code: 'UNAUTHORIZED', message: 'Sign in' }) }))
  await page.route('**/api/auth/**', route => {
    const path = new URL(route.request().url()).pathname
    const body = route.request().postDataJSON()
    authBodies.push({ path, body })
    const json = (value, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) })
    if (networkFailure) return route.abort('failed')
    if (path.endsWith('sign-in/identity')) {
      if (signInStatus !== 200) return json({ code: signInStatus === 403 ? 'EMAIL_UNVERIFIED' : 'SERVER_ERROR', message: 'Fixture private detail' }, signInStatus)
      authenticated = true
    }
    if (path.endsWith('reset-password') && resetStatus !== 200) return json({ code: 'INVALID_TOKEN', message: 'Fixture private token detail' }, resetStatus)
    if (path.endsWith('sign-out')) authenticated = false
    return json({ success: true })
  })
  async function screenshot(label) {
    if (!production) return
    await brand(page)
    const file = `${name}-${label}.png`
    await page.screenshot({ path: `${evidence}/${file}` })
    check.screenshots.push(file)
  }
  try {
    await page.goto(origin)
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await brand(page)
    await mailMode(page, production)
    assert.match(await page.locator('.account-story').innerText(), /A blank page\.\s+A world of your own\./)
    await screenshot('signin')
    await page.getByLabel('Username or email', { exact: true }).fill('fixture@example.invalid')
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Email verification is still pending.' }).waitFor()
    assert.match(await page.getByRole('alert').innerText(), production ? /your email inbox \(including spam\)/ : /the local inbox/)
    await page.getByRole('button', { name: 'Resend verification' }).click()
    await page.getByRole('status').filter({ hasText: 'Request accepted. If verification is still needed' }).waitFor()
    assert.match(await page.locator('.account-notice').innerText(), production ? /Delivery may take a few minutes/ : /No external email is sent/)
    check.auth.push('unverified sign-in', 'resend verification')
    signInStatus = 500
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'The account service could not complete the request.' }).waitFor()
    assert.doesNotMatch(await page.getByRole('alert').innerText(), /Fixture private detail|local API/)
    networkFailure = true
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Connection lost.' }).waitFor()
    assert.match(await page.getByRole('alert').innerText(), production ? /your email inbox/ : /the local inbox/)
    networkFailure = false
    check.auth.push('generic server error', 'uncertain network error')

    for (const method of ['Email', 'Username + email', 'Username']) {
      await page.getByRole('button', { name: 'Create an account', exact: true }).click()
      await page.getByRole('radio', { name: method, exact: true }).check()
      await page.getByLabel('Your name', { exact: true }).fill('Integration fixture')
      if (method !== 'Email') await page.getByRole('textbox', { name: 'Username', exact: true }).fill('integration_fixture')
      if (method !== 'Username') await page.getByLabel('Email address', { exact: true }).fill('fixture@example.invalid')
      await page.getByLabel('Password', { exact: true }).fill(password)
      await page.getByLabel('Confirm password', { exact: true }).fill(password)
      await page.getByRole('button', { name: 'Create account', exact: true }).click()
      await page.getByRole('heading', { name: method === 'Username' ? 'Ready to sign in.' : production ? 'Check your email inbox.' : 'Check your local inbox.', exact: true }).waitFor()
      await mailMode(page, production)
      assert.match(await page.locator('.account-notice').innerText(), method === 'Username' ? /sign in with your username and password/ : production ? /your email inbox \(including spam\)/ : /the local inbox/)
      await fit(page, `${name} ${method} pending`)
      if (method === 'Email') await screenshot('email-verification')
      await page.getByRole('button', { name: 'Back to sign in' }).click()
      check.auth.push(`${method} registration`)
    }
    await page.getByRole('button', { name: 'Forgot password?' }).click()
    await page.getByLabel('Email address', { exact: true }).fill('fixture@example.invalid')
    await page.getByRole('button', { name: 'Send recovery link', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Request accepted. If this address has an account' }).waitFor()
    assert.match(await page.locator('.account-notice').innerText(), production ? /your email inbox.*Delivery may take a few minutes/ : /the local inbox.*No external email is sent/)
    check.auth.push('request password recovery')
    await page.goto(`${origin}/reset-password?token=fixture-reset-token`)
    await page.getByRole('heading', { name: 'Set a new password', exact: true }).waitFor()
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password', { exact: true }).fill(password)
    resetStatus = 400
    await page.getByRole('button', { name: 'Update password', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'This recovery link is invalid, expired, or already used.' }).waitFor()
    resetStatus = 200
    await page.getByRole('button', { name: 'Update password', exact: true }).click()
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await page.getByRole('status').filter({ hasText: 'Password updated by the server.' }).waitFor()
    check.auth.push('invalid reset token', 'password reset success')
    await page.getByLabel('Username or email', { exact: true }).fill('integration_fixture')
    await page.getByLabel('Password', { exact: true }).fill(password)
    signInStatus = 200
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'My stages', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Open stage', exact: true }).waitFor()
    await mailMode(page, production)
    const card = await page.locator('.stage-card').first().boundingBox()
    assert.ok(card && card.y + Math.min(card.height, 160) <= 720)
    check.auth.push('confirmed sign-in')
    check.mail.push('auth production/development policy', 'library local inbox visibility')

    await page.goto(`${origin}/account`)
    await page.getByRole('heading', { name: 'Account settings', exact: true }).waitFor()
    await mailMode(page, production)
    const emailForm = page.getByRole('form', { name: 'Update email', exact: true })
    await emailForm.getByLabel('New email address').fill('new-fixture@example.invalid')
    await emailForm.getByLabel('Current password', { exact: true }).fill(password)
    await emailForm.getByRole('button', { name: 'Send verification link', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Email change requested.' }).waitFor()
    assert.match(await page.locator('.account-notice').innerText(), production ? /your email inbox \(including spam\)/ : /the local inbox/)
    await screenshot('settings-email')
    check.mail.push('settings email verification and inbox visibility')
    if (production) {
      await page.goto(`${origin}/projects/${uiFixture.draftId}`)
      await page.getByRole('button', { name: 'Save draft', exact: true }).waitFor()
      await brand(page)
      await page.getByLabel('Level title', { exact: true }).fill('Production fixture save')
      await page.getByRole('button', { name: 'Save draft', exact: true }).click()
      await page.getByText('Saved to the database · revision 4', { exact: true }).waitFor()
      const runtime = page.waitForResponse(response => /\/assets\/desktop-runtime-[a-f0-9]{16}\.js$/.test(response.url()))
      await page.getByRole('button', { name: 'Play here', exact: true }).click()
      const loaded = await runtime
      assert.equal(loaded.status(), 200)
      await waitForPlayableRuntime(page)
      await screenshot('playtest')
      check.hashedRuntime = { url: loaded.url(), status: loaded.status(), drawnCanvas: true }
      check.savedDraft = true
    }
    assert.ok(requests.length >= 10)
    if (production) assert.ok(requests.every(url => new URL(url).origin === origin), 'Production API must remain same-origin')
    else assert.ok(requests.every(url => new URL(url).origin === 'http://127.0.0.1:3000'), 'Development API retains loopback default')
    for (const { body } of authBodies) for (const key of ['callbackURL', 'redirectTo']) if (body[key]) assert.equal(new URL(body[key]).origin, origin)
    assert.deepEqual(errors, [])
    check.noPageErrors = true
    console.log(`${name} ${production ? 'production' : 'development'}: auth, mail modes, branding${production ? ', same-origin save and hashed Dart playtest' : ''} passed`)
  } finally { await browser.close() }
}

let production, development
try {
  production = await preview({ root, preview: { host: '127.0.0.1', port: 5291, strictPort: true } })
  process.env.NODE_ENV = 'development'
  development = await createServer({ root, server: { host: '127.0.0.1', port: 5292, strictPort: true } })
  await development.listen()
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    await check(type, name, 'http://127.0.0.1:5291', true)
    await check(type, name, 'http://127.0.0.1:5292', false)
  }
  report.passed = true
} catch (error) {
  report.passed = false
  report.error = String(error.stack || error)
  throw error
} finally {
  await writeFile(`${evidence}/results.json`, JSON.stringify(report, null, 2))
  if (development) await development.close()
  if (production) await new Promise(resolve => production.httpServer.close(resolve))
}
