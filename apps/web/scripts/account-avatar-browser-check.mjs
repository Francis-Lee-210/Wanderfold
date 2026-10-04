// Live browser acceptance: use only the dedicated loopback test database and disposable identities.
// Start API/Web on 3013/5183, then run this script from the repository root.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
import { chromium } from 'playwright'
import pg from 'pg'
loadEnvFile('.env.local')
const database = new URL(process.env.TEST_DATABASE_URL)
assert.equal(database.hostname, '127.0.0.1'); assert.equal(database.pathname, '/swaybound_test')
const web = 'http://127.0.0.1:5183', api = 'http://127.0.0.1:3013'
const evidence = 'docs/evidence/2026-10-04-account-avatars'
const pool = new pg.Pool({ connectionString: database.href })
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 })
context.setDefaultTimeout(15000)
const username = `avatar_${randomUUID().slice(0, 8)}`, password = `Avatar-fixture-734-${randomUUID()}!`
let userId
const checks = [], errors = []
const page = await context.newPage()
context.on('page', tab => tab.on('pageerror', error => errors.push(error.message)))
page.on('pageerror', error => errors.push(error.message))
async function request(path, data, method = 'POST') {
  const response = await context.request.fetch(api + path, { method, headers: { Origin: web, ...(userId ? { 'X-Swaybound-Account': userId } : {}) }, ...(data === undefined ? {} : { data }) })
  assert.equal(response.ok(), true, `${method} ${path}: ${response.status()}`)
  return response.json()
}
async function portrait(tab, id, selector = '.site-account img') {
  await tab.waitForFunction(({ selector, id }) => [...document.querySelectorAll(selector)].length > 0 && [...document.querySelectorAll(selector)].every(img => img.getAttribute('src') === `/avatars/v1/${id}.webp` && img.complete && img.naturalWidth > 0), { selector, id })
}
async function openPicker(tab) { await tab.getByRole('button', { name: 'Change avatar' }).click(); await tab.getByRole('dialog', { name: 'Choose your avatar' }).waitFor() }
async function save(tab, name, id) {
  await openPicker(tab)
  await tab.getByRole('radio', { name, exact: true }).check()
  await tab.getByRole('button', { name: 'Save avatar', exact: true }).click()
  await tab.getByRole('dialog').waitFor({ state: 'hidden' })
  await portrait(tab, id)
}
try {
  await mkdir(evidence, { recursive: true })
  await request('/api/auth/sign-up/identity', { username, name: 'Rowan · Traveller', password })
  userId = (await pool.query('SELECT id FROM "user" WHERE username = $1', [username])).rows[0].id
  await request('/api/auth/sign-in/identity', { identifier: username, password })
  await request('/api/v1/author-profile', { expectedRevision: 0, displayName: 'Rowan · Traveller', bio: 'Collecting moments from the journey.' }, 'PUT')
  const post = await request('/api/v1/community/forum/posts', { requestId: randomUUID(), title: 'A favourite moment from the journey', body: 'The evening sky over Tekapo made this a journey to remember.', linkedPublicationId: null, linkedVersionId: null })
  await page.goto(`${web}/account`)
  await portrait(page, 'app-icon')
  const community = await context.newPage(); await community.goto(`${web}/community/forum/posts/${post.post.id}`)
  const desk = await context.newPage(); await desk.goto(`${web}/community/authoring`)
  await desk.getByLabel('About your stages').fill('Keep this unsaved biography')
  await page.bringToFront()
  await openPicker(page)
  assert.equal(await page.getByRole('radio').count(), 32)
  await page.waitForFunction(() => [...document.querySelectorAll('.avatar-option img')].every(img => img.complete && img.naturalWidth === 256 && img.naturalHeight === 256))
  assert.equal(await page.getByRole('button', { name: 'Save avatar', exact: true }).isDisabled(), true)
  await page.screenshot({ path: `${evidence}/desktop-picker.png` })
  await page.getByRole('button', { name: '5-4', exact: true }).click()
  assert.equal(await page.getByRole('radio').count(), 11)
  await page.screenshot({ path: `${evidence}/desktop-chapter54.png` })
  await page.getByRole('radio', { name: 'The Final Door', exact: true }).check()
  assert.equal((await request('/api/v1/me', undefined, 'GET')).avatarId, 'app-icon')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'Change avatar' }).evaluate(button => document.activeElement === button), true)
  checks.push('32 loaded square exports; 5-4 includes 10 scenes plus default; preview/cancel do not save; focus returns')
  await save(page, 'Tekapo Stars', '53-tekapo')
  await portrait(community, '53-tekapo')
  await portrait(community, '53-tekapo', '.community-main .avatar-name img')
  await portrait(desk, '53-tekapo', '.community-profile img')
  assert.equal(await desk.getByLabel('About your stages').inputValue(), 'Keep this unsaved biography')
  checks.push('Saving updates account, existing forum post and author portrait across three tabs without discarding biography')
  await page.screenshot({ path: `${evidence}/desktop-account.png`, fullPage: true })
  await community.screenshot({ path: `${evidence}/desktop-community.png`, fullPage: true })
  await page.reload(); await portrait(page, '53-tekapo')
  await openPicker(page); assert.equal(await page.getByRole('radio', { name: 'Tekapo Stars', exact: true }).isChecked(), true)
  await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'hidden' })
  // A fresh cookie session reads the persisted choice, not browser storage.
  await request('/api/auth/sign-out', {})
  await request('/api/auth/sign-in/identity', { identifier: username, password })
  await page.reload(); await portrait(page, '53-tekapo')
  checks.push('Selection persists through page reload and a fresh signed-in session; Escape closes the picker')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: `${evidence}/mobile-account.png`, fullPage: true })
  await openPicker(page)
  await page.getByRole('button', { name: '5-3', exact: true }).click()
  await page.getByRole('radio', { name: 'Sky Tower Lookout', exact: true }).check()
  const dimensions = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth, dialog: document.querySelector('[role=dialog]').getBoundingClientRect().toJSON(), footer: document.querySelector('.avatar-picker-footer').getBoundingClientRect().toJSON(), circle: getComputedStyle(document.querySelector('.avatar-option img')).borderRadius }))
  assert.ok(dimensions.page <= dimensions.viewport)
  assert.ok(dimensions.dialog.x >= 0 && dimensions.dialog.right <= dimensions.viewport)
  assert.ok(dimensions.footer.bottom <= 844)
  assert.ok(await page.getByRole('button', { name: 'Save avatar', exact: true }).evaluate(button => { const rect = button.getBoundingClientRect(); return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button') === button }))
  assert.equal(dimensions.circle, '50%')
  assert.ok((await page.getByRole('button', { name: 'Save avatar', exact: true }).boundingBox()).height <= 52)
  await page.screenshot({ path: `${evidence}/mobile-picker.png` })
  await page.getByRole('button', { name: 'Save avatar', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' }); await portrait(page, '53-tower')
  await save(page, 'App icon (default)', 'app-icon')
  assert.equal((await request('/api/v1/me', undefined, 'GET')).avatarId, 'app-icon')
  assert.equal((await pool.query('SELECT image FROM "user" WHERE id = $1', [userId])).rows[0].image, null)
  checks.push('390px layout has no horizontal overflow; circular portraits and save controls fit; default restores null storage')
  assert.deepEqual(errors, [])
  await writeFile(`${evidence}/browser-results.json`, JSON.stringify({ browser: await browser.version(), realApi: true, database: 'dedicated loopback swaybound_test', checks, pageErrors: errors, dimensions }, null, 2) + '\n')
  console.log(`PASS: ${checks.length} live browser scenarios; screenshots in ${evidence}`)
} finally {
  await context.close(); await browser.close()
  // Delete only the identity created by this invocation (its owned records cascade).
  if (userId) { await pool.query('DELETE FROM forum_post WHERE author_user_id = $1', [userId]); await pool.query('DELETE FROM "user" WHERE id = $1', [userId]) }
  await pool.end()
}
