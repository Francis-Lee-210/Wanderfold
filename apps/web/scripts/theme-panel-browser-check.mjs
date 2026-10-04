import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'
import { selectPaperOption } from './paper-select-helper.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const webRoot = fileURLToPath(new URL('..', import.meta.url))
const evidence = process.env.THEME_PANEL_EVIDENCE_DIRECTORY ?? '/private/tmp/theme-panel-main-check'
const apiOrigin = 'http://127.0.0.1:39996'
const origin = 'http://127.0.0.1:5304'
const viewports = [
  { width: 1280, height: 720 },
  { width: 1024, height: 576 },
  { width: 900, height: 600 },
]
const sourcePaths = [
  'apps/web/src/editor/Workshop.tsx',
  'apps/web/src/editor/palette-usability.css',
  'apps/web/src/editor/view/ThemeFields.tsx',
  'apps/web/src/ui/PaperSelect.tsx',
  'apps/web/src/ui/paper-select.css',
  'apps/web/src/index.css',
  'apps/web/src/App.tsx',
  'apps/web/src/app-navigation.ts',
  'apps/web/scripts/paper-select-helper.mjs',
  'apps/web/scripts/theme-panel-browser-check.mjs',
]
const reportPath = join(evidence, 'browser-results.json')
const report = {
  suite: 'theme-panel-browser-check',
  status: 'running',
  startedAt: new Date().toISOString(),
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourcePaths,
  sourceState: 'Actual Vite development server served the current working tree. No npm lifecycle, generated build, API, account, or database service was started.',
  boundary: 'Chromium and WebKit used a fictional verified author and in-memory draft transport fixture. Requests outside loopback Vite, the fixture API, blob, and data URLs were blocked.',
  requestedViewports: [...viewports, { width: 899, height: 600 }],
  acceptance: {
    disclosure: 'Visible border and surface, hover, keyboard focus, disclosure indicator, native Enter/Space and pointer toggle.',
    adjacency: 'Expanded Theme and scene panel starts no more than 8px below its button.',
    layout: 'Expanded settings preserve a visible material area; search and categories are reachable inside palette controls at every desktop size.',
    scrolling: 'Theme settings and materials scroll independently; short palettes use native outer wheel scrolling to reach search and categories, then native horizontal wheel and category keyboard navigation cover every category.',
    narrow: 'Below 900px, preserve wider-screen guidance and keep the editor inert; do not interact with hidden palette controls.',
  },
  editorContext: 'The fictional blank map exposes the first-level checklist by default. Before measuring available editor height, the checker dismisses it using its visible button and confirms the collapsed first-level toggle; no saved state or onboarding behavior changes.',
  browsers: [],
}

function sha256(value) { return createHash('sha256').update(value).digest('hex') }
async function hashes() {
  return Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha256(await readFile(join(root, path)))])))
}
async function saveReport() {
  report.updatedAt = new Date().toISOString()
  await mkdir(evidence, { recursive: true })
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
}
async function frames(page, count = 2) {
  await page.evaluate(async n => { while (n-- > 0) await new Promise(resolve => requestAnimationFrame(resolve)) }, count)
}
function screenshotPath(browser, viewport) {
  return join(evidence, `${browser}-${viewport.width}x${viewport.height}.png`)
}

