import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { installAccountBrowserFixture } from '../../../../apps/web/scripts/account-browser-fixture.mjs'

const root = fileURLToPath(new URL('../../../../apps/web', import.meta.url))
const evidence = fileURLToPath(new URL('../merge-learn/', import.meta.url))
const report = { startedAt: new Date().toISOString(), base: '44e6fdc', previousHead: 'ee9ce40', environment: 'Isolated guest transport fixtures; no account service or app database', browsers: [] }
await mkdir(evidence, { recursive: true })
const server = await createServer({ root, configLoader: 'runner', envDir: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0, watch: null } })
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
async function fit(page, label) {
  const size = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }))
  assert.ok(size.content <= size.width + 1, `${label}: horizontal overflow ${JSON.stringify(size)}`)
}
try {
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await type.launch({ headless: true })
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await installAccountBrowserFixture(page, origin, { signedIn: false })
      const checks = []
      for (const [topic, expected] of [
        ['mechanism-avalanche', ['compact falling snowball', 'Choose Avalanche chute from the Alpine palette']],
        ['mechanism-climbWall', ['Use the phone climb controls', 'Place a climb wall from the Alpine palette']],
        ['tools', ['The Alpine palette includes climbing walls, pitons and hazards']],
        ['mechanism-fallZone', ['distance check can trigger in midair', 'explicit region in any theme']],
        ['mechanism-slideZone', ['New reaches allow Both', 'Legacy version 1 keeps its original rightward gesture', 'initially keeps Right']],
      ]) {
        await page.goto(`${origin}/learn#${topic}`)
        await page.locator(`#guide-title-${topic}`).waitFor()
        const content = await page.locator('.learn-article').innerText()
        for (const text of expected) assert.ok(content.includes(text), `${name} ${topic}: missing ${text}`)
        await fit(page, `${name} desktop ${topic}`)
        checks.push(`Deep link and merged guidance: ${topic}`)
        if (topic === 'mechanism-avalanche' || topic === 'mechanism-slideZone') {
          await page.screenshot({ path: `${evidence}/${name}-${topic}-1440.png`, fullPage: true })
        }
      }
      await page.getByRole('searchbox', { name: 'Search guides' }).fill('snowball')
      const match = page.locator('#learn-chapter-index a[href="/learn#mechanism-avalanche"]')
      await match.waitFor()
      await match.focus()
      await page.keyboard.press('Enter')
      await page.locator('#guide-title-mechanism-avalanche').waitFor()
      assert.equal(await page.locator('.learn-article').evaluate(node => document.activeElement === node), true)
      checks.push('Snowball search and keyboard chapter selection focus the article')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Browse chapters', exact: true }).click()
      await page.getByRole('searchbox', { name: 'Search guides' }).fill('fatal')
      await page.locator('#learn-chapter-index a[href="/learn#mechanism-fallZone"]').click()
      await page.locator('#guide-title-mechanism-fallZone').waitFor()
      assert.equal(await page.getByRole('button', { name: 'Browse chapters', exact: true }).getAttribute('aria-expanded'), 'false')
      assert.equal(await page.locator('.learn-article').evaluate(node => document.activeElement === node), true)
      await fit(page, `${name} mobile fallZone`)
      await page.screenshot({ path: `${evidence}/${name}-mechanism-fallZone-390.png`, fullPage: true })
      checks.push('390px chapter drawer, search, focus and overflow')
      assert.deepEqual(errors, [], `${name}: page errors`)
      report.browsers.push({ name, checks, pageErrors: errors })
      await page.close()
    } finally { await browser.close() }
  }
  report.finishedAt = new Date().toISOString()
  await writeFile(`${evidence}/results.json`, `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify(report))
} finally { await server.close() }
