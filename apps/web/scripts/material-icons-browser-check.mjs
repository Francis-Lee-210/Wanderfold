import { selectPaperOption } from './paper-select-helper.mjs'
import assert from 'node:assert/strict'
import { blankMap, component } from './map-browser-fixtures.mjs'
import { canvas, clickCell, exportMap, importMap, inspector, isMain, runSuite, twoFrames, undo, viewState, writeJson } from './map-browser-utils.mjs'

const categories = [['journey', 'Journey'], ['hazard', 'Hazards'], ['mechanism', 'Moving mechanisms'], ['station', 'Sensor stations'], ['laboratory', 'Device experiments']]
const terrain = [['solid', 'Earth'], ['oneWay', 'Ledge'], ['empty', 'Empty']]
const decorations = [['none', 'None'], ['grass', 'Grass'], ['fan', 'Fan'], ['cloud', 'Cloud'], ['gear', 'Gear'], ['star', 'Star']]
const themeScenes = [
  ['glowworm-gouache-v1', ['glowworm-outdoor', 'glowworm-cave']],
  ['alpine-gouache-v1', ['alpine-rain', 'alpine-snow', 'alpine-storm', 'alpine-cliff']],
  ['round-door-gouache-v1', ['round-door-pastoral', 'round-door-volcanic']],
]

function legacyPixelMap(contracts) {
  const level = blankMap(contracts, 32, 18, 'Imported Pixel Ruins compatibility fixture')
  level.assetPackId = 'pixel-ruins-v1'
  level.channels = [{ id: 'legacy-heading', source: 'heading', fallback: contracts.CHANNELS.heading.fallback }]
  level.entities = [
    component(contracts, 'playerSpawn', 'legacy-start', 2, 15),
    component(contracts, 'goal', 'legacy-goal', 28, 15),
    component(contracts, 'compassBeacon', 'legacy-compass', 12, 8, { binding: 'legacy-heading', activation: { x: 8, y: 11, width: 8, height: 2 } }),
  ]
  return contracts.parseLevelV2(level)
}

function iconRoom(contracts) {
  const level = blankMap(contracts, 32, 18, 'Material icon browser fixture')
  level.terrain.fill('solid', 16 * 32)
  level.entities = [component(contracts, 'playerSpawn', 'icon-start', 2, 15), component(contracts, 'goal', 'icon-goal', 28, 15)]
  return contracts.parseLevelV2(level, 'playable')
}

const icon = (palette, id) => palette.locator(`svg[data-material-icon="${id}"]`)
const materialButton = (palette, id) => palette.locator(`button:has(svg[data-material-icon="${id}"])`)

async function clickIcon(palette, page, id) {
  const element = icon(palette, id)
  await element.scrollIntoViewIfNeeded()
  const box = await element.boundingBox()
  assert.ok(box && box.width === 32 && box.height === 32, `${id}: real 32px control`)
  // Actual pointer input at the SVG centre verifies parent button hit-testing.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await twoFrames(page)
}

async function inspectIcons(palette, ids, seen) {
  for (const id of ids) {
    const graphic = icon(palette, id)
    assert.equal(await graphic.count(), 1, `${id}: unique control graphic`)
    assert.equal(await graphic.getAttribute('aria-hidden'), 'true', `${id}: decorative graphic`)
    assert.equal(await graphic.getAttribute('focusable'), 'false', `${id}: no extra focus stop`)
    const geometry = await graphic.evaluate(svg => {
      const box = svg.getBBox(), style = getComputedStyle(svg)
      return { html: svg.outerHTML, viewBox: svg.getAttribute('viewBox'), width: style.width, height: style.height, bounds: [box.x, box.y, box.x + box.width, box.y + box.height], text: svg.textContent }
    })
    assert.equal(geometry.viewBox, '0 0 40 40')
    assert.equal(geometry.width, '32px'); assert.equal(geometry.height, '32px')
    assert.equal(geometry.text, '', `${id}: no font glyph dependency`)
    assert.ok(geometry.bounds[0] >= 0 && geometry.bounds[1] >= 0 && geometry.bounds[2] <= 40 && geometry.bounds[3] <= 40, `${id}: drawing fits SVG viewBox`)
    if (seen.has(id)) assert.equal(geometry.html, seen.get(id), `${id}: stable across theme views`)
    else seen.set(id, geometry.html)
  }
}

