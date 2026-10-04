import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { installUiBrowserFixture, uiFixture } from './ui-browser-fixture.mjs'

const root = process.env.UI_POLISH_BASELINE_ROOT ?? fileURLToPath(new URL('..', import.meta.url))
const baseline = Boolean(process.env.UI_POLISH_BASELINE_ROOT)
const compactBaseline = process.env.UI_POLISH_BASELINE_COMPACT === '1'
const evidence = process.env.UI_POLISH_EVIDENCE_DIRECTORY ?? fileURLToPath(new URL('../../../docs/evidence/2026-10-04-paper-web/browser-matrix/', import.meta.url))
const sizes = [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 900, height: 600 }, { width: 899, height: 600 }, { width: 360, height: 780 }, { width: 390, height: 844 }]
const report = { baseline, environment: 'Isolated fictional transport fixtures; no real accounts or database', browsers: [] }
await mkdir(evidence, { recursive: true })

async function settle(page) { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))) }
async function fit(page, label) {
  await settle(page)
  const size = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }))
  assert.ok(size.content <= size.width + 1, `${label}: horizontal overflow ${JSON.stringify(size)}`)
}
async function action(page, group, name) {
  const button = page.getByRole('button', { name, exact: true })
  if (!await button.isVisible()) await page.locator(`.editor-action-${group.toLowerCase()} > summary`).click()
  await button.click()
}
async function screenshot(page, name) {
  await page.mouse.move(1, 1)
  await settle(page)
  if (!baseline) {
    assert.equal(await page.title(), 'Wanderfold · Workshop')
    assert.ok(await page.locator('img[src="/traveller-logo-v1.webp"]').count(), `${name}: missing traveller mark`)
    assert.doesNotMatch(await page.locator('body').innerText(), /\bSwaybound\b/, `${name}: old visible brand`)
  }
  await page.screenshot({ path: `${evidence}/${baseline ? 'before' : 'after'}-${name}.png` })
}
async function readable(page, label, results) {
  const findings = await page.evaluate(() => {
    const parse = color => { const parts = color.match(/[\d.]+/g)?.map(Number); return parts ? [parts[0], parts[1], parts[2], parts[3] ?? 1] : [0, 0, 0, 0] }
    const over = (front, back) => front.slice(0, 3).map((value, index) => value * front[3] + back[index] * (1 - front[3]))
    const luminance = color => color.slice(0, 3).map(value => { const n = value / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4 }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
    const modal = [...document.querySelectorAll('dialog[open], [role="dialog"]')].filter(node => node.checkVisibility({ checkVisibilityCSS: true })).at(-1)
    const walker = document.createTreeWalker(modal ?? document.body, NodeFilter.SHOW_TEXT)
    const violations = [], small = []
    while (walker.nextNode()) {
      const node = walker.currentNode, parent = node.parentElement, text = node.textContent.trim()
      if (!text || !parent || parent.closest('.sr-only, [inert], script, style, option, canvas, svg')) continue
      if (parent.closest('[aria-hidden="true"]') && !parent.matches('kbd')) continue
      const rect = parent.getBoundingClientRect(), style = getComputedStyle(parent)
      if (!parent.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || rect.bottom <= 0 || rect.top >= innerHeight || !rect.width || !rect.height) continue
      const ancestors = []; let current = parent
      while (current) { ancestors.push(current); current = current.parentElement }
      let background = [240, 230, 210], opacity = 1
      for (const ancestor of ancestors.reverse()) { const css = getComputedStyle(ancestor); background = over(parse(css.backgroundColor), background); opacity *= Number(css.opacity) }
      const foreground = parse(style.color); foreground[3] *= opacity
      const ink = luminance(over(foreground, background)), paper = luminance(background)
      const ratio = (Math.max(ink, paper) + .05) / (Math.min(ink, paper) + .05)
      const item = { currentControl: Boolean(parent.closest('.site-header, .paper-select-list, .paper-select')), text: text.slice(0, 70), selector: parent.className || parent.tagName, ratio: Number(ratio.toFixed(2)), font: style.fontSize }
      const large = parseFloat(style.fontSize) >= 24 || parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700
      if (ratio < (large ? 3 : 4.5) && !parent.closest('button:disabled, [disabled]')) violations.push(item)
      if (parseFloat(style.fontSize) < 12) small.push(item)
    }
    return { violations, small }
  })
  results.readability.push({ label, ...findings })
}
async function openEditor(page, origin) {
  await page.goto(`${origin}/projects/${uiFixture.draftId}`)
  await page.getByLabel('Level title').waitFor({ state: 'attached' })
}
async function checkBrowser(name, browserType, origin) {
  const browser = await browserType.launch({ headless: true })
  const results = { name, layouts: [], readability: [], interactions: [], screenshots: [] }
  report.browsers.push(results)
  try {
    const signIn = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    await installUiBrowserFixture(signIn, origin, { role: 'guest' })
    await signIn.goto(origin)
    await signIn.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await screenshot(signIn, `signin-desktop-${name}`)
    await signIn.setViewportSize({ width: 360, height: 780 })
    await screenshot(signIn, `signin-mobile-${name}`)
    await signIn.close()
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const fixture = await installUiBrowserFixture(page, origin)
    await page.addInitScript(document => localStorage.setItem('swaybound:recovery:local:workshop:0', JSON.stringify({ version: 1, owner: 'local', project: 'workshop', generation: 0, savedAt: Date.parse('2026-10-01T00:00:00Z'), baseRevision: null, document })), uiFixture.document)
    await page.goto(origin + (baseline ? '' : '/projects'))
    await page.getByRole('button', { name: /Open stage/ }).waitFor()
    await screenshot(page, `library-${name}`)
    if (!baseline) {
      await readable(page, `${name} library 1280x720`, results)
    }
    await openEditor(page, origin)
    await screenshot(page, `editor-${name}`)
    if (!baseline) {
      for (const size of [...sizes, { width: 1099, height: 768 }, { width: 1100, height: 768 }]) {
        await page.setViewportSize(size); await settle(page)
        await fit(page, `${name} editor ${size.width}x${size.height}`)
        const editing = size.width >= 900
        assert.equal(await page.locator('.editor-body').isVisible(), editing)
        assert.equal(await page.locator('.workshop-fallback').isVisible(), !editing)
        assert.equal(await page.locator('.sidebar-switcher').count(), 0)
        if (editing) {
          assert.ok(await page.locator('.palette').isVisible() && await page.locator('.inspector').isVisible())
          assert.ok((await page.locator('.palette-scroll').boundingBox()).height >= 96, `${name}: pinned palette controls must leave space for materials at ${size.width}x${size.height}`)
        }
        const top = editing ? (await page.locator('.editor-body').boundingBox()).y : null
        for (const label of editing ? ['Save draft', 'Saved Versions', 'Play'] : ['My stages']) {
          const control = label === 'Play' ? page.locator('.editor-action-play > summary') : page.getByRole('button', { name: label === 'My stages' ? /My stages$/ : label, exact: true })
          assert.ok(await control.isVisible(), `${name}: ${label} must remain visible at ${size.width}px`)
          const bounds = await control.boundingBox()
          assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= size.width + 1, `${name}: ${label} clipped`)
        }
        if (!editing) assert.deepEqual(await page.locator('.workshop button:visible').allTextContents(), ['← My stages'], `${name}: editor actions must be hidden at ${size.width}px`)
        if (editing) await readable(page, `${name} editor ${size.width}x${size.height}`, results)
        results.layouts.push({ page: 'editor', ...size, editing, controlsHeight: top })
        if (name === 'chromium') await screenshot(page, `editor-${size.width}x${size.height}`)
      }
      await page.setViewportSize({ width: 1024, height: 768 })
      await page.getByLabel('Search palette').fill('traveller')
      await page.locator('.entity-list > summary').click()
      await page.locator('.entity-list button').filter({ hasText: 'Traveller start' }).click()
      await page.locator('.inspector-advanced > summary').click()
      const column = page.getByLabel('Column', { exact: true })
      await column.fill('1.5'); await column.blur()
      assert.equal(await column.inputValue(), '1.5')
      assert.equal(await column.getAttribute('aria-invalid'), 'true')
      const canvas = await page.locator('.map-canvas').elementHandle()
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
      const zoom = await page.locator('.viewport-controls > span').nth(1).textContent()
      assert.equal(await page.getByLabel('Search palette').inputValue(), 'traveller')
      await page.locator('.component-options button').filter({ hasText: 'Traveller start' }).click()
      assert.equal(await page.locator('.component-options button[aria-pressed="true"]').count(), 1)
      await readable(page, `${name} selected palette`, results)
      assert.equal(await column.inputValue(), '1.5')
      assert.equal(await page.locator('.viewport-controls > span').nth(1).textContent(), zoom)
      assert.ok(await page.evaluate(node => document.querySelector('.map-canvas') === node, canvas))
      await column.press('Escape')
      await page.getByLabel('Level title').fill('Retained across panels'); await page.getByLabel('Level title').blur()
      await page.setViewportSize({ width: 899, height: 600 }); await fit(page, `${name} fallback`)
      await page.setViewportSize({ width: 1024, height: 768 }); await settle(page)
      assert.equal(await page.getByLabel('Level title').inputValue(), 'Retained across panels')
      assert.equal(await page.locator('.viewport-controls > span').nth(1).textContent(), zoom)
      await page.getByRole('button', { name: /Undo$/ }).click()
      assert.equal(await page.getByLabel('Level title').inputValue(), uiFixture.document.title)
      await page.getByRole('button', { name: /Redo$/ }).click()
      assert.equal(await page.getByLabel('Level title').inputValue(), 'Retained across panels')
      results.interactions.push('Three-column layout, pending numeric input, palette search, selection, canvas, zoom, title and undo/redo retained')
      fixture.hold(`/api/v1/drafts/${uiFixture.draftId}`)
      await page.getByRole('button', { name: 'Save draft', exact: true }).click()
      await page.locator('.editor-save-state').filter({ hasText: /Saving draft/ }).waitFor()
      await page.getByLabel('Level title').fill('New edit during save'); await page.getByLabel('Level title').blur()
      fixture.release(`/api/v1/drafts/${uiFixture.draftId}`)
      await page.locator('.editor-save-state').filter({ hasText: /Unsaved edits · revision 4 saved/ }).waitFor()
      assert.equal(await page.getByLabel('Level title').inputValue(), 'New edit during save')
      assert.ok(await page.locator('.workshop-status').filter({ hasText: 'unsaved edits' }).isVisible())
      await page.getByRole('button', { name: 'Save draft', exact: true }).click()
      await page.locator('.editor-save-state').filter({ hasText: /Saved · revision 5/ }).waitFor()
      results.interactions.push('Editing during a held save retains newer input and unsaved state until its own acknowledgement')
      await page.setViewportSize({ width: 1280, height: 720 })
    }
    await page.getByRole('button', { name: 'Saved Versions', exact: true }).click()
    const versions = page.getByRole('dialog', { name: 'Saved Versions', exact: true })
    if (baseline) await versions.getByRole('region', { name: 'Version history', exact: true }).locator('button').filter({ hasText: 'Garden pass' }).click()
    await versions.getByRole('heading', { name: 'Garden pass', exact: true }).waitFor()
    await screenshot(page, `versions-${name}`)
    if (!baseline) {
      await page.setViewportSize({ width: 360, height: 640 })
      await versions.getByRole('button', { name: 'Restore to draft…', exact: true }).click()
      const cancelRestore = versions.getByRole('button', { name: 'Cancel restore', exact: true })
      assert.equal(await cancelRestore.evaluate(node => {
        const rect = node.getBoundingClientRect()
        return node === document.activeElement && rect.top >= 0 && rect.bottom <= innerHeight
      }), true, `${name}: restore confirmation focus must remain in the narrow viewport`)
      await cancelRestore.click()
      await page.setViewportSize({ width: 1280, height: 720 })
      results.interactions.push('Narrow restore confirmation reveals its focused Cancel control')
      assert.equal(await versions.getByLabel('Version name').count(), 0)
      await readable(page, `${name} Saved Versions`, results)
      await versions.getByRole('button', { name: 'Save a named version', exact: true }).click()
      await versions.getByLabel('Version name').fill('Second pass')
      fixture.fail(`/api/v1/drafts/${uiFixture.draftId}/saved-versions`)
      await versions.getByRole('button', { name: 'Save version', exact: true }).click()
      await versions.getByRole('alert').filter({ hasText: 'local request failed' }).waitFor()
      assert.equal(await versions.getByLabel('Version name').inputValue(), 'Second pass')
      fixture.recover(`/api/v1/drafts/${uiFixture.draftId}/saved-versions`)
      await versions.getByRole('button', { name: 'Retry Save version', exact: true }).click()
      await versions.getByRole('status').filter({ hasText: 'Second pass' }).waitFor()
      await versions.getByRole('button', { name: 'Close Saved Versions', exact: true }).click()
      assert.equal(await page.getByRole('button', { name: 'Saved Versions', exact: true }).evaluate(node => node === document.activeElement), true)
      results.interactions.push('Saved Version history first, selected preview, preserved failed capture input, successful retry and focus return')
    } else await versions.getByRole('button', { name: 'Close Saved Versions', exact: true }).click()
    await action(page, baseline ? 'Share' : 'Play', baseline ? 'Phone playtest & results' : 'On phone')
    const phone = page.getByRole('dialog', { name: baseline && !compactBaseline ? 'Take this stage for a spin.' : 'Phone playtest & results', exact: true })
    await phone.getByRole('button', { name: 'Create playtest', exact: true }).waitFor()
    await screenshot(page, `phone-${name}`)
    if (!baseline) {
      await phone.getByRole('button', { name: 'Create playtest', exact: true }).click()
      assert.ok(!fixture.requests.includes('POST /api/v1/playtest-sessions'), `${name}: fresh phone creation waits for confirmation`)
      await phone.getByRole('button', { name: 'Create phone playtest', exact: true }).click()
      await phone.getByLabel('Playtest PIN').waitFor()
      await phone.getByText('Client-reported pass', { exact: true }).waitFor()
      await readable(page, `${name} Phone playtest`, results)
      await screenshot(page, `phone-result-${name}`)
    }
    await phone.getByRole('button', { name: /Close/ }).first().click()
    await action(page, 'Share', 'Publish')
    await page.getByRole('dialog').getByLabel('Stage description').waitFor()
    await screenshot(page, `publish-${name}`)
    if (!baseline) await readable(page, `${name} publication`, results)
    await page.getByRole('dialog').getByRole('button', { name: /Close/ }).first().click()
    await page.goto(`${origin}/account`)
    await page.getByRole('heading', { name: 'Account settings', exact: true }).waitFor()
    await screenshot(page, `account-${name}`)
    await page.goto(`${origin}/community`)
    await page.getByRole('link', { name: 'A quiet crossing', exact: true }).waitFor()
    await screenshot(page, `community-${name}`)
    await page.goto(`${origin}/community/stages/${uiFixture.publicationId}/versions/1`)
    await page.getByRole('heading', { name: 'A quiet crossing', exact: true }).waitFor()
    await screenshot(page, `stage-detail-${name}`)
    if (!baseline) await readable(page, `${name} stage detail`, results)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/learn`)
    await page.getByRole('heading', { name: 'Create your first level', exact: true }).waitFor()
    await screenshot(page, `learn-mobile-${name}`)
    if (!baseline) {
      assert.equal(await page.getByLabel('Search guides').isVisible(), false)
      await page.getByRole('button', { name: 'Browse chapters', exact: true }).click()
      await page.getByLabel('Search guides').fill('compass')
      await page.getByRole('link', { name: 'Compass bridge', exact: true }).click()
      assert.equal(await page.getByLabel('Search guides').isVisible(), false)
      assert.equal(new URL(page.url()).hash, '#mechanism-compassBridge')
      await readable(page, `${name} Learn mobile`, results)
      results.interactions.push('Mobile chapter disclosure, search, stable chapter URL and article focus')
      for (const size of sizes) {
        await page.setViewportSize(size)
        for (const [path, ready] of [['/projects', '.stage-card'], ['/', '.journey-page'], ['/account', '.account-settings-page'], ['/community', '.community-grid'], ['/learn', '.learn-article']]) {
          await page.goto(`${origin}${path}`)
          await page.locator(ready).waitFor()
          await fit(page, `${name} ${path} ${size.width}x${size.height}`)
          if (size.width === 360 || size.width === 1280) await readable(page, `${name} ${path} ${size.width}x${size.height}`, results)
          results.layouts.push({ page: path, ...size, horizontalOverflow: false })
        }
      }
      const guest = await browser.newPage({ viewport: { width: 360, height: 780 } })
      await installUiBrowserFixture(guest, origin, { role: 'guest', empty: true })
      await guest.goto(origin); await guest.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
      await fit(guest, `${name} guest 360px`); await readable(guest, `${name} guest sign in`, results); await screenshot(guest, `signin-mobile-${name}`)
      await guest.getByRole('button', { name: 'Create an account', exact: true }).click()
      await guest.getByRole('heading', { name: 'Create account', exact: true }).waitFor()
      await fit(guest, `${name} create account 360px`); await readable(guest, `${name} create account`, results)
      await guest.goto(`${origin}/community`); await guest.getByRole('heading', { name: 'No stages here yet.', exact: true }).waitFor()
      assert.equal(await guest.getByRole('link', { name: 'Review table', exact: true }).count(), 0)
      await guest.close()
      const admin = await browser.newPage({ viewport: { width: 1280, height: 720 } })
      await installUiBrowserFixture(admin, origin, { role: 'admin' })
      await admin.goto(`${origin}/community/moderation`)
      await admin.getByRole('link', { name: /Inspect and review/ }).waitFor()
      assert.equal(await admin.getByRole('link', { name: 'Review table', exact: true }).getAttribute('aria-current'), 'page')
      await screenshot(admin, `moderation-${name}`); await readable(admin, `${name} moderation`, results)
      await admin.getByRole('link', { name: /Inspect and review/ }).click()
      await admin.getByRole('button', { name: /Approve/ }).waitFor()
      await screenshot(admin, `review-${name}`); await fit(admin, `${name} review`); await readable(admin, `${name} review`, results)
      await admin.close()
      const movement = await browser.newPage({ viewport: { width: 1280, height: 720 } })
      const movementMap = { ...uiFixture.document, channels: [], links: [], entities: uiFixture.document.entities.filter(entity => entity.kind === 'playerSpawn' || entity.kind === 'goal') }
      await installUiBrowserFixture(movement, origin, { document: movementMap })
      await openEditor(movement, origin)
      await action(movement, 'Play', 'On this computer')
      const player = movement.getByRole('dialog', { name: uiFixture.document.title, exact: true })
      await player.locator('canvas').waitFor()
      assert.equal(await player.getByRole('complementary', { name: 'Sensor controls', exact: true }).count(), 0)
      await player.getByRole('button', { name: 'Pause', exact: true }).click()
      await player.getByRole('button', { name: 'Resume from pause', exact: true }).waitFor()
      await screenshot(movement, `desktop-playtest-${name}`); await readable(movement, `${name} movement-only desktop playtest`, results)
      await player.getByRole('button', { name: 'Resume from pause', exact: true }).click()
      await player.getByRole('button', { name: 'Return to editor', exact: true }).click()
      assert.equal(await movement.locator('.editor-action-play > summary').evaluate(node => node === document.activeElement), true)
      assert.equal(await movement.locator('.editor-action-play').getAttribute('open'), null)
      assert.equal(await movement.getByLabel('Level title').inputValue(), uiFixture.document.title)
      await movement.close()
      results.interactions.push('Movement-only compiled desktop runtime has no empty sensor column; Pause, Resume and Return retain the editor')
      const empty = await browser.newPage({ viewport: { width: 900, height: 600 } })
      const emptyFixture = await installUiBrowserFixture(empty, origin, { versions: false, profile: false })
      await openEditor(empty, origin)
      emptyFixture.hold(`/api/v1/drafts/${uiFixture.draftId}/saved-versions`)
      await empty.getByRole('button', { name: 'Saved Versions', exact: true }).click()
      await empty.getByRole('status').filter({ hasText: 'Loading Saved Versions' }).waitFor()
      emptyFixture.release(`/api/v1/drafts/${uiFixture.draftId}/saved-versions`)
      await empty.getByText(/No Saved Versions yet/).waitFor()
      await fit(empty, `${name} empty versions at 900x600`)
      await empty.getByRole('button', { name: 'Close Saved Versions', exact: true }).click()
      await action(empty, 'Share', 'Publish')
      await empty.getByLabel('Public display name').waitFor()
      await screenshot(empty, `publish-prerequisite-${name}`)
      await empty.getByRole('dialog').getByRole('button', { name: /Close/ }).first().click()
      await empty.getByLabel('Level title').fill('Unsaved phone prerequisite'); await empty.getByLabel('Level title').blur()
      await action(empty, 'Play', 'On phone')
      const unsavedPhone = empty.getByRole('dialog', { name: 'Phone playtest & results', exact: true })
      const saveAndPlay = unsavedPhone.getByRole('button', { name: 'Save draft and create phone playtest', exact: true })
      await saveAndPlay.waitFor()
      await unsavedPhone.getByRole('heading', { name: 'No phone playtests yet', exact: true }).waitFor()
      assert.ok(await saveAndPlay.isEnabled())
      assert.ok(await unsavedPhone.getByRole('button', { name: 'Use saved revision 3', exact: true }).isEnabled())
      assert.equal(await unsavedPhone.getByRole('button', { name: 'Return to editor to save', exact: true }).count(), 0)
      const originalPhone = await unsavedPhone.elementHandle()
      emptyFixture.hold(`/api/v1/drafts/${uiFixture.draftId}`)
      await saveAndPlay.click()
      await unsavedPhone.getByRole('button', { name: 'Create phone playtest', exact: true }).click()
      await empty.locator('.editor-save-state').filter({ hasText: 'Saving draft' }).waitFor()
      assert.ok(!await unsavedPhone.getByRole('button', { name: 'Close playtest', exact: true }).isEnabled())
      assert.ok(!emptyFixture.requests.includes('POST /api/v1/playtest-sessions'), `${name}: phone snapshot must wait for draft acknowledgement`)
      emptyFixture.release(`/api/v1/drafts/${uiFixture.draftId}`)
      await unsavedPhone.getByLabel('Playtest PIN').waitFor()
      await unsavedPhone.locator('.playtest-revision').filter({ hasText: 'Tested saved revision 4' }).waitFor()
      assert.equal(await unsavedPhone.getByRole('heading', { name: 'Unsaved phone prerequisite', exact: true }).count(), 1)
      assert.ok(await empty.evaluate(node => document.querySelector('.playtest-panel') === node, originalPhone), `${name}: save and create must retain the open panel`)
      await screenshot(empty, `phone-save-and-continue-${name}`)
      await readable(empty, `${name} phone save and continue`, results)
      await unsavedPhone.getByRole('button', { name: 'Close playtest', exact: true }).click()
      assert.equal(await empty.locator('.editor-action-play > summary').evaluate(node => node === document.activeElement), true)
      assert.equal(await empty.getByLabel('Level title').inputValue(), 'Unsaved phone prerequisite')
      await empty.close()
      // 1280x720 at 125% browser zoom has 1024x576 CSS pixels. Device scale
      // emulation records that layout without relying on browser-chrome keys.
      const zoomPage = await browser.newPage({ viewport: { width: 1024, height: 576 }, deviceScaleFactor: 1.25 })
      await installUiBrowserFixture(zoomPage, origin)
      await openEditor(zoomPage, origin); await fit(zoomPage, `${name} 125% zoom equivalent`)
      await zoomPage.getByRole('button', { name: 'Saved Versions', exact: true }).click()
      await zoomPage.getByRole('heading', { name: 'Garden pass', exact: true }).waitFor()
      await fit(zoomPage, `${name} 125% versions`)
      await screenshot(zoomPage, `zoom-125-${name}`); await zoomPage.close()
      results.interactions.push('Visitor/author/admin permission states; loading, empty, failed and successful states; profile prerequisite; phone save-and-create retains panel and waits for revision acknowledgement; 125% zoom equivalent')
      assert.deepEqual(errors, [], `${name}: uncaught page errors`)
      const unreadable = results.readability.filter(item => item.violations.length)
      results.baselineContrastFindings = unreadable
      assert.deepEqual(unreadable.flatMap(page => page.violations.filter(item => item.currentControl)), [], `${name}: new navigation/select text must meet contrast requirements`)
    }
    await page.close()
    console.log(`${name}: ${baseline ? 'matching baseline screenshots captured' : 'layout, contrast, keyboard, dialogs and isolated role checks passed'}`)
  } finally { await browser.close() }
}

const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, browser] of [['chromium', chromium], ['webkit', webkit]]) await checkBrowser(name, browser, origin)
} finally {
  await writeFile(`${evidence}/${baseline ? 'baseline' : 'acceptance'}-report.json`, JSON.stringify(report, null, 2) + '\n')
  await server.close()
}
