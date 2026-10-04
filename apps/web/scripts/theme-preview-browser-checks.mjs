import { selectPaperOption } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { LEVEL_THEMES } from '../../../packages/contracts/dist/index.js'
import { installPreviewBrowserFixture, previewGallery } from './preview-browser-fixture.mjs'

async function session(browser, origin, apiOrigin, gallery, onSession, beforeNavigation) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })
  const page = await context.newPage(), errors = [], blocked = [], responses = []
  page.setDefaultTimeout(30000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => { if (response.url().startsWith(origin + '/art/')) responses.push({ path: new URL(response.url()).pathname, status: response.status() }) })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if ([origin, apiOrigin].includes(url.origin) || ['data:', 'blob:'].includes(url.protocol)) await route.continue()
    else { blocked.push(url.origin + url.pathname); await route.abort() }
  })
  const fixture = await installPreviewBrowserFixture(page, origin, apiOrigin, gallery)
  await page.addInitScript(() => {
    window.__previewImageDraws = {}
    window.__previewMountainDraws = {}
    window.__previewPaintCounts = {}
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      const label = this.canvas.getAttribute('aria-label')
      if (label?.includes('preview:')) window.__previewPaintCounts[label] = (window.__previewPaintCounts[label] ?? 0) + 1
      return clear.apply(this, args)
    }
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      const label = this.canvas.getAttribute('aria-label')
      if (label?.includes('preview:') && args[0]?.width === 2050) window.__previewMountainDraws[label] = (window.__previewMountainDraws[label] ?? 0) + 1
      if (label?.includes('preview:') && args[0] instanceof HTMLImageElement) {
        const paths = window.__previewImageDraws[label] ??= []
        const path = new URL(args[0].src, location.href).pathname
        if (!paths.includes(path)) paths.push(path)
      }
      return original.apply(this, args)
    }
  })
  const current = { context, page, fixture, errors, blocked, responses }
  onSession(current)
  await beforeNavigation?.(page)
  await page.goto(origin + '/projects', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Name a new stage', { exact: true }).waitFor()
  await page.waitForFunction(() => !document.querySelector('.new-stage button[type="submit"]')?.disabled)
  return current
}

async function pixels(canvas) {
  const value = await canvas.evaluate(node => {
    const context = node.getContext('2d'), pixels = context.getImageData(0, 0, node.width, node.height).data
    const colours = new Set()
    for (let i = 0; i < pixels.length; i += 4 * 23) if (pixels[i + 3]) colours.add([pixels[i], pixels[i + 1], pixels[i + 2]].join(','))
    return { width: node.width, height: node.height, colours: colours.size, png: node.toDataURL() }
  })
  assert.ok(value.width > 0 && value.height > 0 && value.colours > 1, 'Real static renderer produced nonempty varied pixels.')
  return { width: value.width, height: value.height, sampledColours: value.colours, sha256: createHash('sha256').update(value.png).digest('hex') }
}

async function creationPreviewBounds(page) {
  const form = await page.locator('.new-stage').boundingBox(), illustration = await page.locator('.new-stage .static-map-preview').boundingBox()
  assert.ok(form && illustration)
  assert.ok(illustration.y >= form.y && illustration.y + illustration.height <= form.y + form.height + 1, 'The complete scene illustration and fallback fit the creation form.')
  const controls = []
  for (const name of ['Name a new stage', 'Theme', 'Scene']) {
    const rectangle = await page.getByLabel(name, { exact: true }).boundingBox()
    assert.ok(rectangle)
    const disjoint = rectangle.x + rectangle.width <= illustration.x || illustration.x + illustration.width <= rectangle.x || rectangle.y + rectangle.height <= illustration.y || illustration.y + illustration.height <= rectangle.y
    assert.ok(disjoint, 'The scene illustration must not cover the ' + name + ' control.')
    controls.push({ name, rectangle })
  }
  const button = await page.locator('.new-stage button[type="submit"]').boundingBox()
  assert.ok(button && illustration.x + illustration.width <= button.x, 'The illustration does not cover Create stage.')
  return { form, illustration, controls, createButton: button }
}