async function makeEditor(browser, viewport, browserName) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' })
  const page = await context.newPage()
  const pageErrors = [], blockedRequests = []
  let guideDismissed = false
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || url.origin === apiOrigin || url.protocol === 'blob:' || url.protocol === 'data:') await route.continue()
    else { blockedRequests.push(url.origin + url.pathname); await route.abort() }
  })
  await installAccountBrowserFixture(page, origin, { signedIn: true })
  await page.goto(origin + '/projects')
  await page.getByLabel('Name a new stage', { exact: true }).waitFor()
  await page.getByLabel('Name a new stage', { exact: true }).fill('Theme panel browser check')
  await selectPaperOption(page.getByLabel('Theme', { exact: true }), 'glowworm-gouache-v1')
  await selectPaperOption(page.getByLabel('Scene', { exact: true }), 'glowworm-outdoor')
  await page.locator('.new-stage').getByRole('button', { name: /Create stage/ }).click()
  await page.waitForURL(url => /^\/projects\/[^/]+$/.test(url.pathname), { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Level map canvas', { exact: true }).waitFor()
  const dismissGuide = page.getByRole('button', { name: 'Dismiss first level checklist', exact: true })
  if (await dismissGuide.isVisible()) { await dismissGuide.click(); guideDismissed = true }
  await page.locator('.first-level-toggle').waitFor({ state: 'visible' })
  await page.locator('.palette-theme-summary').waitFor({ state: 'visible' })
  return { context, page, pageErrors, blockedRequests, browserName, guideDismissed }
}

async function computedDisclosure(page) {
  return page.locator('.palette-theme-summary').evaluate(button => {
    const style = getComputedStyle(button)
    const arrow = getComputedStyle(button, '::after')
    const rect = button.getBoundingClientRect()
    return {
      rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height },
      borderWidth: style.borderTopWidth,
      borderStyle: style.borderTopStyle,
      borderColor: style.borderTopColor,
      backgroundColor: style.backgroundColor,
      cursor: style.cursor,
      arrow: arrow.content,
    }
  })
}

async function focusWithKeyboard(page) {
  const button = page.locator('.palette-theme-summary')
  await button.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  return button.evaluate(node => {
    const style = getComputedStyle(node)
    return {
      active: document.activeElement === node,
      focusVisible: node.matches(':focus-visible'),
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor,
    }
  })
}

async function acceptThemeChange(page, select, value) {
  await selectPaperOption(select, value)
  const dialog = page.getByRole('dialog', { name: 'Change theme?', exact: true })
  await frames(page)
  const confirmationShown = await dialog.isVisible()
  if (confirmationShown) {
    await dialog.getByRole('button', { name: 'Apply theme change', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })
  }
  assert.equal(await select.getAttribute('value'), value, `Theme/Scene selection ${value} remains applied after confirmation.`)
  return confirmationShown
}

async function paletteNavigationVisibility(page, controls, search, categories) {
  const [controlsBox, searchBox, categoriesBox, viewport] = await Promise.all([
    controls.boundingBox(), search.boundingBox(), categories.boundingBox(),
    page.evaluate(() => ({ width: innerWidth, height: innerHeight })),
  ])
  const fullyVisible = box => box && box.x >= controlsBox.x - 0.5 && box.y >= controlsBox.y - 0.5 &&
    box.x + box.width <= controlsBox.x + controlsBox.width + 0.5 && box.y + box.height <= controlsBox.y + controlsBox.height + 0.5 &&
    box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= viewport.width + 0.5 && box.y + box.height <= viewport.height + 0.5
  return {
    controlsBox,
    searchBox,
    categoriesBox,
    searchVisible: fullyVisible(searchBox),
    categoriesVisible: fullyVisible(categoriesBox),
  }
}

async function revealPaletteNavigation(page, controls, summary, search, categories) {
  const before = await controls.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  const wheelSteps = []
  let visibility = await paletteNavigationVisibility(page, controls, search, categories)
  for (let attempt = 0; attempt < 12 && !(visibility.searchVisible && visibility.categoriesVisible); attempt++) {
    const controlsBox = await controls.boundingBox()
    const triggerBox = await summary.boundingBox()
    assert.ok(controlsBox && triggerBox, 'Palette controls and their disclosure have measurable hit areas.')
    const point = { x: controlsBox.x + 3, y: Math.max(controlsBox.y + 2, Math.min(triggerBox.y + triggerBox.height / 2, controlsBox.y + controlsBox.height - 2)) }
    const targetIsControls = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.palette-controls') === document.querySelector('.palette-controls') && !document.elementFromPoint(x, y)?.closest('.palette-theme-settings'), point)
    assert.equal(targetIsControls, true, `Outer palette wheel targets the controls gutter at ${JSON.stringify(point)}.`)
    await page.mouse.move(point.x, point.y)
    await page.mouse.wheel(0, 32)
    wheelSteps.push(32)
    await frames(page, 3)
    visibility = await paletteNavigationVisibility(page, controls, search, categories)
  }
  const after = await controls.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  assert.equal(visibility.searchVisible, true, `Palette search is reachable inside controls: ${JSON.stringify(visibility)}`)
  assert.equal(visibility.categoriesVisible, true, `Palette categories are reachable inside controls: ${JSON.stringify(visibility)}`)
  if (before.content > before.height && (before.top === 0)) assert.ok(after.top > 0, 'Short expanded controls can be reached with native pointer-wheel scrolling.')
  return { before, after, wheelSteps, visibility }
}

