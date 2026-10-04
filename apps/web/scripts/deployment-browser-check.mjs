import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { loadLocalEnvironment, readConfig } from '../../api/dist/config.js'
import { createServices } from '../../api/dist/services.js'
import { buildApp } from '../../api/dist/app.js'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

// Local verification of the REAL production Web build served by Fastify.
// This is not a public HTTPS, real email, or physical-phone acceptance test.
const root = fileURLToPath(new URL('../../..', import.meta.url))
loadLocalEnvironment()
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.pathname, '/swaybound_test')
const port = process.env.DEPLOYMENT_TEST_PORT ?? '3039', origin = `http://127.0.0.1:${port}`
const evidence = process.env.DEPLOYMENT_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR ?? join(root, '.cache/deployment-browser/production-build')
const directory = await mkdtemp(join(tmpdir(), 'swaybound-deployment-'))
const config = readConfig({ ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: port, DATABASE_URL: database.href, BETTER_AUTH_URL: origin, WEB_ORIGIN: origin, BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'), PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'), MAIL_TRANSPORT: 'capture', LOCAL_MAIL_DIRECTORY: directory, WEB_STATIC_DIRECTORY: join(root, 'apps/web/dist') })
const services = createServices(config), app = buildApp({}, services), ids = [], results = []
try {
  await mkdir(evidence, { recursive: true })
  await app.listen({ host: '127.0.0.1', port: Number(port) })
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const username = `deploy_${randomUUID().slice(0, 12).replaceAll('-', '')}`, password = `Ab1!${randomBytes(24).toString('base64url')}`
    const signup = await fetch(`${origin}/api/auth/sign-up/identity`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Deployment fixture', username, password }) })
    assert.equal(signup.status, 200)
    ids.push((await services.database.user.findUniqueOrThrow({ where: { username } })).id)
    const browser = await type.launch({ headless: true })
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      const errors = [], requests = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) requests.push(request.url()) })
      await page.goto(origin)
      await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
      await page.getByText(/Verification and recovery links expire within one hour/).waitFor()
      await page.screenshot({ path: join(evidence, `${name}-account.png`), fullPage: true })
      await page.getByLabel('Username or email', { exact: true }).fill(username)
      await page.getByLabel('Password', { exact: true }).fill(password)
      const signedIn = page.waitForResponse(response => response.url() === `${origin}/api/auth/sign-in/identity` && response.request().method() === 'POST')
      await page.getByRole('button', { name: /^Sign in/ }).click()
      const signInResponse = await signedIn
      assert.equal(signInResponse.status(), 200, `${name}: hosted sign-in failed; Retry-After=${signInResponse.headers()['retry-after'] ?? 'not supplied'}`)
      await page.getByRole('heading', { name: 'A little wander. A world of your own.', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
      await page.getByRole('link', { name: 'Account settings', exact: true }).click()
      await page.getByRole('heading', { name: 'Account settings', exact: true }).waitFor()
      assert.equal(await page.getByRole('link', { name: /local inbox/i }).count(), 0)
      await page.getByRole('link', { name: 'My stages', exact: true }).click()
      await page.getByLabel('Name a new stage').fill(`${name} hosted build fixture`)
      const created = page.waitForResponse(response => response.url().endsWith('/api/v1/drafts') && response.request().method() === 'POST')
      await page.getByRole('button', { name: /Create stage/ }).click()
      const draft = await (await created).json()
      await page.getByRole('button', { name: 'Save draft' }).waitFor()
      await page.getByLabel('Import level JSON').setInputFiles(join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json'))
      await page.getByRole('status').filter({ hasText: 'Imported as an editable V2 document.' }).waitFor()
      await page.getByRole('button', { name: 'Save draft' }).click()
      await page.getByText('Saved to the database · revision 2').waitFor()
      await page.goto(`${origin}/projects/${draft.id}`)
      await page.getByRole('button', { name: 'Save draft' }).waitFor()
      const runtime = page.waitForResponse(response => /\/assets\/desktop-runtime-[a-f0-9]{16}\.js$/.test(response.url()))
      await page.getByRole('button', { name: 'Play here' }).click()
      const loaded = await runtime
      assert.equal(loaded.status(), 200)
      assert.match(loaded.headers()['cache-control'], /immutable/)
      await waitForPlayableRuntime(page)
      await page.screenshot({ path: join(evidence, `${name}-playtest.png`), fullPage: true })
      await page.getByRole('button', { name: 'Return to editor', exact: true }).click()
      await page.screenshot({ path: join(evidence, `${name}-editor.png`), fullPage: true })
      assert.ok(requests.length > 5)
      assert.ok(requests.every(url => new URL(url).origin === origin))
      assert.deepEqual(errors, [])
      results.push({ browser: name, productionBundle: true, sameOrigin: true, editorSaveReload: true, hashedRuntimeRendered: true, realEmail: false, physicalPhone: false })
      console.log(`${name}: production build, same-origin API, editor save/reload and hashed Dart runtime passed`)
    } finally { await browser.close() }
  }
  await writeFile(join(evidence, 'results.json'), JSON.stringify(results, null, 2))
} finally {
  try { await services.database.user.deleteMany({ where: { id: { in: ids } } }) }
  finally { await app.close(); await rm(directory, { recursive: true, force: true }) }
}