export async function runPreviewScenarios({ browserName, browser, origin, apiOrigin, scenes, source, evidence, root, onResult, shouldSkip = () => false }) {
  const capture = async (locator, name) => { const path = join(evidence, browserName + '-' + name + '.png'); await locator.screenshot({ path }); return relative(root, path) }
  const run = async (scenario, work) => {
    if (shouldSkip(scenario)) return
    const result = { browser: browserName, scenario, status: 'running', checks: [], screenshots: [] }
    let current
    try {
      current = await work(result, value => { current = value })
      assert.deepEqual(current.errors, [], 'No unhandled page errors.')
      assert.deepEqual(current.blocked, [], 'No requests escaped the isolated fixture origins.')
      result.status = 'passed'
    } catch (error) {
      result.status = 'failed'; result.error = error instanceof Error ? error.message : String(error)
      if (current) {
        result.pageErrors = current.errors; result.blockedRequests = current.blocked; result.transport = current.fixture.metrics
        try { result.failureState = await current.page.evaluate(() => ({ url: location.href, cards: document.querySelectorAll('.stage-card').length, text: document.body.innerText.slice(0, 8000) })); result.screenshots.push(await capture(current.page, scenario + '-failure')) } catch {}
      }
    } finally {
      await current?.context.close()
      await onResult(result)
    }
  }

  await run('creation-scene-previews', async (result, onSession) => {
    const current = await session(browser, origin, apiOrigin, { records: [] }, onSession)
    // Keep the context available to cleanup even when a check throws.
    try {
      result.scenes = []
      for (const scene of scenes) {
        const { page } = current, label = LEVEL_THEMES[scene.id].label
        await selectPaperOption(page.getByLabel('Theme', { exact: true }), scene.pack)
        await selectPaperOption(page.getByLabel('Scene', { exact: true }), scene.id)
        const canvas = page.getByRole('img', { name: 'Scene artwork preview: ' + label, exact: true })
        await canvas.waitFor({ state: 'visible' })
        await page.waitForFunction(name => window.__previewImageDraws[name]?.length > 0 || window.__previewMountainDraws[name] > 0, 'Scene artwork preview: ' + label)
        const rendered = await pixels(canvas)
        const imagePaths = await page.evaluate(name => window.__previewImageDraws[name] ?? performance.getEntriesByType('resource').map(resource => new URL(resource.name).pathname).filter(path => path.startsWith('/art/alpine-mountain-modules/')), 'Scene artwork preview: ' + label)
        assert.ok(imagePaths.some(path => path.startsWith('/art/')), 'Selected scene uses existing artwork.')
        assert.equal(await page.getByRole('combobox', { name: 'Scene', exact: true }).getAttribute('value'), scene.id)
        result.scenes.push({ scene: scene.id, label, rendered, imagePaths, geometry: await creationPreviewBounds(page) })
        result.screenshots.push(await capture(page.locator('.new-stage'), 'create-preview-' + scene.id))
      }
      const image = id => result.scenes.find(scene => scene.scene === id)?.rendered.sha256
      for (const [a, b] of [['glowworm-cave', 'glowworm-outdoor'], ['alpine-rain', 'alpine-snow'], ['round-door-pastoral', 'round-door-volcanic']]) {
        if (image(a) && image(b)) assert.notEqual(image(a), image(b), 'Different explicit scenes change actual canvas pixels.')
      }
      assert.equal(current.fixture.metrics.requests.length, 0, 'Creation appearance does not download any private draft.')
      result.checks.push('All requested Theme/Scene choices rendered real artwork before Create; representative scene pairs have different actual canvas pixels. No stage was created.')
      return current
    } catch (error) { throw error }
  })

  await run('saved-card-previews-and-retry', async (result, onSession) => {
    const gallery = previewGallery(source, scenes), current = await session(browser, origin, apiOrigin, gallery, onSession)
    try {
      const fixturePath = join(evidence, 'fixtures', browserName + '-saved-preview-gallery.json')
      await writeFile(fixturePath, JSON.stringify(gallery, null, 2) + '\n'); result.fixture = relative(root, fixturePath)
      const { page, fixture } = current
      result.cards = []
      for (let index = 0; index < gallery.records.length; index++) {
        const listed = gallery.records[index], record = listed.id === gallery.newer.id ? gallery.newer : listed
        const card = page.locator('.stage-card').nth(index)
        await card.scrollIntoViewIfNeeded()
        if ([gallery.unavailable.id, gallery.invalidHash.id].includes(listed.id)) {
          await card.getByText('Saved map preview unavailable.', { exact: true }).waitFor()
          assert.equal(await card.getByRole('button', { name: 'Open stage', exact: true }).isEnabled(), true, 'A preview failure does not disable Open stage.')
          result.screenshots.push(await capture(card, 'saved-preview-failure-' + index))
          await card.getByRole('button', { name: 'Retry saved preview', exact: true }).click()
        }
        const canvas = card.getByRole('img', { name: 'Saved map preview: ' + record.title, exact: true })
        await canvas.waitFor({ state: 'visible' })
        await card.getByRole('heading', { name: record.title, exact: true }).waitFor()
        const label = LEVEL_THEMES[record.document.themeId].label
        assert.equal(await card.locator('.stage-meta').innerText(), label + ' · Revision ' + record.revision, 'The image and metadata identify the same hash-checked server document.')
        const overview = record.document.dimensions.width === 1024 || record.document.dimensions.height === 1024
        assert.match(await card.locator('figcaption').innerText(), overview ? /^Whole map overview/ : /^Saved map/)
        const rendered = await pixels(canvas)
        result.cards.push({ title: record.title, themeId: record.document.themeId, revision: record.revision, contentHash: record.contentHash, dimensions: record.document.dimensions, overview, rendered, reads: fixture.reads.get(record.id) })
        result.screenshots.push(await capture(card, 'saved-preview-' + (record.document.themeId ?? index) + '-' + index))
      }
      await page.locator('.stage-card').first().scrollIntoViewIfNeeded()
      await page.locator('.stage-card').first().getByRole('img').waitFor({ state: 'visible' })
      assert.equal(fixture.reads.get(gallery.records[0].id), 1, 'Revisiting an in-cache card reuses its validated document.')
      const alpineRecords = gallery.records.filter(record => record.title.startsWith('Saved preview') && record.document.assetPackId === 'alpine-gouache-v1')
      await page.locator('.stage-card').nth(gallery.records.indexOf(alpineRecords[0])).scrollIntoViewIfNeeded()
      for (const record of alpineRecords) await page.getByRole('img', { name: 'Saved map preview: ' + record.title, exact: true }).waitFor({ state: 'visible' })
      // Let ResizeObserver's final geometry paint finish, then observe several
      // idle frames while four explicit mountain scenes remain mounted.
      await page.evaluate(async () => { for (let frame = 0; frame < 6; frame++) await new Promise(resolve => requestAnimationFrame(resolve)) })
      result.alpineIdlePaints = await page.evaluate(async titles => {
        const labels = titles.map(title => 'Saved map preview: ' + title)
        const before = Object.fromEntries(labels.map(label => [label, window.__previewPaintCounts[label] ?? 0]))
        for (let frame = 0; frame < 12; frame++) await new Promise(resolve => requestAnimationFrame(resolve))
        return labels.map(label => ({ label, before: before[label], after: window.__previewPaintCounts[label] ?? 0 }))
      }, alpineRecords.map(record => record.title))
      for (const counts of result.alpineIdlePaints) assert.equal(counts.after, counts.before, 'Completed Alpine snapshots do not repaint each other after cache eviction.')
      result.screenshots.push(await capture(page, 'saved-alpine-snapshots-idle'))
      assert.ok(fixture.metrics.maxActiveReads <= 2, 'At most two saved-preview GETs are in flight.')
      assert.ok(fixture.metrics.maxActiveReads > 0)
      result.transport = fixture.metrics
      result.checks.push('Eight explicit saved scenes and both extreme aspect ratios rendered; low-detail views name Whole map overview. Newer GET revision updated title, Scene, revision and picture together. GET and hash failures kept Open usable and recovered through Retry saved preview. Account cache reused a revisited record; at most two GETs overlapped. Four completed Alpine snapshots remained mounted without idle redraws after the shared bounded cache cycled through all scenes.')
      return current
    } catch (error) { throw error }
  })

  await run('artwork-preview-failure-and-retry', async (result, onSession) => {
    let failed = false
    const current = await session(browser, origin, apiOrigin, { records: [] }, onSession, async page => {
      await page.route(origin + '/art/glowworm/manifest.json', async route => {
        if (!failed) { failed = true; await route.fulfill({ status: 503, body: 'Synthetic artwork failure' }) }
        else await route.continue()
      })
    })
    try {
      await selectPaperOption(current.page.getByLabel('Theme', { exact: true }), 'glowworm-gouache-v1')
      const preview = current.page.locator('.new-stage .static-map-preview')
      await preview.getByText('Artwork preview unavailable.', { exact: true }).waitFor()
      assert.equal(await current.page.locator('.new-stage button[type="submit"]').isEnabled(), true, 'Artwork failure does not block creation.')
      result.failureGeometry = await creationPreviewBounds(current.page)
      result.screenshots.push(await capture(current.page.locator('.new-stage'), 'artwork-preview-failure'))
      await preview.getByRole('button', { name: 'Retry artwork preview', exact: true }).click()
      await preview.getByRole('img').waitFor({ state: 'visible' })
      result.renderedAfterRetry = await pixels(preview.getByRole('img'))
      result.recoveredGeometry = await creationPreviewBounds(current.page)
      result.screenshots.push(await capture(current.page.locator('.new-stage'), 'artwork-preview-recovered'))
      assert.equal(failed, true)
      result.assetResponses = current.responses
      result.checks.push('Synthetic atlas-manifest failure displayed an actionable fallback, retained Create stage, and redrew real artwork after Retry artwork preview.')
      return current
    } catch (error) { throw error }
  })
}