async function visiblePointerTargets(page) {
  return page.evaluate(() => {
    const tabs = document.querySelector('.palette-tabs')
    const controls = document.querySelector('.palette-controls')
    const tabsRect = tabs.getBoundingClientRect()
    const controlsRect = controls.getBoundingClientRect()
    const clip = {
      left: Math.max(tabsRect.left, controlsRect.left, 0),
      right: Math.min(tabsRect.right, controlsRect.right, innerWidth),
      top: Math.max(tabsRect.top, controlsRect.top, 0),
      bottom: Math.min(tabsRect.bottom, controlsRect.bottom, innerHeight),
    }
    return Array.from(tabs.querySelectorAll('[role="tab"]'), tab => {
      const rect = tab.getBoundingClientRect()
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2
      const hit = document.elementFromPoint(x, y)
      return {
        label: tab.textContent.trim(), x, y,
        visible: x >= clip.left && x <= clip.right && y >= clip.top && y <= clip.bottom,
        hit: hit === tab || tab.contains(hit),
      }
    }).filter(target => target.visible && target.hit)
  })
}

async function focusedTabVisibility(page) {
  return page.evaluate(() => {
    const row = document.querySelector('.palette-tabs')
    const controls = document.querySelector('.palette-controls')
    const tab = document.activeElement
    if (!row || !controls || !tab?.matches('[role="tab"]')) return null
    const tabRect = tab.getBoundingClientRect(), rowRect = row.getBoundingClientRect(), controlsRect = controls.getBoundingClientRect()
    const clip = { left: Math.max(rowRect.left, controlsRect.left, 0), right: Math.min(rowRect.right, controlsRect.right, innerWidth), top: Math.max(rowRect.top, controlsRect.top, 0), bottom: Math.min(rowRect.bottom, controlsRect.bottom, innerHeight) }
    const x = tabRect.left + tabRect.width / 2, y = tabRect.top + tabRect.height / 2
    const hit = document.elementFromPoint(x, y)
    const rect = value => ({ left: value.left, right: value.right, top: value.top, bottom: value.bottom, width: value.width, height: value.height })
    const visibleIntersection = { width: Math.max(0, Math.min(tabRect.right, clip.right) - Math.max(tabRect.left, clip.left)), height: Math.max(0, Math.min(tabRect.bottom, clip.bottom) - Math.max(tabRect.top, clip.top)) }
    const fullyVisible = tabRect.left >= clip.left - 0.5 && tabRect.right <= clip.right + 0.5 && tabRect.top >= clip.top - 0.5 && tabRect.bottom <= clip.bottom + 0.5
    return {
      label: tab.textContent.trim(), x, y, tabRect: rect(tabRect), rowRect: rect(rowRect), controlsRect: rect(controlsRect), clip,
      centerVisible: x >= clip.left && x <= clip.right && y >= clip.top && y <= clip.bottom, fullyVisible, visibleIntersection,
      hitAtCenter: hit ? { tag: hit.tagName, id: hit.id, className: typeof hit.className === 'string' ? hit.className : '', role: hit.getAttribute('role'), text: hit.textContent?.trim().slice(0, 60) } : null,
      hitIsTab: hit === tab || tab.contains(hit), focusVisible: tab.matches(':focus-visible'),
      controlsScroll: { top: controls.scrollTop, height: controls.clientHeight, content: controls.scrollHeight },
      categoriesScroll: { left: row.scrollLeft, clientWidth: row.clientWidth, scrollWidth: row.scrollWidth, overflowX: getComputedStyle(row).overflowX },
    }
  })
}

