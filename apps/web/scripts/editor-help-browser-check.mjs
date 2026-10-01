import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'

// Focused CSS/geometry regression checks. The harness imports the production
// HelpButton; the editor uses fictional account transport fixtures only.
const root = fileURLToPath(new URL('..', import.meta.url))
const repository = fileURLToPath(new URL('../../..', import.meta.url))
const evidence = process.env.EDITOR_HELP_EVIDENCE_DIRECTORY ?? await mkdtemp(`${tmpdir()}/swaybound-editor-help-`)
const report = { date: new Date().toISOString(), commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository }).toString().trim(), fixtureBoundary: 'Production HelpButton geometry harness and fictional owner editor transport; no real account, API, database or gameplay acceptance.', browsers: [] }
report.sourceSha256 = Object.fromEntries(await Promise.all(['src/learn/HelpButton.tsx', 'src/learn/learn.css', 'src/App.css'].map(async path => [path, createHash('sha256').update(await readFile(`${root}/${path}`)).digest('hex')])))
const harness = `<!doctype html><html><head><title>Help geometry check</title></head><body><div id="root"></div><script type="module">
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HelpButton } from '/src/learn/HelpButton.tsx';
import { GuideSidebar } from '/src/learn/GuideSidebar.tsx';
import '/src/index.css';
const h = React.createElement;
const { useState } = React;
function App() {
  const [topic, setTopic] = useState(null), [modalTopic, setModalTopic] = useState(null);
  return h(React.Fragment, null,
    h('button', { id: 'keyboard-start', style: { position: 'fixed', left: '40%', top: '40%' } }, 'Start keyboard check'),
    ...['left-top', 'right-top', 'left-bottom', 'right-bottom'].map(position => h('div', { key: position, className: 'help-test-panel', 'data-position': position, style: { [position.startsWith('left') ? 'left' : 'right']: '8px', [position.endsWith('top') ? 'top' : 'bottom']: '8px' } }, h(HelpButton, { topic: 'map-size', label: position, onOpen: setTopic }), h('div', { style: { height: '500px' } }))),
    h('button', { id: 'open-modal', onClick: () => document.querySelector('dialog').showModal(), style: { position: 'fixed', left: '40%', top: '50%' } }, 'Open modal'),
    topic && h(GuideSidebar, { topicId: topic, onTopic: setTopic, onClose: () => setTopic(null) }),
    h('dialog', { style: { width: '240px', height: '180px', overflow: 'auto', padding: '8px' } }, h(HelpButton, { topic: 'map-size', label: 'Modal map help', onOpen: setModalTopic }), h('div', { style: { height: '500px' } }), modalTopic && h(GuideSidebar, { topicId: modalTopic, onTopic: setModalTopic, onClose: () => setModalTopic(null) })));
}
createRoot(document.querySelector('#root')).render(h(App));
</script><style>.help-test-panel { position: fixed; width: 60px; height: 60px; overflow: auto; padding: 8px; border: 1px solid #223c42; }</style></body></html>`

async function hintBounds(page, trigger, scenario) {
  const id = await trigger.getAttribute('aria-describedby')
  const hint = page.locator(`[id="${id}"]`)
  await hint.waitFor({ state: 'visible' })
  // Browser scroll/resize notifications arrive after the DOM operation.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.waitForFunction(id => {
    const hint = document.getElementById(id), box = hint.getBoundingClientRect()
    const viewport = visualViewport, left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0
    return box.left >= left + 7.5 && box.top >= top + 7.5 && box.right <= left + (viewport?.width ?? innerWidth) - 7.5 && box.bottom <= top + (viewport?.height ?? innerHeight) - 7.5
  }, id)
  const result = await hint.evaluate(node => {
    const box = node.getBoundingClientRect()
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height, viewport: { width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight, left: visualViewport?.offsetLeft ?? 0, top: visualViewport?.offsetTop ?? 0 }, placement: node.dataset.placement, host: node.parentElement.tagName }
  })
  for (const edge of ['left', 'top']) assert.ok(result[edge] >= result.viewport[edge] + 7.5, `${scenario}: ${edge} stays inside viewport`)
  assert.ok(result.right <= result.viewport.left + result.viewport.width - 7.5, `${scenario}: right stays inside viewport`)
  assert.ok(result.bottom <= result.viewport.top + result.viewport.height - 7.5, `${scenario}: bottom stays inside viewport`)
  return { scenario, ...result }
}