async function inspectorIconEntrances(page, expectedEntries = 2) {
  const details = inspector(page)
  const scene = details.locator('details.entity-list')
  if (!await scene.evaluate(element => element.open)) await scene.locator('summary').click()
  const entries = scene.locator('button')
  assert.equal(await entries.count(), expectedEntries, 'Scene contents retains every imported fixture material')
  const observed = []
  for (const entry of await entries.all()) {
    const sceneIcon = entry.locator('.scene-material > svg[data-material-icon]')
    const id = await sceneIcon.getAttribute('data-material-icon')
    const label = (await entry.locator('.scene-material > span').innerText()).trim()
    const location = (await entry.locator('small').innerText()).trim()
    const smallIcon = await sceneIcon.evaluate(svg => ({ width: getComputedStyle(svg).width, height: getComputedStyle(svg).height, hidden: svg.getAttribute('aria-hidden') }))
    assert.equal(smallIcon.width, '24px', `${label}: Scene contents icon width`)
    assert.equal(smallIcon.height, '24px', `${label}: Scene contents icon height`)
    assert.equal(smallIcon.hidden, 'true', `${label}: decorative icon remains hidden from assistive technology`)
    assert.ok(id?.startsWith('component:'), `${label}: canonical component icon`)

    await entry.click(); await twoFrames(page)
    const heading = details.locator('.selected-properties .large-symbol > svg[data-material-icon]')
    assert.equal(await heading.getAttribute('data-material-icon'), id, `${label}: selected heading uses the same icon`)
    const largeIcon = await heading.evaluate(svg => ({ width: getComputedStyle(svg).width, height: getComputedStyle(svg).height }))
    assert.equal(largeIcon.width, '32px', `${label}: selected heading icon width`)
    assert.equal(largeIcon.height, '32px', `${label}: selected heading icon height`)
    assert.equal(await details.locator('.selected-properties h2').innerText(), label, `${label}: heading text is retained`)
    assert.equal(await entry.locator('small').innerText(), location, `${label}: Scene contents coordinates are retained`)
    observed.push({ id, label, location })
  }
  return { materials: observed, assertions: 1 + observed.length * 9 }
}