async function visibleScrollPoint(page, targetSelector, clipSelector) {
  const point = await page.evaluate(({ targetSelector, clipSelector }) => {
    const target = document.querySelector(targetSelector)
    const clip = document.querySelector(clipSelector)
    if (!target || !clip) return null
    const rect = target.getBoundingClientRect(), clipRect = clip.getBoundingClientRect()
    const left = Math.max(rect.left, clipRect.left, 0), right = Math.min(rect.right, clipRect.right, innerWidth)
    const top = Math.max(rect.top, clipRect.top, 0), bottom = Math.min(rect.bottom, clipRect.bottom, innerHeight)
    if (right - left < 4 || bottom - top < 4) return null
    const x = (left + right) / 2, y = (top + bottom) / 2
    const hit = document.elementFromPoint(x, y)
    return { x, y, hitTarget: hit === target || target.contains(hit), visibleWidth: right - left, visibleHeight: bottom - top }
  }, { targetSelector, clipSelector })
  assert.ok(point && point.hitTarget, `Native wheel point lies inside visible ${targetSelector} pixels: ${JSON.stringify(point)}`)
  return point
}

async function checkCategoryPointerAndKeyboard(page, categories, controls, browserName, viewport) {
  const tabs = categories.getByRole('tab')
  const labels = await tabs.allTextContents()
  const pointerVisited = new Set()
  const horizontalWheel = []
  for (let attempt = 0; attempt < 48 && pointerVisited.size < labels.length; attempt++) {
    const visible = await visiblePointerTargets(page)
    for (const target of visible) {
      if (pointerVisited.has(target.label)) continue
      await page.mouse.click(target.x, target.y)
      await frames(page)
      const selected = categories.getByRole('tab', { name: target.label, exact: true })
      assert.equal(await selected.getAttribute('aria-selected'), 'true', `Native pointer activates visible category “${target.label}”.`)
      pointerVisited.add(target.label)
    }
    if (pointerVisited.size === labels.length) break
    const before = await categories.evaluate(node => node.scrollLeft)
    const box = await categories.boundingBox()
    assert.ok(box, 'Horizontally scrolling category row has a visible hit area.')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(80, 0)
    await frames(page, 3)
    const after = await categories.evaluate(node => node.scrollLeft)
    horizontalWheel.push({ before, after, deltaX: 80 })
    assert.ok(after > before, `Native horizontal wheel reveals the next category row segment (${before} -> ${after}).`)
  }
  assert.deepEqual([...pointerVisited].sort(), [...labels].map(label => label.trim()).sort(), 'Native horizontal scrolling and pointer hit-testing reach every category.')

  const keyboardVisited = []
  const keyboardFocus = []
  let partialFocusScreenshot
  await page.keyboard.press('Home')
  for (let index = 0; index < labels.length; index++) {
    const active = await page.evaluate(() => document.activeElement?.textContent?.trim())
    const expected = labels[index].trim()
    assert.equal(active, expected, `Roving keyboard focus reaches category ${index + 1}: ${expected}.`)
    await page.keyboard.press('Enter')
    await frames(page)
    const selected = categories.getByRole('tab', { name: expected, exact: true })
    assert.equal(await selected.getAttribute('aria-selected'), 'true', `Enter activates category “${expected}”.`)
    const visibleAfterFocus = await focusedTabVisibility(page)
    if (!visibleAfterFocus?.fullyVisible && !partialFocusScreenshot) {
      const screenshot = join(evidence, `${browserName}-${viewport.width}x${viewport.height}-keyboard-${String(index + 1).padStart(2, '0')}-${expected.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}.png`)
      await page.screenshot({ path: screenshot, fullPage: false })
      partialFocusScreenshot = relative(evidence, screenshot)
    }
    assert.equal(visibleAfterFocus?.label, expected, `Roving focus remains on “${expected}”: ${JSON.stringify(visibleAfterFocus)}`)
    assert.equal(visibleAfterFocus?.focusVisible, true, `Keyboard focus styling is visible on “${expected}”: ${JSON.stringify(visibleAfterFocus)}`)
    assert.equal(visibleAfterFocus?.fullyVisible, true, `Focused category “${expected}” fits completely inside the category row and controls viewport: ${JSON.stringify(visibleAfterFocus)}`)
    keyboardVisited.push(expected)
    keyboardFocus.push(visibleAfterFocus)
    if (index < labels.length - 1) await page.keyboard.press('ArrowRight')
  }
  return { labels: labels.map(label => label.trim()), pointerVisited: [...pointerVisited], keyboardVisited, keyboardFocus, partialFocusScreenshot, horizontalWheel }
}