async function geometry(browser, origin, name) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } })
  const measurements = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(`${origin}/__editor-help-check.html`)
    for (const corner of ['left-top', 'right-top', 'left-bottom', 'right-bottom']) {
      const button = page.getByRole('button', { name: corner, exact: true })
      await button.hover()
      measurements.push(await hintBounds(page, button, `${corner} hover`))
      assert.equal(measurements.at(-1).host, 'BODY')
      await page.mouse.move(450, 300)
    }
    await page.getByRole('button', { name: 'Start keyboard check' }).focus()
    for (const corner of ['left-top', 'right-top', 'left-bottom', 'right-bottom']) {
      await page.keyboard.press('Tab')
      const button = page.getByRole('button', { name: corner, exact: true })
      assert.equal(await button.evaluate(node => node === document.activeElement), true)
      measurements.push(await hintBounds(page, button, `${corner} keyboard Tab`))
    }
    const leftTop = page.getByRole('button', { name: 'left-top', exact: true })
    await leftTop.focus()
    const before = await hintBounds(page, leftTop, 'before nested scroll')
    await page.locator('[data-position="left-top"]').evaluate(node => { node.scrollTop = 12 })
    const after = await hintBounds(page, leftTop, 'after nested scroll')
    assert.equal(Math.round(before.top - after.top), 12, 'Focused hint follows its scrolling anchor')
    measurements.push(before, after)
    await page.getByRole('button', { name: 'right-bottom', exact: true }).focus()
    for (const viewport of [{ width: 900, height: 540 }, { width: 1440, height: 960 }]) {
      await page.setViewportSize(viewport)
      measurements.push(await hintBounds(page, page.getByRole('button', { name: 'right-bottom', exact: true }), `resize ${viewport.width}x${viewport.height}`))
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '22px' })
    measurements.push(await hintBounds(page, page.getByRole('button', { name: 'right-bottom', exact: true }), 'larger text'))
    await page.screenshot({ path: `${evidence}/${name}-help-edge.png` })
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    if (name === 'chromium') {
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.5 })
      measurements.push(await hintBounds(page, page.getByRole('button', { name: 'right-bottom', exact: true }), '1.5x visual viewport zoom'))
      await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
      await session.detach()
    }
    await page.getByRole('button', { name: 'Open modal' }).click()
    const modalHelp = page.getByRole('button', { name: 'Modal map help' })
    await modalHelp.hover()
    measurements.push(await hintBounds(page, modalHelp, 'native modal hover'))
    assert.equal(measurements.at(-1).host, 'DIALOG', 'Modal tooltip remains in native dialog top layer')
    await page.mouse.move(20, 20); await modalHelp.focus()
    measurements.push(await hintBounds(page, modalHelp, 'native modal focus'))
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Close guide' }).waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Close guide' }).waitFor({ state: 'detached' })
    assert.equal(await modalHelp.evaluate(node => node === document.activeElement), true, 'Modal guide closing restores opener focus')
    assert.equal(await page.locator('dialog').evaluate(node => node.open), true)
    await page.screenshot({ path: `${evidence}/${name}-modal-help.png` })
    assert.deepEqual(errors, [])
    return measurements
  } catch (error) {
    await page.screenshot({ path: `${evidence}/${name}-geometry-failure.png`, fullPage: true })
    throw error
  } finally { await page.close() }
}

function contrast(foreground, background) {
  function luminance(color) {
    const rgb = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => { const normalized = value / 255; return normalized <= .04045 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4 })
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]
  }
  const a = luminance(foreground), b = luminance(background)
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
}

