import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { measure, preparePlayAction, waitForPlayableRuntime } from './issue50-browser-utils.mjs'

let browser
before(async () => {
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}) })
})
after(async () => { await browser?.close() })

async function usingPage(action) {
  const page = await browser.newPage()
  try { await action(page) } finally { await page.close() }
}

test('preparing either Play destination opens the menu without launching or closing an open menu', async () => {
  await usingPage(async page => {
    await page.setContent('<details class="editor-action-play"><summary>Play</summary><button>On this computer</button><button>On phone</button></details>')
    await page.evaluate(() => {
      window.launches = []
      document.querySelectorAll('button').forEach(button => button.addEventListener('click', () => window.launches.push(button.textContent)))
    })
    const computer = await preparePlayAction(page)
    const phone = await preparePlayAction(page, 'phone')
    assert.deepEqual(await page.evaluate(() => window.launches), [])
    assert.equal(await computer.isVisible(), true)
    assert.equal(await phone.isVisible(), true)
    await computer.click(); await phone.click()
    assert.deepEqual(await page.evaluate(() => window.launches), ['On this computer', 'On phone'])
  })
})

test('the historical baseline still launches through its direct play controls', async () => {
  await usingPage(async page => {
    await page.setContent('<button>Play here</button><button>Phone playtest &amp; results</button>')
    assert.equal(await (await preparePlayAction(page)).innerText(), 'Play here')
    assert.equal(await (await preparePlayAction(page, 'phone')).innerText(), 'Phone playtest & results')
  })
})

async function installFrameClock(page) {
  await page.evaluate(() => {
    const pending = new Map()
    const cancelled = []
    let id = 0
    window.requestAnimationFrame = callback => { pending.set(++id, callback); return id }
    window.cancelAnimationFrame = requestId => {
      const callback = pending.get(requestId)
      if (callback) cancelled.push(callback)
      pending.delete(requestId)
    }
    window.testFrameClock = {
      count: () => pending.size,
      late: () => { for (const callback of cancelled) callback(9999) },
      step: now => { const callbacks = [...pending.values()]; pending.clear(); for (const callback of callbacks) callback(now) },
    }
  })
}

const sixFrames = page => page.evaluate(() => {
  window.testFrameClock.late()
  for (let frame = 0; frame < 6; frame++) window.testFrameClock.step(frame * 16)
})

test('consecutive measurements record only their own five intervals, even with late callbacks', async () => {
  await usingPage(async page => {
    await installFrameClock(page)
    for (let run = 0; run < 8; run++) {
      const result = await measure(page, () => sixFrames(page))
      assert.deepEqual(result.frame, { count: 5, p95Ms: 16, maxMs: 16 })
      assert.equal(await page.evaluate(() => window.testFrameClock.count()), 0)
    }
  })
})

test('a failing action cancels its sampler without contaminating the next measurement', async () => {
  await usingPage(async page => {
    await installFrameClock(page)
    await assert.rejects(measure(page, async () => { await sixFrames(page); throw new Error('deliberate action failure') }), /deliberate action failure/)
    assert.equal(await page.evaluate(() => window.testFrameClock.count()), 0)
    assert.equal((await measure(page, () => sixFrames(page))).frame.count, 5)
  })
})

test('an action with no animation interval returns null frame statistics and cancels the callback', async () => {
  await usingPage(async page => {
    await installFrameClock(page)
    assert.deepEqual((await measure(page, async () => {})).frame, { count: 0, p95Ms: null, maxMs: null })
    assert.equal(await page.evaluate(() => window.testFrameClock.count()), 0)
  })
})

const shell = '<dialog open class="desktop-playtest-dialog"><button>Return to editor ↗</button>'
const session = '<div class="desktop-playtest-runbar"><span role="status">Playing · Attempt 1</span></div><canvas aria-label="Playable level. A or D to move, Space to jump." width="32" height="32"></canvas>'

test('the unconditional dialog shell is not a playable runtime', async () => {
  await usingPage(async page => {
    await page.setContent(`${shell}<p role="status">Preparing your stage…</p></dialog>`)
    await assert.rejects(waitForPlayableRuntime(page, { timeout: 250 }), /Timeout/)
  })
})

test('session markup and a CSS background do not substitute for a rendered frame', async () => {
  await usingPage(async page => {
    await page.setContent(`${shell}${session}<style>canvas { background: red }</style></dialog>`)
    await assert.rejects(waitForPlayableRuntime(page, { timeout: 250 }), /Timeout/)
  })
})

test('a rendered session frame satisfies readiness', async () => {
  await usingPage(async page => {
    await page.setContent(`${shell}${session}</dialog>`)
    await page.evaluate(() => requestAnimationFrame(() => document.querySelector('canvas').getContext('2d').fillRect(0, 0, 32, 32)))
    await waitForPlayableRuntime(page, { timeout: 3000 })
  })
})

test('a caught runtime-loading error fails readiness without a pageerror event', async () => {
  await usingPage(async page => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setContent(`${shell}<p role="alert">The desktop player could not load.</p></dialog>`)
    await assert.rejects(waitForPlayableRuntime(page), /Desktop playtest failed: The desktop player could not load/)
    assert.deepEqual(errors, [])
  })
})

test('an error alongside a painted canvas still fails readiness', async () => {
  await usingPage(async page => {
    await page.setContent(`${shell}${session}<p role="alert">The player stopped unexpectedly.</p></dialog>`)
    await page.evaluate(() => document.querySelector('canvas').getContext('2d').fillRect(0, 0, 32, 32))
    await assert.rejects(waitForPlayableRuntime(page), /Desktop playtest failed: The player stopped unexpectedly/)
  })
})