async function checkDesktopViewport(session, viewport, firstViewport) {
  const { page, browserName } = session
  if (!firstViewport) {
    await page.setViewportSize(viewport)
    await frames(page, 3)
  }
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  const summary = palette.locator('.palette-theme-summary')
  const settings = palette.locator('.palette-theme-settings')
  const search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
  const categories = palette.getByRole('tablist', { name: 'Palette categories', exact: true })
  const controls = palette.locator('.palette-controls')
  const materialList = palette.locator('.palette-scroll')
  if (await summary.getAttribute('aria-expanded') === 'true') await summary.click()
  await page.mouse.move(1, 1)
  await frames(page)
  assert.equal(await palette.isVisible(), true, `${viewport.width}px editor palette is visible.`)
  assert.equal(await summary.getAttribute('aria-expanded'), 'false', 'Theme and scene starts closed.')
  assert.equal(await summary.getAttribute('aria-controls'), 'palette-theme-settings', 'The disclosure retains its accessible settings relationship.')
  assert.equal(await settings.getAttribute('id'), 'palette-theme-settings')

  const disclosure = await computedDisclosure(page)
  assert.ok(Number.parseFloat(disclosure.borderWidth) >= 1, 'Trigger has a visible border.')
  assert.notEqual(disclosure.backgroundColor, 'rgba(0, 0, 0, 0)', 'Trigger has a visible surface.')
  assert.equal(disclosure.cursor, 'pointer', 'Trigger signals clickability on hover.')
  assert.ok(disclosure.arrow.includes('⌄'), 'Closed trigger has a disclosure indicator.')
  const box = await summary.boundingBox()
  assert.ok(box, 'Disclosure trigger has a visible hit area.')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const hover = await summary.evaluate(node => ({
    active: node.matches(':hover'),
    backgroundColor: getComputedStyle(node).backgroundColor,
    borderColor: getComputedStyle(node).borderTopColor,
  }))
  assert.equal(hover.active, true, 'Pointer reaches the disclosure button itself.')
  assert.notEqual(hover.backgroundColor, disclosure.backgroundColor, 'Hover visibly changes the button surface.')
  assert.notEqual(hover.borderColor, disclosure.borderColor, 'Hover visibly changes the button border.')

  const pointerToggles = []
  if (firstViewport) {
    await summary.click()
    pointerToggles.push(await summary.getAttribute('aria-expanded'))
    await summary.click()
    pointerToggles.push(await summary.getAttribute('aria-expanded'))
    assert.deepEqual(pointerToggles, ['true', 'false'], 'Native pointer click opens and closes Theme and scene settings.')
  }

  const focus = await focusWithKeyboard(page)
  assert.equal(focus.active, true)
  assert.equal(focus.focusVisible, true, 'Keyboard navigation exposes the focus-visible state.')
  assert.equal(focus.outlineWidth, '2px')
  assert.equal(focus.outlineStyle, 'solid')

  let keyboardToggles = []
  if (firstViewport) {
    await page.keyboard.press('Space')
    keyboardToggles.push(await summary.getAttribute('aria-expanded'))
    await page.keyboard.press('Enter')
    keyboardToggles.push(await summary.getAttribute('aria-expanded'))
    await page.keyboard.press('Space')
    keyboardToggles.push(await summary.getAttribute('aria-expanded'))
  } else if (await summary.getAttribute('aria-expanded') === 'false') {
    await page.keyboard.press('Space')
  }
  assert.equal(await summary.getAttribute('aria-expanded'), 'true', 'Theme settings open through the native keyboard action.')
  assert.equal(await settings.isVisible(), true)
  await frames(page)

  const geometry = await page.evaluate(() => {
    const rect = selector => {
      const value = document.querySelector(selector).getBoundingClientRect()
      return { top: value.top, bottom: value.bottom, height: value.height }
    }
    const button = document.querySelector('.palette-theme-summary')
    const buttonRect = button.getBoundingClientRect()
    const settings = document.querySelector('.palette-theme-settings')
    const settingsRect = settings.getBoundingClientRect()
    const searchRect = document.querySelector('.palette-search').getBoundingClientRect()
    const tabsRect = document.querySelector('.palette-tabs').getBoundingClientRect()
    const controls = document.querySelector('.palette-controls')
    const controlsRect = controls.getBoundingClientRect()
    const list = document.querySelector('.palette-scroll')
    const listRect = list.getBoundingClientRect()
    const paletteRect = document.querySelector('.palette').getBoundingClientRect()
    return {
      button: { top: buttonRect.top, bottom: buttonRect.bottom, height: buttonRect.height },
      panel: { top: settingsRect.top, bottom: settingsRect.bottom, height: settingsRect.height, gap: settingsRect.top - buttonRect.bottom, maxHeight: getComputedStyle(settings).maxHeight, overflowY: getComputedStyle(settings).overflowY, scrollHeight: settings.scrollHeight, clientHeight: settings.clientHeight },
      controls: { top: controlsRect.top, bottom: controlsRect.bottom, height: controlsRect.height, scrollTop: controls.scrollTop, clientHeight: controls.clientHeight, scrollHeight: controls.scrollHeight, overflowY: getComputedStyle(controls).overflowY },
      search: { ...rect('.palette-search'), visible: searchRect.height > 0, visibleHeight: Math.max(0, Math.min(searchRect.bottom, controlsRect.bottom) - Math.max(searchRect.top, controlsRect.top)) },
      categories: { ...rect('.palette-tabs'), visible: tabsRect.height > 0, visibleHeight: Math.max(0, Math.min(tabsRect.bottom, controlsRect.bottom) - Math.max(tabsRect.top, controlsRect.top)), count: document.querySelectorAll('.palette-tabs [role="tab"]').length, scrollWidth: document.querySelector('.palette-tabs').scrollWidth, clientWidth: document.querySelector('.palette-tabs').clientWidth, scrollLeft: document.querySelector('.palette-tabs').scrollLeft },
      materials: { ...rect('.palette-scroll'), scrollHeight: list.scrollHeight, clientHeight: list.clientHeight, scrollTop: list.scrollTop, visibleHeight: Math.max(0, Math.min(listRect.bottom, paletteRect.bottom) - Math.max(listRect.top, paletteRect.top)) },
      palette: { top: paletteRect.top, bottom: paletteRect.bottom, height: paletteRect.height },
    }
  })
  assert.ok(geometry.panel.gap >= 0 && geometry.panel.gap <= 8.01, `Expanded panel gap ${geometry.panel.gap}px is directly below the trigger.`)
  assert.ok(geometry.materials.visibleHeight >= 24, `A usable material-list area remains visible (${geometry.materials.visibleHeight}px): ${JSON.stringify({ viewport, search: geometry.search, categories: geometry.categories, materials: geometry.materials, palette: geometry.palette })}`)
  const beforeScrollScreenshot = screenshotPath(browserName, viewport)
  await page.screenshot({ path: beforeScrollScreenshot, fullPage: false })

  const paletteNavigation = await revealPaletteNavigation(page, controls, summary, search, categories)
  assert.ok(paletteNavigation.visibility.searchVisible && paletteNavigation.visibility.categoriesVisible, `Search and categories are fully reachable in the palette controls at ${viewport.width}px.`)

  if (firstViewport) {
    const theme = palette.getByLabel('Theme', { exact: true })
    await acceptThemeChange(page, theme, 'alpine-gouache-v1')
    const scene = palette.getByLabel('Scene', { exact: true })
    await acceptThemeChange(page, scene, 'alpine-snow')
    assert.match(await summary.innerText(), /Alpine.*snowline/i)
  }

  await settings.evaluate(node => { node.scrollTop = 0 })
  await materialList.evaluate(node => { node.scrollTop = 0 })
  const initialSettingsScroll = await settings.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  const searchBox = paletteNavigation.visibility.searchBox
  const categoryBox = paletteNavigation.visibility.categoriesBox
  assert.ok(searchBox && categoryBox, 'Reachable search and category controls have hit areas.')
  const controlsTopBeforeSettings = await controls.evaluate(node => node.scrollTop)
  const settingsPoint = await visibleScrollPoint(page, '.palette-theme-settings', '.palette-controls')
  await page.mouse.move(settingsPoint.x, settingsPoint.y)
  await page.mouse.wheel(0, 60)
  await frames(page)
  const settingsAfterWheel = await settings.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  const controlsAfterSettingsWheel = await controls.evaluate(node => node.scrollTop)
  assert.ok(settingsAfterWheel.content > settingsAfterWheel.height, 'Expanded settings have independent overflow on this viewport.')
  assert.ok(settingsAfterWheel.top > 0, 'Wheel scroll moves the settings panel itself.')
  assert.equal(controlsAfterSettingsWheel, controlsTopBeforeSettings, 'Settings scrolling does not move the outer palette controls.')
  assert.deepEqual(await search.boundingBox(), searchBox, 'Search stays fixed while settings scroll.')
  assert.deepEqual(await categories.boundingBox(), categoryBox, 'Categories stay fixed while settings scroll.')
  const listTopWhileSettingsScroll = await materialList.evaluate(node => node.scrollTop)

  await settings.evaluate(node => { node.scrollTop = 0 })
  const categoryNavigation = await checkCategoryPointerAndKeyboard(page, categories, controls, browserName, viewport)
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await frames(page)
  assert.equal(await categories.getByRole('tab', { name: categoryNavigation.labels[0], exact: true }).getAttribute('aria-selected'), 'true', 'Home and Enter return to the first category for material verification.')
  await search.fill('')
  const categoryOverflow = await materialList.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  assert.ok(categoryOverflow.height > 0, 'Material list has a nonzero client area.')
  assert.ok(categoryOverflow.content > categoryOverflow.height, 'Building blocks have enough content to scroll independently.')
  const listBox = await materialList.boundingBox()
  assert.ok(listBox && listBox.height > 24)
  const listPoint = await visibleScrollPoint(page, '.palette-scroll', '.palette')
  await page.mouse.move(listPoint.x, listPoint.y)
  await page.mouse.wheel(0, 320)
  await frames(page)
  const materialAfterWheel = await materialList.evaluate(node => ({ top: node.scrollTop, height: node.clientHeight, content: node.scrollHeight }))
  assert.ok(materialAfterWheel.top > 0, 'Wheel scroll moves the material list itself.')
  assert.equal(await settings.evaluate(node => node.scrollTop), 0, 'Material scrolling does not move Theme/Scene settings.')
  assert.equal(listTopWhileSettingsScroll, 0, 'Settings scrolling does not move material items.')
  assert.equal(await controls.evaluate(node => node.scrollTop), controlsTopBeforeSettings, 'Material scrolling does not move search or categories.')
  const scrolledScreenshot = screenshotPath(browserName, viewport).replace('.png', '-scrolled.png')
  await page.screenshot({ path: scrolledScreenshot, fullPage: false })
  await search.fill('Traveller start')
  await palette.getByRole('button', { name: /^Traveller start/ }).waitFor({ state: 'visible' })
  assert.equal(await categories.getByRole('tab', { name: categoryNavigation.labels[0], exact: true }).getAttribute('aria-selected'), 'true')
  await search.fill('')
  assert.equal(await search.isVisible(), true, 'Search stays usable with Theme/Scene expanded.')
  assert.equal(await categories.isVisible(), true, 'Categories stay usable with Theme/Scene expanded.')

  return {
    viewport,
    affordance: { disclosure, hover, pointerToggles, focus, keyboardToggles },
    geometry,
    scrolling: { paletteControls: paletteNavigation, settings: { before: initialSettingsScroll, afterWheel: settingsAfterWheel, outerScrollStayed: controlsAfterSettingsWheel === controlsTopBeforeSettings }, materialList: { before: categoryOverflow, afterWheel: materialAfterWheel, outerScrollStayed: await controls.evaluate(node => node.scrollTop) === controlsTopBeforeSettings }, categories: categoryNavigation, searchAndCategoriesReachable: true, searchResult: 'Traveller start', selectedCategory: categoryNavigation.labels[0] },
    selection: { theme: await palette.getByLabel('Theme', { exact: true }).getAttribute('value'), scene: await palette.getByLabel('Scene', { exact: true }).getAttribute('value') },
    screenshots: [relative(evidence, beforeScrollScreenshot), relative(evidence, scrolledScreenshot)],
  }
}

