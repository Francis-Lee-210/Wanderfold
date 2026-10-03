import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { canonicalHash, parseLevelV2, validateLevelV2 } from '../../../packages/contracts/dist/index.js'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'
import { waitForPlayableRuntime } from './issue50-browser-utils.mjs'

// Disposable transport acceptance only: no account service or database is used.
const baseline = Boolean(process.env.DESKTOP_POLISH_BASELINE_ROOT)
const webRoot = baseline ? `${process.env.DESKTOP_POLISH_BASELINE_ROOT}/apps/web` : fileURLToPath(new URL('..', import.meta.url))
const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
const evidence = process.env.DESKTOP_POLISH_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-03-wanderfold-desktop-polish/desktop-acceptance/', import.meta.url))
const sizes = [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 900, height: 600 }, { width: 1024, height: 576, deviceScaleFactor: 1.25 }]
const report = {
  baselineScreenshotOnly: baseline,
  environment: 'Isolated, contract-consistent fictional transport; no real accounts or database',
  sourceState: baseline ? 'Unchanged isolated baseline snapshot; screenshot-only capture'
    : 'Current working tree at verification time; uncommitted changes may be present',
  zoomLimit: '1024x576 at device scale 1.25 is layout emulation; native browser zoom is separate',
  sourceBaseCommit: baseline ? (process.env.DESKTOP_POLISH_BASELINE_COMMIT ?? '0e642bd') : execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim(),
  testedAt: new Date().toISOString(), browsers: [],
}
const longName = 'A very long named crossing through folded paper and quiet coloured gardens'.padEnd(80, '.')
const longNotes = 'Fixed notes describe the route, landmarks, and the reason for keeping this revision. '.repeat(13).slice(0, 1000)
const path = `/api/v1/drafts/${uiFixture.draftId}`
const versionPath = `${path}/saved-versions`
await mkdir(evidence, { recursive: true })