async function editor(browser, origin, name) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } })
  const errors = [], states = []
  page.on('pageerror', error => errors.push(error.message))
  await installAccountBrowserFixture(page, origin)
  try {
    await page.goto(origin)
    await page.getByRole('button', { name: /Open stage/ }).click()
    await page.getByLabel('Level map canvas').waitFor()
    const title = page.getByLabel('Level title')
    const sample = 'First level · novice audit 2026-10-01'
    await title.fill(sample); await title.press('Tab')
    const titleBox = await title.boundingBox(), headerBox = await page.locator('.workshop-header').boundingBox()
    assert.ok(titleBox.width >= 960, '1024 layout gives editable title the full second row')
    const titleTextWidth = await title.evaluate(node => { const style = getComputedStyle(node), canvas = document.createElement('canvas'), context = canvas.getContext('2d'); context.font = style.font; return context.measureText(node.value).width })
    assert.ok(titleTextWidth < titleBox.width - 4, 'Complete audit title is visible')
    assert.ok(headerBox.height <= 90, 'Compact header stays within 90px')
    const exportBox = await page.getByRole('button', { name: /Export JSON/ }).boundingBox(), playBox = await page.getByRole('button', { name: 'Play here', exact: true }).boundingBox()
    assert.ok(playBox.x - (exportBox.x + exportBox.width) >= 7, 'Export JSON and Play here have distinct spacing')
    await page.getByRole('tab', { name: 'Journey', exact: true }).click()
    const palette = page.locator('.component-options .guide-component-option > button').filter({ hasText: 'Exit light' }).first()
    async function record(state) {
      const colors = await palette.evaluate(node => { const style = getComputedStyle(node), small = getComputedStyle(node.querySelector('small')); return { foreground: style.color, background: style.backgroundColor, metadata: small.color, opacity: style.opacity, metadataOpacity: small.opacity, borderStyle: style.borderStyle, boxShadow: style.boxShadow, outline: style.outlineStyle } })
      const textContrast = contrast(colors.foreground, colors.background), metadataContrast = contrast(colors.metadata, colors.background)
      assert.ok(textContrast >= 4.5 && metadataContrast >= 4.5, `${state} labels and metadata meet 4.5:1: ${JSON.stringify(colors)}`)
      assert.equal(colors.opacity, '1'); assert.equal(colors.metadataOpacity, '1')
      states.push({ state, ...colors, textContrast, metadataContrast })
    }
    await record('default')
    await palette.click(); await page.mouse.move(500, 400); await record('selected')
    await palette.hover(); await record('selected hover')
    await page.mouse.move(500, 400); await palette.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await record('selected keyboard focus')
    assert.equal(states.at(-1).outline, 'solid')
    if (name === 'chromium') await page.screenshot({ path: `${evidence}/${name}-palette-selected.png` })
    await palette.evaluate(node => { node.disabled = true }); await record('disabled CSS fixture')
    assert.equal(states.at(-1).borderStyle, 'dashed')
    await palette.evaluate(node => { node.disabled = false })
    const placementActions = []
    for (const label of ['Fit size to map', 'Default size']) {
      const action = page.locator('.placement-size-actions').getByRole('button', { name: label, exact: true })
      async function recordAction(state) {
        const style = await action.evaluate(node => { const style = getComputedStyle(node); return { foreground: style.color, background: style.backgroundColor, opacity: style.opacity, outline: style.outlineStyle } })
        const ratio = contrast(style.foreground, style.background)
        assert.ok(ratio >= 4.5 && style.opacity === '1', `${label} ${state} stays readable`)
        placementActions.push({ label, state, ...style, contrast: ratio })
      }
      await page.mouse.move(500, 400); await recordAction('default')
      await action.hover(); await recordAction('hover')
      await page.mouse.move(500, 400); await action.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await recordAction('keyboard focus')
      assert.equal(placementActions.at(-1).outline, 'solid')
    }
    await page.screenshot({ path: `${evidence}/${name}-editor-1024.png` })
    const dimensions = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth, canvasHeight: document.querySelector('.map-surface').clientHeight }))
    assert.ok(dimensions.page <= dimensions.viewport + 1, 'Editor does not overflow horizontally')
    assert.ok(dimensions.canvasHeight >= 350, 'Compact chrome retains useful canvas height')
    await page.setViewportSize({ width: 899, height: 768 })
    await page.getByRole('heading', { name: /wider|desktop/i }).waitFor()
    assert.equal(await page.getByLabel('Level map canvas').isVisible(), false, 'Narrow-screen desktop-first boundary is retained')
    assert.deepEqual(errors, [])
    return { states, placementActions, dimensions, title: { width: titleBox.width, measuredTextWidth: titleTextWidth, headerHeight: headerBox.height }, exportPlayGap: playBox.x - (exportBox.x + exportBox.width), narrowDesktopNotice: 'passed' }
  } catch (error) {
    await page.screenshot({ path: `${evidence}/${name}-editor-failure.png`, fullPage: true })
    throw error
  } finally { await page.close() }
}

await mkdir(evidence, { recursive: true })
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0 }, plugins: [{ name: 'help-check-harness', configureServer(server) { server.middlewares.use('/__editor-help-check.html', async (_request, response) => { response.setHeader('Content-Type', 'text/html'); response.end(await server.transformIndexHtml('/__editor-help-check.html', harness)) }) } }] })
try {
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = `http://127.0.0.1:${address.port}`
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => !process.env.EDITOR_HELP_BROWSERS || process.env.EDITOR_HELP_BROWSERS.split(',').includes(name))) {
    const browser = await type.launch({ headless: true })
    try {
      const result = { name, geometry: await geometry(browser, origin, name) }
      report.browsers.push(result)
      await writeFile(`${evidence}/browser-results.json`, JSON.stringify(report, null, 2) + '\n')
      if (process.env.EDITOR_HELP_GEOMETRY_ONLY !== '1') result.editor = await editor(browser, origin, name)
      await writeFile(`${evidence}/browser-results.json`, JSON.stringify(report, null, 2) + '\n')
      console.log(`${name}: tooltip edges, nested scroll, resize and modal focus passed${result.editor ? '; palette contrast and compact desktop layout passed' : ''}`)
    } finally { await browser.close() }
  }
  console.log(`Evidence: ${evidence}`)
} finally { await server.close() }