async function toolKeyboardChecks(ctx, palette) {
  const { page, source, result } = ctx
  const tools = [['v', 'Select'], ['b', 'Brush'], ['l', 'Line'], ['r', 'Rectangle'], ['f', 'Fill'], ['e', 'Erase'], ['h', 'Pan']]
  assert.equal(await page.getByRole('toolbar', { name: 'Editing tools' }).locator('kbd').count(), 0, 'Tool buttons do not advertise removed letter shortcuts')
  for (const [key, label] of tools) {
    const target = page.getByRole('button', { name: `${label} tool`, exact: true })
    assert.equal(await target.getAttribute('title'), label)
    const previous = page.getByRole('button', { name: label === 'Brush' ? 'Select tool' : 'Brush tool', exact: true })
    await previous.click()
    await canvas(page).focus()
    for (const letter of [key, key.toUpperCase()]) {
      await page.keyboard.press(letter)
      assert.equal(await previous.getAttribute('aria-pressed'), 'true', `${letter}: typing a tool letter leaves the active tool unchanged`)
    }
    await target.click()
    assert.equal(await target.getAttribute('aria-pressed'), 'true', `${label}: the toolbar button still chooses its tool`)
  }
  assert.deepEqual(await exportMap(page), source, 'Tool letters and toolbar choices do not edit the authored map')

  await palette.getByRole('searchbox', { name: 'Search palette', exact: true }).fill('Rest lantern')
  await clickIcon(palette, page, 'component:checkpoint'); await clickCell(page, 8, 15)
  const original = await exportMap(page)
  const commands = []
  for (const modifier of ['Control', 'Meta']) {
    await page.getByRole('button', { name: 'Select tool', exact: true }).click()
    await clickCell(page, 8, 15)
    await canvas(page).focus(); await page.keyboard.press(`${modifier}+c`)
    await page.keyboard.press(`${modifier}+v`)
    assert.equal(await page.getByRole('button', { name: 'Paste', exact: true }).getAttribute('aria-pressed'), 'true', `${modifier}: editor clipboard paste remains available`)
    await clickCell(page, 12, 15)
    const pasted = await exportMap(page)
    assert.deepEqual(pasted.entities.filter(entity => entity.kind === 'checkpoint').map(entity => [entity.x, entity.y]).sort((a, b) => a[0] - b[0]), [[8, 15], [12, 15]])
    for (const [key, expected] of [['z', original], ['Shift+z', pasted], ['z', original], ['y', pasted], ['z', original]]) {
      await canvas(page).focus(); await page.keyboard.press(`${modifier}+${key}`)
      assert.deepEqual(await exportMap(page), expected, `${modifier}+${key}: authored clipboard/history result`)
    }
    commands.push({ modifier, copyPaste: 'passed', undo: 'passed', shiftRedo: 'passed', yRedo: 'passed' })
  }
  await canvas(page).focus(); await page.keyboard.press('Control+z')
  assert.deepEqual(await exportMap(page), source, 'Clipboard/history checks restore the exact fixture map')
  result.toolKeyboardShortcuts = { disabledLetters: tools.map(([key]) => key.toUpperCase()), toolbarButtons: 'passed', commands, exactMapRestored: true }
}