async function settle(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
async function fictionalTransport(page, origin, options = {}) {
  const base = await installUiBrowserFixture(page, origin, options)
  const date = '2026-10-03T00:00:00.000Z'
  const document = parseLevelV2(options.document ?? uiFixture.document)
  let draft = { id: uiFixture.draftId, title: document.title, document, schemaVersion: 2,
    revision: 3, contentHash: await canonicalHash(document), archivedAt: null, createdAt: date, updatedAt: date }
  const fixed = { id: '9e2d5e0c-59ba-4d59-a56f-73593810d992', draftId: draft.id,
    name: options.long ? longName : 'Garden pass', notes: options.long ? longNotes : 'A fixed copy before the next edit.',
    draftTitle: document.title, schemaVersion: 2, sourceRevision: 3, contentHash: draft.contentHash, createdAt: date, document }
  let versions = options.empty ? [] : [fixed]
  const requests = [], failures = new Set(), held = new Map(), resolvers = new Map(), acknowledgements = new Map()
  let accessFailure = null
  await page.route(/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::[0-9]+)?\/api\//, async route => {
    const request = route.request(), url = new URL(request.url()), requestPath = url.pathname
    if (request.method() === 'OPTIONS') return route.fallback()
    if (requestPath !== path && !requestPath.startsWith(`${versionPath}`) && !(accessFailure === 'signed-out' && requestPath === '/api/v1/me')) return route.fallback()
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const json = (value, status = 200) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(value) })
    const requestKey = `${request.method()} ${requestPath}`
    requests.push(requestKey)
    const hold = [...held].find(([prefix]) => requestPath.startsWith(prefix))
    if (hold) await hold[1]
    if (accessFailure) return json(accessFailure === 'signed-out'
      ? { code: 'UNAUTHORIZED', message: 'The account session expired.' }
      : { code: 'SESSION_CHANGED', message: 'The account session changed; recheck access.' }, accessFailure === 'signed-out' ? 401 : 403)
    if ([...failures].some(prefix => requestPath.startsWith(prefix))) return json({ code: 'FIXTURE_FAILURE', message: 'The local request failed. Your input is preserved; retry when ready.' }, 503)
    assert.equal(request.headers()['x-swaybound-account'], base.account.id)
    if (requestPath === path) {
      if (request.method() === 'PUT') {
        const body = request.postDataJSON()
        assert.equal(body.expectedRevision, draft.revision)
        const next = parseLevelV2(body.document)
        draft = { ...draft, title: next.title, document: next, contentHash: await canonicalHash(next), revision: draft.revision + 1 }
      }
      return json(draft)
    }
    if (requestPath === versionPath) {
      if (request.method() === 'GET') return json({ versions: versions.map(({ document: _document, ...summary }) => summary), nextCursor: null })
      const body = request.postDataJSON()
      if (acknowledgements.has(body.requestId)) return json(acknowledgements.get(body.requestId), 201)
      assert.equal(body.expectedRevision, draft.revision)
      const saved = { ...fixed, id: randomUUID(), name: body.name.trim(), notes: body.notes.trim(),
        sourceRevision: draft.revision, draftTitle: draft.title, document: structuredClone(draft.document), contentHash: draft.contentHash }
      versions = [saved, ...versions]; acknowledgements.set(body.requestId, saved)
      return json(saved, 201)
    }
    const id = requestPath.slice(versionPath.length + 1).split('/')[0]
    const saved = versions.find(version => version.id === id)
    if (!saved) return json({ code: 'NOT_FOUND', message: 'Saved Version not found' }, 404)
    if (requestPath.endsWith('/restore')) {
      assert.equal(request.method(), 'POST')
      const body = request.postDataJSON()
      if (acknowledgements.has(body.requestId)) return json({ draft: acknowledgements.get(body.requestId), replayed: true })
      assert.equal(body.expectedRevision, draft.revision)
      draft = { ...draft, title: saved.draftTitle, schemaVersion: saved.schemaVersion, document: structuredClone(saved.document),
        contentHash: saved.contentHash, revision: draft.revision + 1 }
      acknowledgements.set(body.requestId, structuredClone(draft))
      return json({ draft, replayed: false })
    }
    return json(saved)
  })
  return {
    fixed, requests, snapshot: () => structuredClone({ draft, versions }),
    fail(prefix) { failures.add(prefix) }, recover(prefix) { failures.delete(prefix) },
    hold(prefix) { held.set(prefix, new Promise(resolve => resolvers.set(prefix, resolve))) },
    release(prefix) { resolvers.get(prefix)?.(); resolvers.delete(prefix); held.delete(prefix) },
    releaseAll() { for (const resolve of resolvers.values()) resolve(); resolvers.clear(); held.clear() },
    changeAccess() { accessFailure = 'changed' },
    recoverAccess() { accessFailure = null },
    loseAccess() { accessFailure = 'signed-out' },
  }
}
const panel = page => page.getByRole('dialog', { name: 'Saved Versions', exact: true })
const footer = page => panel(page).getByRole('region', { name: 'Saved Version actions', exact: true })
const body = page => panel(page).locator('.paper-dialog__body.saved-versions-content')
async function editor(page, origin) {
  await page.goto(`${origin}/projects/${uiFixture.draftId}`)
  await page.getByLabel('Level title').waitFor()
}
async function openVersions(page) {
  await page.mouse.move(1, 1)
  await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
  await panel(page).waitFor()
  await settle(page)
  assert.equal(await panel(page).getByRole('heading', { name: 'Saved Versions', exact: true }).evaluate(node => node === document.activeElement), true, 'Opening Saved Versions focuses its heading')
  assert.equal(await page.locator('.guide-short-hint.is-visible').count(), 0, 'Opening Saved Versions does not show an automatic hint')
}
async function loaded(page, name = 'Garden pass') {
  await panel(page).getByRole('region', { name: 'Saved Version preview', exact: true }).getByRole('heading', { name, exact: true }).waitFor()
  await panel(page).getByRole('button', { name: 'Refresh history', exact: true }).waitFor()
  await page.waitForFunction(() => !document.querySelector('.saved-versions-history button')?.disabled)
  await settle(page)
}
async function screenshot(page, name) {
  await page.mouse.move(1, 1); await settle(page)
  await page.screenshot({ path: `${evidence}/${baseline ? 'before' : 'after'}-${name}.png` })
}
async function geometry(page, label, names) {
  await settle(page)
  const region = footer(page)
  const measurements = await region.evaluate(element => {
    const rect = node => { const box = node.getBoundingClientRect(); return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom } }
    const dialog = element.closest('[role="dialog"]')
    return { viewport: { width: innerWidth, height: innerHeight }, footer: rect(element),
      header: rect(dialog.querySelector('.paper-dialog__header')), body: rect(dialog.querySelector('.paper-dialog__body-shell')),
      pageScrollWidth: document.documentElement.scrollWidth }
  })
  const { viewport, footer: bounds, header, body: content } = measurements
  assert.ok(bounds.x >= -1 && bounds.y >= header.bottom - 1 && bounds.right <= viewport.width + 1 && bounds.bottom <= viewport.height + 1, `${label}: footer clipped ${JSON.stringify(measurements)}`)
  assert.ok(content.bottom <= bounds.y + 1, `${label}: scrolling content overlaps footer`)
  assert.ok(measurements.pageScrollWidth <= viewport.width + 1, `${label}: horizontal page overflow`)
  const controls = []
  for (const name of names) {
    const button = region.getByRole('button', { name, exact: true })
    assert.equal(await button.count(), 1, `${label}: one ${name} action`)
    assert.ok(await button.isVisible(), `${label}: ${name} hidden`)
    const box = await button.boundingBox()
    assert.ok(box && box.x >= bounds.x - 1 && box.y >= bounds.y - 1 && box.x + box.width <= bounds.right + 1 && box.y + box.height <= bounds.bottom + 1, `${label}: ${name} not fully inside footer`)
    assert.equal(await button.evaluate(node => {
      const box = node.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return hit === node || node.contains(hit)
    }), true, `${label}: ${name} is obscured by another surface`)
    controls.push({ name, ...box })
  }
  return { label, ...measurements, controls }
}
async function hintGeometry(page, trigger) {
  await settle(page)
  const id = await trigger.getAttribute('aria-describedby')
  const hint = page.locator(`[id=${JSON.stringify(id)}]`)
  await hint.waitFor({ state: 'visible' })
  const anchor = await trigger.boundingBox(), tip = await hint.boundingBox(), size = page.viewportSize()
  assert.ok(anchor && tip)
  assert.ok(tip.x >= 7 && tip.y >= 7 && tip.x + tip.width <= size.width - 7 && tip.y + tip.height <= size.height - 7, 'Hint is inside the viewport edge inset')
  const below = tip.y - (anchor.y + anchor.height), above = anchor.y - (tip.y + tip.height)
  assert.ok(Math.abs(below - 8) <= 1 || Math.abs(above - 8) <= 1, `Hint must retain its 8px anchor gap: ${JSON.stringify({ anchor, tip })}`)
  assert.equal(await hint.evaluate(node => {
    // Hints deliberately ignore pointer input and can be inert BODY siblings.
    // Those properties do not affect painting. Enable this synchronous
    // paint-order probe, then restore both original interaction properties.
    const previous = node.style.pointerEvents, inert = node.inert
    try {
      node.inert = false
      node.style.pointerEvents = 'auto'
      const box = node.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return hit === node || node.contains(hit)
    } finally { node.style.pointerEvents = previous; node.inert = inert }
  }), true, 'Hint is painted above the dialog')
  return { anchor, tip }
}
async function importDocument(page, document) {
  await page.getByLabel('Import level JSON').setInputFiles({ name: 'fictional-map.v2.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)) })
  await page.getByText('Imported as an editable V2 document. Undo returns to the previous sheet.', { exact: true }).waitFor()
  assert.equal(await page.getByLabel('Level title').inputValue(), document.title)
}
async function closeVersions(page) {
  await panel(page).getByRole('button', { name: 'Close Saved Versions', exact: true }).click()
  await panel(page).waitFor({ state: 'hidden' })
  assert.equal(await page.getByRole('button', { name: 'Saved Versions', exact: true }).evaluate(node => node === document.activeElement), true)
}
async function checksStatus(page, origin, browser, result) {
  await editor(page, origin)
  const ready = page.locator('.authoring-check-status.is-ready')
  await ready.waitFor()
  const appearance = await ready.evaluate(node => ({ text: node.textContent.trim(), ink: getComputedStyle(node).color,
    mark: node.querySelector('.authoring-check-mark')?.textContent,
    markColour: getComputedStyle(node.querySelector('.authoring-check-mark')).color,
    markHidden: node.querySelector('.authoring-check-mark')?.getAttribute('aria-hidden') }))
  assert.equal(appearance.text, '✓ Ready'); assert.equal(appearance.ink, 'rgb(34, 60, 66)')
  assert.equal(appearance.mark, '✓'); assert.equal(appearance.markColour, 'rgb(92, 139, 122)'); assert.equal(appearance.markHidden, 'true')
  const incomplete = parseLevelV2({ ...structuredClone(uiFixture.document), entities: uiFixture.document.entities.filter(entity => !['playerSpawn', 'goal'].includes(entity.kind)) })
  const expected = validateLevelV2(incomplete, 'playable').length
  assert.ok(expected >= 2)
  await importDocument(page, incomplete)
  const unresolved = page.locator('.authoring-check-status.has-issues')
  await unresolved.waitFor()
  assert.equal((await unresolved.innerText()).trim(), `${expected} to resolve`)
  assert.equal(await page.locator('.authoring-check-mark').count(), 0)
  await screenshot(page, `${browser}-authoring-issues`)
  result.status = { ready: appearance, incompleteIssueCount: expected }
}
async function flowChecks(page, transport, browser, result) {
  await openVersions(page); await loaded(page)
  const heading = panel(page).getByRole('heading', { name: 'Saved Versions', exact: true })
  const first = panel(page).getByRole('button', { name: 'Help: Saved Versions', exact: true })
  const last = footer(page).getByRole('button', { name: 'Duplicate level', exact: true })
  await heading.focus(); await page.keyboard.press('Tab')
  assert.equal(await first.evaluate(node => node === document.activeElement), true, 'Tab from initial heading enters the first modal control')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await last.evaluate(node => node === document.activeElement), true, 'Shift+Tab from first wraps to last footer control')
  await page.keyboard.press('Tab')
  assert.equal(await first.evaluate(node => node === document.activeElement), true, 'Tab from last footer control wraps to first')
  await heading.focus(); await page.keyboard.press('Shift+Tab')
  assert.equal(await last.evaluate(node => node === document.activeElement), true, 'Shift+Tab from initial heading enters the last modal control')
  const play = footer(page).getByRole('button', { name: 'Play here', exact: true })
  assert.equal(await panel(page).getByRole('button', { name: 'Play here', exact: true }).count(), 1, 'One DesktopPlaytest launch inside Saved Versions')
  await play.click(); await waitForPlayableRuntime(page)
  const native = page.locator('dialog.desktop-playtest-dialog[open]')
  await native.getByText('Desktop playtest · Saved Version', { exact: true }).waitFor()
  const runStatus = native.locator('.desktop-playtest-runbar [role="status"]')
  const resume = native.getByRole('button', { name: 'Resume from pause', exact: true })
  if (await resume.count()) await resume.click()
  await runStatus.filter({ hasText: /^Playing\b/ }).waitFor()
  await native.getByRole('button', { name: 'Return to editor', exact: true }).focus()
  await page.keyboard.press('Tab')
  assert.equal(await native.evaluate(node => node.contains(document.activeElement)), true, 'Tab between native player controls stays in its top layer')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await native.evaluate(node => node.contains(document.activeElement)), true, 'Shift+Tab between native player controls does not reach parent controls')
  await page.keyboard.press('Escape')
  await runStatus.filter({ hasText: /^Paused\b/ }).waitFor()
  await resume.waitFor({ state: 'visible' })
  assert.equal(await native.count(), 1, 'Escape pauses the native player')
  assert.equal(await panel(page).count(), 1, 'Native player Escape keeps Saved Versions open')
  await native.getByRole('button', { name: 'Return to editor', exact: true }).click()
  await native.waitFor({ state: 'hidden' })
  assert.equal(await play.evaluate(node => node === document.activeElement), true, 'Closing the player returns focus to footer Play here')
  await closeVersions(page)

  const edited = structuredClone(uiFixture.document); edited.title = 'Unsaved route retained across choices'
  await importDocument(page, edited)
  const before = transport.snapshot()
  const restoreCount = () => transport.requests.filter(request => request.endsWith('/restore')).length
  await openVersions(page); await loaded(page)
  await footer(page).getByRole('button', { name: 'Restore to draft…', exact: true }).click()
  const dirtyNames = ['Cancel restore', 'Save backup version, then restore', 'Discard unsaved edits and restore']
  result.geometry.push(await geometry(page, `${browser} dirty confirm`, dirtyNames))
  const cancelledAt = restoreCount()
  await footer(page).getByRole('button', { name: 'Cancel restore', exact: true }).click()
  await closeVersions(page)
  assert.equal(restoreCount(), cancelledAt)
  assert.equal(await page.getByLabel('Level title').inputValue(), edited.title)
  assert.deepEqual(transport.snapshot(), before, 'Cancel leaves the fictional saved state untouched')
  await page.getByRole('button', { name: /Undo$/ }).click()
  assert.equal(await page.getByLabel('Level title').inputValue(), uiFixture.document.title)
  await page.getByRole('button', { name: /Redo$/ }).click()
  assert.equal(await page.getByLabel('Level title').inputValue(), edited.title, 'Cancel retains undo and redo')

  await openVersions(page); await loaded(page)
  await footer(page).getByRole('button', { name: 'Restore to draft…', exact: true }).click()
  transport.fail(`${versionPath}/${transport.fixed.id}/restore`)
  await footer(page).getByRole('button', { name: 'Discard unsaved edits and restore', exact: true }).click()
  await panel(page).getByRole('alert').filter({ hasText: 'local request failed' }).waitFor()
  result.geometry.push(await geometry(page, `${browser} failed restore retry`, ['Cancel restore', 'Retry restore']))
  assert.equal(await page.getByLabel('Level title').inputValue(), edited.title)
  assert.deepEqual(transport.snapshot(), before)
  await screenshot(page, `${browser}-restore-error-retry`)
  transport.recover(`${versionPath}/${transport.fixed.id}/restore`)
  await footer(page).getByRole('button', { name: 'Retry restore', exact: true }).click()
  await panel(page).waitFor({ state: 'hidden' })
  assert.equal(await page.getByLabel('Level title').inputValue(), uiFixture.document.title)
  assert.equal(transport.snapshot().draft.revision, before.draft.revision + 1)

  await importDocument(page, edited)
  await openVersions(page); await loaded(page)
  await footer(page).getByRole('button', { name: 'Restore to draft…', exact: true }).click()
  await footer(page).getByRole('button', { name: 'Save backup version, then restore', exact: true }).click()
  await panel(page).waitFor({ state: 'hidden' })
  const state = transport.snapshot(), backup = state.versions.find(version => version.name === 'Before restoring Garden pass')
  assert.ok(backup); assert.deepEqual(backup.document, edited)
  assert.deepEqual(state.versions.find(version => version.id === transport.fixed.id), transport.fixed)
  assert.equal(state.draft.title, uiFixture.document.title)

  await openVersions(page); await loaded(page, 'Before restoring Garden pass')
  await panel(page).getByRole('button', { name: 'Save a named version', exact: true }).click()
  await panel(page).getByLabel('Version name', { exact: true }).fill('Retry retained capture')
  await panel(page).getByLabel('Notes (optional)', { exact: true }).fill('These notes stay after a failed capture.')
  transport.fail(versionPath)
  await panel(page).getByRole('button', { name: 'Save version', exact: true }).click()
  await panel(page).getByRole('alert').filter({ hasText: 'local request failed' }).waitFor()
  assert.equal(await panel(page).getByLabel('Version name', { exact: true }).inputValue(), 'Retry retained capture')
  const retainedNotes = panel(page).locator('#saved-version-form textarea')
  assert.equal(await retainedNotes.count(), 1)
  assert.equal(await retainedNotes.inputValue(), 'These notes stay after a failed capture.')
  transport.recover(versionPath)
  await panel(page).getByRole('button', { name: 'Retry Save version', exact: true }).click()
  await panel(page).getByRole('status').filter({ hasText: 'Retry retained capture' }).waitFor()
  const captured = transport.snapshot().versions.filter(version => version.name === 'Retry retained capture')
  assert.equal(captured.length, 1)
  assert.equal(captured[0].notes, 'These notes stay after a failed capture.')
  await closeVersions(page)

  await openVersions(page); await loaded(page, 'Retry retained capture')
  transport.changeAccess()
  await panel(page).getByRole('button', { name: 'Refresh history', exact: true }).click()
  await panel(page).getByRole('alert').filter({ hasText: /session|account/i }).first().waitFor()
  assert.equal(await footer(page).getByRole('button', { name: 'Restore to draft…', exact: true }).isEnabled(), false)
  assert.equal(await footer(page).getByRole('button', { name: 'Duplicate level', exact: true }).isEnabled(), false)
  assert.equal(await footer(page).getByRole('button', { name: 'Play here', exact: true, includeHidden: true }).evaluate(node => Boolean(node.closest('[inert]'))), true)
  await screenshot(page, `${browser}-session-invalidated`)
  assert.equal(await panel(page).getByRole('button', { name: 'Close Saved Versions', exact: true }).isEnabled(), true)
  await closeVersions(page)
  transport.recoverAccess()
  await importDocument(page, edited)
  await openVersions(page); await loaded(page, 'Retry retained capture')
  transport.loseAccess()
  await panel(page).getByRole('button', { name: 'Refresh history', exact: true }).click()
  await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
  assert.equal(await panel(page).count(), 0, 'Confirmed session expiry removes private version actions')
  const recoveryTitle = await page.evaluate(({ owner, draftId, title }) => {
    const prefix = `swaybound:recovery:${encodeURIComponent(owner)}:${encodeURIComponent(draftId)}:`
    return Object.keys(localStorage).filter(key => key.startsWith(prefix)).some(key => {
      try { return JSON.parse(localStorage.getItem(key)).document?.title === title } catch { return false }
    })
  }, { owner: 'b017f5a9-fac1-41b2-b344-74c8222e95e1', draftId: uiFixture.draftId, title: edited.title })
  assert.equal(recoveryTitle, true, 'Confirmed session expiry preserves the latest dirty map in scoped browser recovery')
  await screenshot(page, `${browser}-session-expired`)
  result.interactions.push('Compiled native player Tab/Escape isolation and footer focus return; outer modal Tab edge cycles; dirty cancel/undo/redo; failed discard/retry; named backup restore; capture error/retry; permanent panel invalidation; confirmed session expiry preserves dirty recovery and returns to sign-in')
}
async function browserChecks(name, type, origin) {
  const browser = await type.launch({ headless: true })
  const result = { name, geometry: [], hints: [], interactions: [], errors: [] }
  report.browsers.push(result)
  try {
    for (const size of sizes) {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.deviceScaleFactor ?? 1 })
      const page = await context.newPage(); page.on('pageerror', error => result.errors.push(error.message))
      const transport = await fictionalTransport(page, origin, { long: true })
      try {
        await editor(page, origin)
        transport.hold(versionPath)
        await openVersions(page)
        const help = panel(page).getByRole('button', { name: 'Help: Saved Versions', exact: true })
        // Explicit keyboard focus keeps the hint visible while loading moves
        // the trigger away from the pointer's previous screen coordinates.
        await help.focus()
        const loadingHint = await hintGeometry(page, help)
        transport.release(versionPath); await loaded(page, longName)
        const loadedHint = await hintGeometry(page, help)
        assert.ok(Math.abs(loadedHint.anchor.y - loadingHint.anchor.y) > 1, `${name} ${size.width}x${size.height}: loading must exercise an actual anchor layout shift`)
        assert.ok(Math.abs(loadedHint.tip.y - loadingHint.tip.y) > 1, 'Visible hint follows a trigger moved by asynchronous loading')
        result.hints.push({ viewport: size, loading: loadingHint, loaded: loadedHint })
        await panel(page).getByRole('heading', { name: 'Saved Versions', exact: true }).focus()
        await page.mouse.move(1, 1)
        const label = `${name} ${size.width}x${size.height}`
        const normal = ['Play here', 'Restore to draft…', 'Duplicate level']
        result.geometry.push(await geometry(page, `${label} loaded long metadata`, normal))
        await body(page).evaluate(node => { node.scrollTop = node.scrollHeight })
        result.geometry.push(await geometry(page, `${label} body scrolled`, normal))
        await screenshot(page, `${name}-${size.width}x${size.height}-normal`)
        await panel(page).getByRole('button', { name: 'Save a named version', exact: true }).click()
        await panel(page).getByLabel('Version name', { exact: true }).fill(longName)
        await panel(page).getByLabel('Notes (optional)', { exact: true }).fill(longNotes)
        result.geometry.push(await geometry(page, `${label} expanded capture`, normal))
        await body(page).evaluate(node => { node.scrollTop = node.scrollHeight })
        result.geometry.push(await geometry(page, `${label} expanded capture scrolled`, normal))
        await footer(page).getByRole('button', { name: 'Restore to draft…', exact: true }).click()
        result.geometry.push(await geometry(page, `${label} confirmation`, ['Cancel restore', 'Confirm restore']))
        await screenshot(page, `${name}-${size.width}x${size.height}-confirm`)
        await footer(page).getByRole('button', { name: 'Cancel restore', exact: true }).click()
        await closeVersions(page)
        await page.setViewportSize({ width: 899, height: 600 })
        await page.locator('.workshop-fallback').waitFor({ state: 'visible' })
        await page.setViewportSize({ width: size.width, height: size.height })
        await page.locator('.editor-body').waitFor({ state: 'visible' })
        assert.equal(await page.getByLabel('Level title').inputValue(), uiFixture.document.title)
      } catch (failure) {
        await page.screenshot({ path: `${evidence}/${name}-${size.width}x${size.height}-failure.png` }).catch(() => {})
        throw failure
      } finally { transport.releaseAll(); await context.close() }
    }
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const page = await context.newPage(); page.on('pageerror', error => result.errors.push(error.message))
    const transport = await fictionalTransport(page, origin)
    try {
      await editor(page, origin); await flowChecks(page, transport, name, result)
    } catch (failure) {
      await page.screenshot({ path: `${evidence}/${name}-interaction-failure.png` }).catch(() => {})
      throw failure
    } finally { transport.releaseAll(); await context.close() }
    const statusContext = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const statusPage = await statusContext.newPage(); statusPage.on('pageerror', error => result.errors.push(error.message))
    await fictionalTransport(statusPage, origin)
    try { await checksStatus(statusPage, origin, name, result) } finally { await statusContext.close() }
    assert.deepEqual(result.errors, [], `${name}: uncaught page errors`)
    console.log(`${name}: footer geometry at five desktop sizes, loading hint movement, native player focus, dirty restore/capture/session failure paths and authoring status passed`)
  } finally { await browser.close() }
}
async function baselineScreenshots(name, type, origin) {
  const browser = await type.launch({ headless: true })
  const result = { name, screenshotOnly: true, viewports: [] }
  report.browsers.push(result)
  try {
    for (const size of sizes) {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.deviceScaleFactor ?? 1 })
      const page = await context.newPage()
      const transport = await fictionalTransport(page, origin, { long: true })
      try {
        await editor(page, origin)
        await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
        await loaded(page, longName)
        await body(page).evaluate(node => { node.scrollTop = node.scrollHeight })
        await screenshot(page, `${name}-${size.width}x${size.height}-normal`)
        await panel(page).getByRole('button', { name: 'Save a named version', exact: true }).click()
        await panel(page).getByLabel('Version name', { exact: true }).fill(longName)
        await panel(page).getByLabel('Notes (optional)', { exact: true }).fill(longNotes)
        await body(page).evaluate(node => { node.scrollTop = node.scrollHeight })
        await panel(page).getByRole('button', { name: 'Restore to draft…', exact: true }).click()
        await panel(page).getByRole('button', { name: 'Cancel restore', exact: true }).waitFor()
        await screenshot(page, `${name}-${size.width}x${size.height}-confirm`)
        result.viewports.push(size)
      } finally { transport.releaseAll(); await context.close() }
    }
    console.log(`${name}: baseline screenshot-only capture at five desktop sizes complete; new footer acceptance is not asserted`)
  } finally { await browser.close() }
}
const server = await createServer({ root: webRoot, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
let failure
try {
  await server.listen()
  const address = server.httpServer.address(); assert.ok(address && typeof address !== 'string')
  report.runtimeSha256 = createHash('sha256').update(await readFile(`${webRoot}/public/desktop-playtest/runtime.js`)).digest('hex')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) await (baseline ? baselineScreenshots : browserChecks)(name, type, origin)
} catch (error) { failure = error; report.failure = error.message }
finally {
  await server.close()
  report.passed = !failure
  await writeFile(`${evidence}/${baseline ? 'desktop-before-results' : 'desktop-browser-results'}.json`, `${JSON.stringify(report, null, 2)}\n`)
}
if (failure) throw failure
