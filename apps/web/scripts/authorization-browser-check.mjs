import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const evidence = process.env.AUTHORIZATION_EVIDENCE_DIRECTORY ?? process.env.EVIDENCE_DIR ?? fileURLToPath(new URL('../../../docs/evidence/2026-09-29-issue49/', import.meta.url))
const identity = { id: 'fixture-author', name: 'Fixture Author', email: 'author@swaybound.test', emailVerified: true, role: 'author' }
await mkdir(evidence, { recursive: true })

async function check(name, browserType, origin) {
  const browser = await browserType.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    let role = null
    let rejected = false
    await page.route('http://127.0.0.1:3000/**', async route => {
      const path = new URL(route.request().url()).pathname
      let status = 200
      let body = { items: [], nextCursor: null }
      if (path === '/api/v1/me') {
        if (role) body = { ...identity, role }
        else { status = 401; body = { code: 'UNAUTHENTICATED', message: 'Sign in to continue' } }
      } else if (path === '/api/v1/drafts') body = { drafts: [], nextCursor: null }
      else if (path === '/api/v1/moderation/submissions' && rejected) {
        status = 403; body = { code: 'MODERATOR_REQUIRED', message: 'A server-configured moderator is required' }
      }
      await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }, body: JSON.stringify(body) })
    })

    await page.goto(`${origin}/`)
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Browse published stages/ }).count(), 0)
    await page.goto(`${origin}/community`)
    await page.getByRole('heading', { name: 'No stages here yet.' }).waitFor()
    assert.equal(await page.getByRole('link', { name: 'Review table' }).count(), 0)

    role = 'author'
    await page.goto(`${origin}/projects`)
    await page.getByText('author@swaybound.test · Verified email · Signed in · Author').waitFor()
    assert.equal(await page.getByRole('link', { name: 'Review table' }).count(), 0)
    await page.screenshot({ path: join(evidence, `${name.toLowerCase()}-author.png`), fullPage: true })

    role = 'admin'
    await page.reload()
    await page.getByText('author@swaybound.test · Verified email · Signed in · Administrator').waitFor()
    assert.ok(await page.getByRole('link', { name: 'Review table' }).isVisible())
    await page.screenshot({ path: join(evidence, `${name.toLowerCase()}-admin.png`), fullPage: true })

    await page.goto(`${origin}/community/moderation`)
    await page.getByRole('heading', { name: 'Review table', exact: true }).waitFor()
    await page.getByText('No pending submissions in this queue.').waitFor()
    role = 'author'; rejected = true
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll('button')].find(item => item.textContent?.includes('Refresh queue'))
      return button !== undefined && !button.disabled
    })
    await page.getByRole('button', { name: 'Refresh queue' }).click()
    await page.getByRole('banner').getByText('Author', { exact: true }).waitFor()
    await page.getByText(/This area is for configured moderators/).waitFor()
    assert.equal(await page.getByRole('link', { name: 'Review table' }).count(), 0)

    role = null
    await page.goto(`${origin}/community/authoring`)
    await page.getByRole('heading', { name: 'Open your author’s desk.' }).waitFor()
    assert.deepEqual(errors, [], `${name}: browser errors`)
    console.log(`${name}: anonymous, author, admin, role change and expired session passed`)
  } finally { await browser.close() }
}

const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browserType] of [['Chromium', chromium], ['WebKit', webkit]]) await check(name, browserType, origin)
} finally { await server.close() }
