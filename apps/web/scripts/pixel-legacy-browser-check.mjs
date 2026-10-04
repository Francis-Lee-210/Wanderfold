import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { COMPONENTS, componentDefaults, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = process.env.PIXEL_LEGACY_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-04-web-paper-retirement/checks/pixel-legacy')
const apiOrigin = 'http://127.0.0.1:39965'
const source = JSON.parse(await readFile(join(root, 'docs/evidence/2026-09-08-editor/authored-map.v2.json'), 'utf8'))
const slope = { id: 'pixel-slope', kind: 'slope', definitionVersion: COMPONENTS.slope.version, x: 6, y: 14, width: 4, height: 3, rotation: 0, parameters: componentDefaults('slope'), binding: null, activation: null, track: [] }
const document = parseLevelV2({ ...source, title: 'Legacy Pixel geometry · isolated check', assetPackId: 'pixel-ruins-v1', entities: [...source.entities, slope] })
const before = JSON.stringify(document)
const server = await createServer({ root: join(root, 'apps/web'), logLevel: 'error', define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: 0 } })
const report = { status: 'running', boundary: 'One synthetic Pixel map in two browsers; intercepted account APIs, no real account/database/save/playtest.', results: [] }
async function frames(page) { await page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame) }) }
async function exportMap(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON', exact: true }).click()])
  return JSON.parse(await readFile(await download.path(), 'utf8'))
}
try {
  await mkdir(evidence, { recursive: true })
  await server.listen()
  const address = server.httpServer.address(); assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await engine.launch({ headless: true })
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
    const page = await context.newPage(), errors = [], requests = []
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => requests.push(request.url()))
    await page.addInitScript(() => {
      window.__pixelDraws = []
      const clear = CanvasRenderingContext2D.prototype.clearRect, fill = CanvasRenderingContext2D.prototype.fillRect
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') window.__pixelDraws = []
        return clear.apply(this, args)
      }
      CanvasRenderingContext2D.prototype.fillRect = function (...args) {
        if (this.canvas.getAttribute('aria-label') === 'Level map canvas') {
          const t = this.getTransform()
          window.__pixelDraws.push({ args, colour: this.fillStyle, transform: { a: t.a, d: t.d, e: t.e, f: t.f } })
        }
        return fill.apply(this, args)
      }
    })
    try {
      await installAccountBrowserFixture(page, origin, { apiOrigin })
      await page.goto(origin + '/projects')
      await page.getByRole('button', { name: 'Open stage', exact: true }).click()
      await page.getByLabel('Import level JSON').setInputFiles({ name: 'pixel.json', mimeType: 'application/json', buffer: Buffer.from(before) })
      await page.getByText('Imported as an editable V2 document.').waitFor()
      // The existing import action upgrades moving mechanisms as a separate
      // undo record. Undo that update before checking rendering immutability.
      const undo = page.getByRole('button', { name: /Undo/ })
      if (await undo.getAttribute('title') === 'Update moving mechanisms') await undo.click()
      await page.getByRole('button', { name: 'Select tool', exact: true }).click()
      const canvas = page.getByLabel('Level map canvas', { exact: true })
      await frames(page)
      const rendered = await canvas.evaluate(node => {
        const spawn = window.__pixelDraws.find(draw => draw.colour === '#14835e')
        if (!spawn) return null
        const { a, d, e, f } = spawn.transform, [x, y, width, height] = spawn.args
        const pixel = [...node.getContext('2d').getImageData(Math.floor(e + (x + width / 2) * a), Math.floor(f + (y + height / 2) * d), 1, 1).data]
        return { spawn, pixel, ratio: node.width / node.getBoundingClientRect().width }
      })
      assert.ok(rendered, 'Pixel spawn must be drawn, rather than a full-canvas availability notice')
      assert.deepEqual(rendered.pixel, [20, 131, 94, 255], 'The visible spawn pixels match the neutral geometry')
      const { a, d, e, f } = rendered.spawn.transform, [x, y, width, height] = rendered.spawn.args
      const point = { x: (e + (x + width / 2) * a) / rendered.ratio, y: (f + (y + height / 2) * d) / rendered.ratio }
      await canvas.click({ position: point })
      const selected = await exportMap(page)
      assert.deepEqual(selected, document, 'Selection leaves the imported document unchanged')
      const box = await canvas.boundingBox(); assert.ok(box)
      await page.mouse.move(box.x + point.x, box.y + point.y)
      await page.mouse.down()
      await page.mouse.move(box.x + point.x + a * 2 * 32 / rendered.ratio, box.y + point.y, { steps: 4 })
      await page.mouse.up()
      await frames(page)
      const moved = await exportMap(page), spawn = document.entities.find(entity => entity.kind === 'playerSpawn')
      assert.deepEqual(moved, { ...document, entities: document.entities.map(entity => entity.id === spawn.id ? { ...entity, x: entity.x + 2 } : entity) }, 'Only the selected spawn moves by two cells')
      const screenshot = join(evidence, `${name}-pixel-editor.png`)
      await page.screenshot({ path: screenshot, fullPage: true })
      // Export's existing status notice overlaps the lower controls. Exercise
      // their normal keyboard activation rather than forcing a pointer click.
      const zoomOut = page.getByRole('button', { name: 'Zoom out', exact: true })
      await zoomOut.focus()
      for (let i = 0; i < 12; i++) await zoomOut.press('Enter')
      await page.getByText('Overview · zoom in for detail', { exact: true }).waitFor()
      assert.deepEqual(await exportMap(page), moved, 'Overview zoom leaves the moved document unchanged')
      const fit = page.getByRole('button', { name: 'Fit map', exact: true })
      await fit.focus(); await fit.press('Enter')
      await page.getByText('Overview · zoom in for detail', { exact: true }).waitFor({ state: 'hidden' })
      assert.deepEqual(errors, [])
      assert.equal(requests.some(url => /\/art\/(?:paper|pixel)/.test(url)), false, 'No retired theme artwork is requested')
      report.results.push({ browser: name, status: 'passed', selectedWithoutMutation: true, movedCells: 2, overviewAndFit: true, noRetiredArtworkRequests: true, screenshot: relative(root, screenshot), screenshotSha256: createHash('sha256').update(await readFile(screenshot)).digest('hex') })
      console.log(`${name}: Pixel import, visible pixels, selection, move, overview and fit passed`)
    } finally { await context.close(); await browser.close() }
  }
  assert.equal(JSON.stringify(document), before)
  report.status = 'passed'
} catch (error) {
  report.status = 'failed'; report.error = error.message
  throw error
} finally {
  report.sourceHashes = Object.fromEntries(await Promise.all(['apps/web/src/editor/view/map-renderer.ts', 'apps/web/src/editor/view/map-overview.ts', 'apps/web/scripts/pixel-legacy-browser-check.mjs'].map(async path => [path, createHash('sha256').update(await readFile(join(root, path))).digest('hex')])))
  await writeFile(join(evidence, 'browser-results.json'), JSON.stringify(report, null, 2) + '\n')
  await server.close()
}
