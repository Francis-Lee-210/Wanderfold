import { performance } from 'node:perf_hooks'

export const MEASUREMENT_VERSION = 2

/** Open the disclosure before timing; baseline and current runs time the launch itself. */
export async function preparePlayAction(page, destination = 'computer') {
  const menu = page.locator('.editor-action-play')
  if (await menu.count()) {
    const button = menu.getByRole('button', { name: destination === 'phone' ? 'On phone' : 'On this computer', exact: true })
    if (!await button.isVisible()) await menu.locator(':scope > summary').click()
    await button.waitFor({ state: 'visible' })
    return button
  }
  // The fixed performance baseline predates the shared Play menu.
  const button = page.getByRole('button', { name: destination === 'phone' ? 'Phone playtest & results' : 'Play here', exact: true })
  await button.waitFor({ state: 'visible' })
  return button
}

/** Each measurement owns its callbacks and samples; failed actions also stop it. */
export async function measure(page, action) {
  const sampler = await page.evaluateHandle(() => {
    const state = { frames: [], requestId: 0, stopped: false }
    let previous
    const sample = now => {
      if (state.stopped) return
      if (previous !== undefined) state.frames.push(now - previous)
      previous = now
      state.requestId = requestAnimationFrame(sample)
    }
    state.requestId = requestAnimationFrame(sample)
    return state
  })
  let responseMs
  let frame
  try {
    const start = performance.now()
    await action()
    responseMs = Math.round((performance.now() - start) * 10) / 10
  } finally {
    try {
      frame = await sampler.evaluate(state => {
        state.stopped = true
        cancelAnimationFrame(state.requestId)
        const sorted = state.frames.slice().sort((a, b) => a - b)
        return { count: sorted.length, p95Ms: sorted[Math.floor(sorted.length * .95)] ?? null, maxMs: sorted.at(-1) ?? null }
      })
    } finally { await sampler.dispose() }
  }
  return { responseMs, frame }
}

/** A dialog shell is not a runtime: require session UI, drawn pixels and no error. */
export async function waitForPlayableRuntime(page, { timeout = 20000 } = {}) {
  const ready = await page.waitForFunction(() => {
    const dialog = document.querySelector('dialog.desktop-playtest-dialog[open]')
    if (!dialog) return false
    const error = dialog.querySelector('[role="alert"]')
    if (error) return { error: error.textContent }
    const canvas = dialog.querySelector('canvas[aria-label^="Playable level."]')
    const status = dialog.querySelector('.desktop-playtest-runbar [role="status"]')
    if (!canvas || !status?.textContent?.includes('Attempt') || !canvas.width || !canvas.height || !canvas.getClientRects().length) return false
    const context = canvas.getContext('2d')
    if (!context) return false
    // The canvas exists before its first render; CSS backgrounds do not count.
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    for (let alpha = 3; alpha < pixels.length; alpha += 4) if (pixels[alpha] !== 0) return { ready: true }
    return false
  }, undefined, { timeout })
  const result = await ready.jsonValue()
  await ready.dispose()
  if ('error' in result) throw new Error(`Desktop playtest failed: ${result.error}`)
  // Let a caught first-frame/session failure reach React's error presentation.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const error = page.locator('dialog.desktop-playtest-dialog[open] [role="alert"]')
  if (await error.count()) throw new Error(`Desktop playtest failed: ${await error.first().textContent()}`)
}