async function runBrowser(browserName, browserType) {
  const browser = await browserType.launch({ headless: true })
  let session
  try {
    session = await makeEditor(browser, viewports[0], browserName)
    const result = { browser: browserName, browserVersion: browser.version(), status: 'running', editorContext: { firstLevelChecklistDismissed: session.guideDismissed }, viewports: [] }
    for (const [index, viewport] of viewports.entries()) {
      result.viewports.push(await checkDesktopViewport(session, viewport, index === 0))
    }
    const { page } = session
    await page.setViewportSize({ width: 899, height: 600 })
    await frames(page, 3)
    const narrow = await page.evaluate(() => {
      const fallback = document.querySelector('.workshop-fallback')
      const editor = document.querySelector('.editor-body')
      const palette = document.querySelector('.palette')
      return {
        guidanceVisible: fallback.getBoundingClientRect().height > 0 && getComputedStyle(fallback).display !== 'none',
        guidanceText: fallback.textContent.trim(),
        editorInert: editor.hasAttribute('inert'),
        editorDisplay: getComputedStyle(editor).display,
        paletteVisible: palette.getBoundingClientRect().height > 0 && getComputedStyle(palette).display !== 'none',
      }
    })
    assert.equal(narrow.guidanceVisible, true, 'Below 900px, wider-screen guidance remains visible.')
    assert.match(narrow.guidanceText, /Continue editing on a wider screen/)
    assert.equal(narrow.editorInert, true, 'Below 900px, the desktop editor stays inert.')
    assert.equal(narrow.editorDisplay, 'none')
    assert.equal(narrow.paletteVisible, false, 'The hidden palette is not shown or interacted with below 900px.')
    const narrowScreenshot = join(evidence, `${browserName}-899x600-guidance.png`)
    await page.screenshot({ path: narrowScreenshot, fullPage: false })
    result.narrow = { viewport: { width: 899, height: 600 }, ...narrow, screenshot: relative(evidence, narrowScreenshot) }
    assert.deepEqual(session.blockedRequests, [], 'No external request escaped the loopback fixture boundary.')
    assert.deepEqual(session.pageErrors, [], 'No unhandled browser errors occurred.')
    result.pageErrors = session.pageErrors
    result.blockedRequests = session.blockedRequests
    result.status = 'passed'
    report.browsers.push(result)
    console.log(`${browserName}: passed ${result.viewports.length} desktop sizes plus narrow guidance`)
  } finally {
    await session?.context.close()
    await browser.close()
  }
}

let server
let failure
try {
  await mkdir(evidence, { recursive: true })
  report.sourceSha256 = await hashes()
  server = await createServer({
    root: webRoot,
    configLoader: 'runner',
    envDir: false,
    logLevel: 'error',
    define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
    cacheDir: join(evidence, '.vite-cache'),
    server: { host: '127.0.0.1', port: 5304, strictPort: true },
  })
  await server.listen()
  report.viteOrigin = origin
  for (const [name, browser] of [['chromium', chromium], ['webkit', webkit]]) await runBrowser(name, browser)
  report.sourceSha256After = await hashes()
  assert.deepEqual(report.sourceSha256After, report.sourceSha256, 'The tested editor source did not change during the browser run.')
  report.status = 'passed'
} catch (error) {
  failure = error
  report.status = 'failed'
  report.error = error instanceof Error ? error.message : String(error)
  console.error(report.error)
} finally {
  await server?.close()
  report.completedAt = new Date().toISOString()
  await saveReport()
}
if (failure) process.exitCode = 1
else console.log(`Evidence: ${reportPath}`)