async function paletteChecks(ctx) {
  const { page, contracts, source, result } = ctx
  const palette = page.getByRole('complementary', { name: 'Tile palette', exact: true })
  const search = palette.getByRole('searchbox', { name: 'Search palette', exact: true })
  const seen = new Map()
  const authoringPolicy = await page.evaluate(async () => {
    const { authoringComponents } = await import('/src/editor/authoring-policy.ts')
    return {
      paper: [...authoringComponents('paper-theatre-v1')],
      themes: Object.fromEntries(['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'].map(pack => [pack, [...authoringComponents(pack)]])),
    }
  })
  const paperComponents = authoringPolicy.paper
  const desktopInspectorIcons = await inspectorIconEntrances(page)
  await page.screenshot({ path: ctx.path('editor-inspector-icons.png'), fullPage: true })
  const allComponentIds = paperComponents.map(kind => `component:${kind}`)
  for (const [kind, label] of terrain) {
    assert.equal(await palette.getByRole('button', { name: label, exact: true }).count(), 1)
    await inspectIcons(palette, [`terrain:${kind}`], seen)
  }
  await page.screenshot({ path: ctx.path('editor-terrain-icons.png'), fullPage: true })
  await palette.getByRole('button', { name: 'Behind', exact: true }).click()
  await inspectIcons(palette, decorations.map(([kind]) => `decoration:${kind}`), seen)
  for (const [, label] of decorations) assert.equal(await palette.getByRole('button', { name: label, exact: true }).count(), 1)
  await page.screenshot({ path: ctx.path('editor-decoration-icons.png'), fullPage: true })
  for (const [, category] of categories) {
    await palette.getByRole('tab', { name: category, exact: true }).click()
    const current = await palette.locator('svg[data-material-icon]').evaluateAll(nodes => nodes.map(node => node.dataset.materialIcon))
    assert.ok(current.length, `${category}: available material controls`)
    await inspectIcons(palette, current, seen)
    await page.screenshot({ path: ctx.path(`editor-${category.toLowerCase().replaceAll(' ', '-')}-icons.png`), fullPage: true })
  }
  assert.equal(seen.size, paperComponents.length + terrain.length + decorations.length, 'Every currently placeable Paper palette choice has a real vector icon')
  assert.deepEqual([...seen.keys()].sort(), [...allComponentIds, ...terrain.map(([kind]) => `terrain:${kind}`), ...decorations.map(([kind]) => `decoration:${kind}`)].sort())
  assert.deepEqual(await exportMap(page), source, 'Looking at every palette category does not edit the map')
  await toolKeyboardChecks(ctx, palette)

  await search.fill('Rest lantern')
  await inspectIcons(palette, ['component:checkpoint'], seen)
  const checkpoint = materialButton(palette, 'component:checkpoint')
  await clickIcon(palette, page, 'component:checkpoint')
  assert.equal(await checkpoint.getAttribute('aria-pressed'), 'true')
  await clickCell(page, 8, 15)
  let placed = await exportMap(page)
  assert.deepEqual(placed.entities.filter(entity => entity.kind === 'checkpoint').map(entity => [entity.x, entity.y]), [[8, 15]], 'Clicking the vector selects the correct material for placement')
  await undo(page).click(); assert.deepEqual(await exportMap(page), source)

  await icon(palette, 'component:checkpoint').scrollIntoViewIfNeeded()
  const start = await icon(palette, 'component:checkpoint').boundingBox(), map = await canvas(page).boundingBox(), view = await viewState(page)
  const destination = { x: map.x + view.x + 10.5 * 32 * view.scale, y: map.y + view.y + 15.5 * 32 * view.scale }
  await page.mouse.move(start.x + 16, start.y + 16); await page.mouse.down()
  try { await page.mouse.move(destination.x, destination.y, { steps: 12 }) } finally { await page.mouse.up() }
  await twoFrames(page)
  placed = await exportMap(page)
  assert.deepEqual(placed.entities.filter(entity => entity.kind === 'checkpoint').map(entity => [entity.x, entity.y]), [[10, 15]], 'Dragging from the vector places exactly one component')
  await undo(page).click(); assert.deepEqual(await exportMap(page), source)
  await checkpoint.focus(); await page.keyboard.press('Enter')
  assert.equal(await checkpoint.getAttribute('aria-pressed'), 'true', 'Existing named button remains keyboard actionable')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BUTTON', 'SVG creates no extra focus stop')

  await search.fill('Earth')
  await inspectIcons(palette, ['terrain:solid'], seen)
  await clickIcon(palette, page, 'terrain:solid'); await clickCell(page, 6, 12)
  assert.equal((await exportMap(page)).terrain[12 * 32 + 6], 'solid')
  await undo(page).click(); assert.deepEqual(await exportMap(page), source)
  await search.fill('Cloud')
  await inspectIcons(palette, ['decoration:cloud'], seen)
  await clickIcon(palette, page, 'decoration:cloud'); await clickCell(page, 6, 10)
  assert.equal((await exportMap(page)).decorations.back[10 * 32 + 6], 'cloud', 'Searched decoration retains the selected back layer')
  await undo(page).click(); assert.deepEqual(await exportMap(page), source)
  await search.fill('Compass windmill')
  assert.equal(await palette.locator('svg[data-material-icon]').count(), 0, 'New icon does not make the legacy beacon placeable')

  await search.fill('')
  const legacyPixel = legacyPixelMap(contracts)
  await importMap(page, legacyPixel, 'pixel-ruins-legacy.v2.json')
  assert.deepEqual(await exportMap(page), legacyPixel, 'Importing an old Pixel Ruins file preserves its exact document')
  assert.equal(await palette.getByLabel('Theme', { exact: true }).getAttribute('value'), 'pixel-ruins-v1', 'Imported retired maps keep their original theme identity')
  assert.match(await palette.locator('.palette-compatibility').innerText(), /1 existing components are outside this palette/)
  const legacyInspectorIcons = await inspectorIconEntrances(page, 3)
  assert.ok(legacyInspectorIcons.materials.some(item => item.id === 'component:compassBeacon'), 'Imported Pixel component stays selectable and inspectable')
  await search.fill('Compass windmill')
  assert.equal(await palette.locator('svg[data-material-icon]').count(), 0, 'A retained Pixel component does not become a new placement choice')
  assert.match(await palette.locator('.palette-empty').innerText(), /No palette items match/)
  await search.fill('')
  await page.screenshot({ path: ctx.path('editor-pixel-import-compatibility.png'), fullPage: true })

  const themeRestrictions = {}
  async function observeThemePalette(pack, kinds, scene) {
    const theme = palette.getByLabel('Theme', { exact: true })
    await selectPaperOption(theme, pack)
    const apply = page.getByRole('button', { name: 'Apply theme change', exact: true })
    if (await apply.count()) await apply.click()
    await selectPaperOption(palette.getByLabel('Scene', { exact: true }), scene)
    await twoFrames(page)
    const actual = []
    for (const [categoryId, label] of categories) {
      const tab = palette.getByRole('tab', { name: label, exact: true })
      const expected = kinds.filter(kind => contracts.COMPONENTS[kind].category === categoryId).map(kind => `component:${kind}`)
      if (!expected.length) {
        assert.equal(await tab.count(), 0, `${pack}/${scene}: unused ${label} category is hidden`)
        continue
      }
      assert.equal(await tab.count(), 1, `${pack}/${scene}: ${label} category is available`)
      await tab.click()
      const ids = await palette.locator('svg[data-material-icon]').evaluateAll(nodes => nodes.map(node => node.dataset.materialIcon))
      assert.deepEqual(ids.sort(), expected.sort(), `${pack}/${scene}: ${label} shows the exact shared authoring whitelist`)
      await inspectIcons(palette, ids, seen)
      actual.push(...ids)
    }
    assert.deepEqual(actual.sort(), kinds.map(kind => `component:${kind}`).sort(), `${pack}/${scene}: exact component whitelist`)
    await page.screenshot({ path: ctx.path(`editor-${scene}-icons.png`), fullPage: true })
    if (!themeRestrictions[pack]) themeRestrictions[pack] = {}
    themeRestrictions[pack][scene] = actual.length
  }

  for (const [pack, scenes] of themeScenes) {
    const kinds = contracts.THEME_AUTHORING_COMPONENTS[pack]
    assert.deepEqual(authoringPolicy.themes[pack], kinds, `${pack}: editor policy matches the shared contract whitelist`)
    for (const scene of scenes) {
      await observeThemePalette(pack, kinds, scene)
    }
  }
  assert.deepEqual(
    [...seen.keys()].sort(),
    [...new Set([...paperComponents, ...Object.values(contracts.THEME_AUTHORING_COMPONENTS).flat()])].map(kind => `component:${kind}`).concat(terrain.map(([kind]) => `terrain:${kind}`), decorations.map(([kind]) => `decoration:${kind}`)).sort(),
    'Every unique allowed Paper and theme material has a vector icon; excluded legacy devices do not'
  )
  await selectPaperOption(palette.getByLabel('Theme', { exact: true }), 'paper-theatre-v1')
  await page.getByRole('button', { name: 'Apply theme change', exact: true }).click()
  await importMap(page, source, 'paper-icon-source-restore.v2.json')
  assert.deepEqual(await exportMap(page), source, 'Reimport restores the exact original Paper icon fixture')
  const building = palette.getByRole('tab', { name: 'Building blocks / decor', exact: true })
  await building.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter')
  assert.equal(await palette.getByRole('tab', { name: 'Journey', exact: true }).getAttribute('aria-selected'), 'true')
  await page.setViewportSize({ width: 1024, height: 900 }); await twoFrames(page)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Palette fits the minimum desktop layout')
  const sidePanels = page.getByRole('tablist', { name: 'Editor side panel', exact: true })
  const paletteTab = sidePanels.getByRole('tab', { name: 'Palette', exact: true })
  const detailsTab = sidePanels.getByRole('tab', { name: 'Details', exact: true })
  await paletteTab.click(); await twoFrames(page)
  assert.equal(await paletteTab.getAttribute('aria-selected'), 'true')
  assert.equal(await palette.isVisible(), true, 'Palette remains accessible in the combined desktop sidebar')
  assert.equal(await inspector(page).isVisible(), false, 'Combined sidebar presents one active panel')
  await inspectIcons(palette, await palette.locator('svg[data-material-icon]').evaluateAll(nodes => nodes.map(node => node.dataset.materialIcon)), seen)
  await detailsTab.click(); await twoFrames(page)
  assert.equal(await detailsTab.getAttribute('aria-selected'), 'true')
  assert.equal(await inspector(page).isVisible(), true, 'Details opens through the real sidebar tab')
  assert.equal(await palette.isVisible(), false)
  const combinedSidebarInspectorIcons = await inspectorIconEntrances(page)
  await page.screenshot({ path: ctx.path('editor-1024-details.png'), fullPage: true })
  await detailsTab.focus(); await page.keyboard.press('ArrowLeft'); await twoFrames(page)
  assert.equal(await paletteTab.getAttribute('aria-selected'), 'true', 'Keyboard switches the combined sidebar back to Palette')
  assert.equal(await paletteTab.evaluate(element => document.activeElement === element), true, 'Sidebar switching restores focus to the active tab')
  assert.equal(await palette.isVisible(), true)
  assert.deepEqual(await exportMap(page), source, 'Sidebar navigation preserves the exact authored document')
  await page.screenshot({ path: ctx.path('editor-1024-icons.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 }); await twoFrames(page)
  assert.equal(await page.getByRole('heading', { name: 'Continue editing on a wider screen.', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: /^Export JSON/ }).isVisible(), true, 'Existing narrow-screen export remains available')
  assert.equal(await canvas(page).isVisible(), false, 'Narrow-screen fallback hides editing controls')
  assert.deepEqual(await exportMap(page), source, 'Narrow-screen export downloads the exact retained draft')
  await page.screenshot({ path: ctx.path('editor-390-fallback.png'), fullPage: true })
  await page.setViewportSize({ width: 1600, height: 1100 }); await twoFrames(page)
  assert.deepEqual(await exportMap(page), source, 'Undo and restored theme retain the original document')
  result.paletteChoices = paperComponents.length + terrain.length + decorations.length
  result.clickAndDrag = true; result.keyboardAndSearch = true; result.paintLayers = true
  result.themeInvariant = true; result.themeRestrictions = themeRestrictions; result.legacyPixelImport = legacyInspectorIcons; result.responsiveFallback = true
  result.combinedSidebar = true; result.narrowExport = true
  result.inspectorIcons = {
    desktop: desktopInspectorIcons,
    combinedSidebar: combinedSidebarInspectorIcons,
    totalAssertions: desktopInspectorIcons.assertions + combinedSidebarInspectorIcons.assertions,
  }
  await writeJson(ctx.path('icons-observed.json'), Object.fromEntries(seen))
}

if (isMain(import.meta.url)) {
  const report = await runSuite('material-icons', [{ name: 'all-palette-materials', fixture: iconRoom, run: paletteChecks }], ['apps/web/src/editor/Workshop.tsx', 'apps/web/src/editor/authoring-policy.ts', 'apps/web/src/editor/view/material-icons.tsx', 'apps/web/src/editor/editor-layout.css', 'apps/web/src/index.css', 'apps/web/src/App.css', 'packages/contracts/src/catalogue.ts', 'packages/contracts/src/themes.ts', 'apps/web/scripts/map-browser-utils.mjs', 'apps/web/scripts/material-icons-browser-check.mjs'])
  if (report.status !== 'passed') process.exitCode = 1
}
