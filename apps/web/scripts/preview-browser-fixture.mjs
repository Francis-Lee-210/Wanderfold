import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson, LEVEL_THEMES, parseLevelV2 } from '../../../packages/contracts/dist/index.js'

// Owner-bound transport data used only by the preview browser harness. No app
// state, local recovery draft, database or running account service is modified.
export function previewDocument(source, scene, title, width = 32, height = 18) {
  const terrain = Array(width * height).fill('empty')
  for (let x = 0; x < width; x++) terrain[(height - 2) * width + x] = 'solid'
  const document = { ...source, title, assetPackId: scene.pack, themeId: scene.id,
    dimensions: { width, height, tileSize: 32 }, terrain,
    decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
    channels: [], entities: [], links: [],
  }
  delete document.alpineBackground
  if (scene.pack === 'alpine-gouache-v1') document.alpineBackground = 'mountain-modules-v1'
  return parseLevelV2(document)
}

export function previewRecord(document, revision = 1, id = randomUUID()) {
  return { id, title: document.title, document, schemaVersion: 2, revision,
    contentHash: createHash('sha256').update(canonicalJson(document)).digest('hex'),
    archivedAt: null, createdAt: '2026-10-04T00:00:00Z', updatedAt: `2026-10-04T00:00:0${revision}Z` }
}

export function previewGallery(source, scenes) {
  const records = scenes.map(scene => previewRecord(previewDocument(source, scene, 'Saved preview · ' + scene.id)))
  records.push(previewRecord(previewDocument(source, scenes.find(scene => scene.id === 'glowworm-cave'), 'Whole map · 16 by 1024', 16, 1024)))
  records.push(previewRecord(previewDocument(source, scenes.find(scene => scene.id === 'round-door-pastoral'), 'Whole map · 1024 by 16', 1024, 16)))
  const advanced = previewRecord(previewDocument(source, scenes[0], 'Listed revision · cave'), 1)
  const newer = previewRecord(previewDocument(source, scenes.find(scene => scene.id === 'round-door-volcanic'), 'Updated revision · volcanic'), 2, advanced.id)
  records.push(advanced)
  const unavailable = previewRecord(previewDocument(source, scenes[0], 'Retry downloaded map'))
  const invalidHash = previewRecord(previewDocument(source, scenes.at(-1), 'Retry content hash'))
  records.push(unavailable, invalidHash)
  return { records, newer, unavailable, invalidHash,
    expectedLabels: Object.fromEntries(records.slice(0, scenes.length).map((record, index) => [record.id, LEVEL_THEMES[scenes[index].id].label])) }
}

export async function installPreviewBrowserFixture(page, origin, apiOrigin, gallery) {
  const account = { id: randomUUID(), name: 'Preview fixture author', email: 'preview-fixture@swaybound.test', emailVerified: true, role: 'author' }
  const reads = new Map(), metrics = { activeReads: 0, maxActiveReads: 0, requests: [] }
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-swaybound-account', 'access-control-allow-methods': 'GET,OPTIONS' }
  await page.route(`${apiOrigin}/**`, async route => {
    const request = route.request(), path = new URL(request.url()).pathname
    if (request.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return }
    let status = 200, value
    if (path === '/api/v1/me') value = account
    else if (path === '/api/v1/community/publications') value = { items: [], nextCursor: null }
    else if (path === '/api/v1/drafts') {
      assert.equal(request.headers()['x-swaybound-account'], account.id)
      value = { drafts: gallery.records.map(({ document: _document, ...summary }) => summary), nextCursor: null }
    } else if (path.startsWith('/api/v1/drafts/')) {
      assert.equal(request.headers()['x-swaybound-account'], account.id)
      assert.equal(request.method(), 'GET', 'Preview acceptance must not write fixture drafts.')
      const id = path.split('/').at(-1), count = (reads.get(id) ?? 0) + 1
      reads.set(id, count); metrics.requests.push({ id, attempt: count })
      metrics.activeReads++; metrics.maxActiveReads = Math.max(metrics.maxActiveReads, metrics.activeReads)
      try {
        // Keep enough overlap to observe the real max-two preview scheduler.
        await new Promise(resolve => setTimeout(resolve, 80))
        value = id === gallery.newer?.id ? gallery.newer : gallery.records.find(record => record.id === id)
        if (!value) { status = 404; value = { code: 'NOT_FOUND', message: 'Fixture not found' } }
        else if (id === gallery.unavailable?.id && count === 1) { status = 503; value = { code: 'PREVIEW_UNAVAILABLE', message: 'Synthetic first-read failure' } }
        else if (id === gallery.invalidHash?.id && count === 1) value = { ...value, contentHash: '0'.repeat(64) }
        await route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
      } finally { metrics.activeReads-- }
      return
    } else { status = 404; value = { code: 'NOT_FOUND', message: path } }
    await route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
  })
  return { account, metrics, reads }
}
