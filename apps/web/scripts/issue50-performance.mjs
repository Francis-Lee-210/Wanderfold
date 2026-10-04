import assert from 'node:assert/strict'
import { cpus, totalmem } from 'node:os'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { componentDefaults, createLevelV2, parseLevelV2, validateLevelV2 } from '@journalocracy/contracts'
import { MEASUREMENT_VERSION, measure, preparePlayAction, waitForPlayableRuntime } from './issue50-browser-utils.mjs'

const webRoot = process.env.ISSUE50_WEB_ROOT ?? fileURLToPath(new URL('..', import.meta.url))
const output = process.env.ISSUE50_PERFORMANCE_OUTPUT ?? fileURLToPath(new URL('../../../docs/evidence/2026-09-29-issue50/performance.json', import.meta.url))
const measurementHarnessSha256 = createHash('sha256')
  .update(await readFile(new URL(import.meta.url)))
  .update(await readFile(new URL('./issue50-browser-utils.mjs', import.meta.url)))
  .digest('hex')
const component = (kind, id, x, y, width = 1, height = 1) => ({ id, kind, definitionVersion: 1, x, y, width, height, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] })
function maximum() {
  const width = 128, height = 64, count = width * height
  const arches = []
  for (let y = 0; y <= 60; y += 3) for (let x = 0; x <= 120; x += 6) arches.push(component('lowArch', `arch-${arches.length}`, x, y, 5, 2))
  const candidate = { ...createLevelV2('Maximum contract-valid map'), dimensions: { width, height, tileSize: 32 }, terrain: Array(count).fill('empty'), decorations: { back: Array(count).fill('none'), front: Array(count).fill('none') }, entities: [component('playerSpawn', 'spawn', 2, 62), component('goal', 'goal', 125, 62), ...arches.slice(0, 254)] }
  const document = parseLevelV2(candidate)
  assert.deepEqual(validateLevelV2(document, 'playable'), [])
  return document
}
const representative = parseLevelV2(JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8')))
assert.deepEqual(validateLevelV2(representative, 'playable'), [])
const fixtures = [['representative', representative], ['maximum', maximum()]]
// Each checkout installs its own locked application dependencies. The corrected
// measurement harness and browser stay fixed, while validators remain local.
const contractsEntry = resolve(webRoot, '../../packages/contracts/dist/index.js')
const server = await createServer({ root: webRoot, logLevel: 'error', resolve: { alias: { '@journalocracy/contracts': contractsEntry } }, server: { host: '127.0.0.1', port: 0 } })
let browser
const records = []
async function tile(page, document) {
  const canvas = page.locator('.stage-column canvas').first()
  const box = await canvas.boundingBox(); assert.ok(box)
  const width = document.dimensions.width, height = document.dimensions.height
  const scale = Math.max(.15, Math.min(1.8, (box.width - 64) / (width * 32), (box.height - 64) / (height * 32)))
  return { x: (box.width - width * 32 * scale) / 2 + (width - 3 + .5) * 32 * scale, y: (box.height - height * 32 * scale) / 2 + (height - 4 + .5) * 32 * scale }
}
try {
  browser = await chromium.launch({ headless: true })
  await server.listen()
  const address = server.httpServer.address(); assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (let sample = 1; sample <= 3; sample++) for (const [name, document] of fixtures) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    try {
      await installAccountBrowserFixture(page, origin)
      await page.goto(origin + '/projects')
      await page.getByRole('button', { name: /Open stage/ }).click()
      await page.getByLabel('Import level JSON').setInputFiles({ name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)) })
      await page.getByText('Imported as an editable V2 document.').waitFor()
      const undo = page.getByRole('button', { name: /Undo/ })
      if (await undo.getAttribute('title') === 'Update moving mechanisms') await undo.click()
      // Prepare the same dimension controls before timing. Newer editor
      // disclosures should not change the action being compared with baseline.
      if (!await page.getByLabel('Map columns').isVisible()) {
        await page.locator('.resize-panel > summary').click()
        if (!await page.getByLabel('Map columns').isVisible()) await page.locator('.resize-advanced > summary').click()
      }
      const point = await tile(page, document)
      const category = page.getByRole('tab', { name: 'Journey' })
      const building = page.getByRole('tab', { name: /^Building blocks(?: \/ decor)?$/ })
      for (let i = 0; i < 3; i++) { await category.click(); await building.click() }
      const frame = await page.evaluate(async () => {
        const intervals = []; let previous = performance.now()
        await new Promise(resolve => { let frames = 0; function next(now) { intervals.push(now - previous); previous = now; if (++frames < 120) requestAnimationFrame(next); else resolve() } requestAnimationFrame(next) })
        const sorted = intervals.slice(1).sort((a, b) => a - b)
        return { medianMs: sorted[Math.floor(sorted.length / 2)], p95Ms: sorted[Math.floor(sorted.length * .95)], maxMs: sorted.at(-1) }
      })
      const observations = {}
      observations.category = await measure(page, async () => { await category.click(); await page.getByRole('tab', { name: 'Journey', selected: true }).waitFor() })
      observations.paint = await measure(page, async () => {
        await building.click()
        await page.getByRole('button', { name: 'Earth' }).click()
        await page.getByRole('button', { name: 'Brush tool' }).click()
        await page.locator('.stage-column canvas').first().click({ position: point })
        await page.evaluate(() => new Promise(requestAnimationFrame))
      })
      observations.undo = await measure(page, async () => { await page.getByRole('button', { name: /Undo/ }).click(); await page.evaluate(() => new Promise(requestAnimationFrame)) })
      observations.dragPreview = await measure(page, async () => {
        await page.getByPlaceholder('Search palette…').fill('Low limestone arch')
        const button = page.getByRole('button', { name: /^Low limestone arch/ }); const source = await button.boundingBox(); const target = await page.locator('.stage-column canvas').first().boundingBox(); assert.ok(source && target)
        await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2); await page.mouse.down()
        await page.mouse.move(target.x + point.x, target.y + point.y, { steps: 3 })
        await page.evaluate(() => new Promise(requestAnimationFrame))
        await page.mouse.up(); await page.getByPlaceholder('Search palette…').fill('')
      })
      observations.resizePreview = await measure(page, async () => {
        const proposed = document.dimensions.width === 128 ? 127 : document.dimensions.width + 1
        await page.getByLabel('Map columns').fill(String(proposed))
        await page.getByRole('button', { name: 'Preview size' }).click()
        // Both the historical origin-zero UI and the new window preview report
        // these dimensions; require the proposed-boundary paragraph in either.
        await page.locator('.resize-analysis').getByText(new RegExp(`^Proposed boundary:.*${proposed} × ${document.dimensions.height} cells\\.$`)).waitFor()
        await page.getByRole('button', { name: 'Cancel resize' }).click()
      })
      const play = await preparePlayAction(page)
      observations.previewOpening = await measure(page, async () => {
        await play.click()
        await waitForPlayableRuntime(page)
      })
      await page.getByRole('dialog').getByRole('button', { name: /^Return to editor(?: ↗)?$/ }).click()
      records.push({ sample, fixture: name, dimensions: document.dimensions, objects: document.entities.length, bytes: Buffer.byteLength(JSON.stringify(document)), observations, frameMs: frame })
      console.log(`sample ${sample} ${name}: measured ${document.dimensions.width}x${document.dimensions.height}, ${document.entities.length} objects`)
    } finally { await page.close() }
  }
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, JSON.stringify({ measurementVersion: MEASUREMENT_VERSION, measurementHarnessSha256, measuredAt: new Date().toISOString(), dependencyLockSha256: createHash('sha256').update(await readFile(resolve(webRoot, '../../package-lock.json'))).digest('hex'), sourceRevision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: webRoot, encoding: 'utf8' }).trim(), environment: { platform: process.platform, node: process.version, cpu: cpus()[0].model, logicalCores: cpus().length, totalMemoryGiB: Math.round(totalmem() / 2 ** 30), browser: 'Chromium', browserVersion: browser.version(), mode: 'Vite development, headless, 1440x900' }, procedure: 'Three fresh-page samples per playable contract-valid fixture; three category warm-ups; 120 idle requestAnimationFrame callbacks. Each action owns and cancels its frame sampler, including on failure. Response times include Playwright automation. Preview opening requires session UI, drawn canvas pixels and no dialog error, followed by two animation frames; it is not dialog-shell opening. No configured network throttle. This harness does not enforce numeric performance budgets.', records }, null, 2) + '\n')
} finally { await browser?.close(); await server.close() }
