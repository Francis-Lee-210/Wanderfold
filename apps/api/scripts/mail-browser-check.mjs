import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { startMailPreview } from './preview-mail.mjs'

const evidence = fileURLToPath(new URL('../../../docs/evidence/2026-10-04-wanderfold-mail/', import.meta.url))
const { server, origin } = await startMailPreview(0)
let browser
const observations = []
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  await mkdir(evidence, { recursive: true })
  for (const width of [900, 390, 320]) {
    for (const [name, path, action] of [['verification', '/', 'Verify email'], ['email-change', '/email-change', 'Confirm email change'], ['password-reset', '/password-reset', 'Reset password']]) {
      const page = await browser.newPage({ viewport: { width, height: 980 } })
      await page.goto(`${origin}${path}`)
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'No horizontal overflow')
      const button = page.getByRole('link', { name: action, exact: true })
      assert.ok(await button.isVisible())
      const box = await button.boundingBox()
      assert.ok(box.height >= 44, 'Readable touch target')
      assert.equal(await page.locator('a').nth(1).getAttribute('href'), await button.getAttribute('href'))
      await page.screenshot({ path: `${evidence}/${name}-${width}.png`, fullPage: true })
      await button.click()
      assert.match(await page.locator('body').innerText(), /Preview only/)
      observations.push({ name, width, images: 'loaded', overflow: false, action: 'fictional preview destination reached' })
      await page.close()
    }
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 980 } })
  await page.route('**/mail/*.png', route => route.abort())
  await page.goto(origin)
  const button = page.getByRole('link', { name: 'Verify email', exact: true })
  assert.ok(await button.isVisible())
  assert.match(await page.locator('body').innerText(), /Wanderfold/)
  assert.match(await page.locator('body').innerText(), /expires within one hour/)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.screenshot({ path: `${evidence}/verification-images-blocked-390.png`, fullPage: true })
  await button.click()
  assert.match(await page.locator('body').innerText(), /Preview only/)
  observations.push({ name: 'verification', width: 390, images: 'blocked', action: 'fictional preview destination reached' })
  await writeFile(`${evidence}/browser-observations.json`, JSON.stringify({ browser: await browser.version(), observations, limitation: 'Browser HTML previews, not Gmail/Outlook/Apple Mail rendering or external delivery. Real auth is covered by separate PostgreSQL integration checks.' }, null, 2) + '\n')
  console.info(`Passed ${observations.length} email preview scenarios; evidence: ${evidence}`)
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
