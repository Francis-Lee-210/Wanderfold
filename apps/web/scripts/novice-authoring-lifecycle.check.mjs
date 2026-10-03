import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { finalizeResources, manageChild, runBrowserSession } from './novice-authoring-lifecycle.mjs'

async function liveChild(t, onTerm = '') {
  const child = spawn(process.execPath, ['-e', `${onTerm}; process.stdout.write('ready'); setInterval(() => {}, 1000)`], { stdio: ['ignore', 'pipe', 'ignore'] })
  const managed = manageChild(child)
  t.after(() => managed.stop({ graceMs: 30, killMs: 1000 }))
  await new Promise((resolve, reject) => {
    const onExit = (code, signal) => reject(new Error(`Fixture exited before readiness (${code ?? signal})`))
    child.once('exit', onExit)
    child.once('error', reject)
    child.stdout.once('data', () => { child.off('exit', onExit); child.off('error', reject); resolve() })
  })
  return managed
}

function assertGone(child) {
  assert.throws(() => process.kill(child.pid, 0), { code: 'ESRCH' }, 'The real child process must no longer exist')
}

test('an already SIGTERM-exited child returns without waiting for another exit', { timeout: 3000 }, async t => {
  const managed = await liveChild(t)
  const exited = once(managed.child, 'exit')
  managed.child.kill('SIGTERM'); await exited
  assert.equal(managed.child.exitCode, null)
  assert.equal(managed.child.signalCode, 'SIGTERM')
  assert.deepEqual(await managed.stop(), { stopped: true, forced: false, exitCode: null, signal: 'SIGTERM' })
  assertGone(managed.child)
})

test('normal shutdown observes the real graceful exit and also supports repeated cleanup', { timeout: 3000 }, async t => {
  const managed = await liveChild(t, "process.on('SIGTERM', () => process.exit(0))")
  const expected = { stopped: true, forced: false, exitCode: 0, signal: null }
  assert.deepEqual(await managed.stop({ graceMs: 1000, killMs: 1000 }), expected)
  assert.deepEqual(await managed.stop(), expected)
  assertGone(managed.child)
})

test('a child ignoring SIGTERM is killed after the grace interval', { timeout: 3000 }, async t => {
  const managed = await liveChild(t, "process.on('SIGTERM', () => {})")
  assert.deepEqual(await managed.stop({ graceMs: 40, killMs: 1000 }), { stopped: true, forced: true, exitCode: null, signal: 'SIGKILL' })
  assertGone(managed.child)
})

for (const beforeStop of ['immediate', 'after error']) {
  test(`spawn failure is handled ${beforeStop} without an unhandled error or cleanup hang`, { timeout: 3000 }, async () => {
    const child = spawn(join(tmpdir(), `missing-issue87-${randomUUID()}`), [], { stdio: 'ignore' })
    const managed = manageChild(child)
    const signals = [], kill = child.kill.bind(child)
    child.kill = signal => { signals.push(signal); assert.ok(child.pid, 'Only a successfully spawned owned PID may be signalled'); return kill(signal) }
    if (beforeStop === 'after error') await new Promise(resolve => child.once('close', resolve))
    const receipt = await managed.stop({ graceMs: 40, killMs: 1000 })
    assert.equal(managed.error.code, 'ENOENT')
    assert.equal(receipt.stopped, true)
    assert.equal(receipt.spawnFailed, true)
    assert.equal(child.pid, undefined)
    assert.deepEqual(signals, [])
  })
}

function fakeBrowser(calls, failureAt) {
  const action = (name, value) => async () => {
    calls.push(name)
    if (failureAt === name) throw new Error(`failed ${name}`)
    return value
  }
  const page = { observe: action('observe'), checkpoint: action('checkpoint') }
  const context = { newPage: action('newPage', page), close: action('context.close') }
  const browser = { newContext: action('newContext', context), close: action('browser.close') }
  return { launch: action('launch', browser) }
}

for (const stage of ['launch', 'newContext', 'newPage', 'observe', 'checkpoint']) {
  test(`${stage} failure closes every acquired browser resource before writing its failure`, async () => {
    const calls = [], result = { status: 'running' }
    await runBrowserSession({
      browserType: fakeBrowser(calls, stage), result,
      run: async ({ page }) => { await page.observe(); await page.checkpoint() },
      reports: { result: () => { calls.push('report'); assert.equal(result.status, 'failed') } },
    })
    assert.equal(result.error, `failed ${stage}`)
    assert.equal(calls.filter(call => call === 'context.close').length, ['newPage', 'observe', 'checkpoint'].includes(stage) ? 1 : 0)
    assert.equal(calls.filter(call => call === 'browser.close').length, stage === 'launch' ? 0 : 1)
    assert.equal(calls.at(-1), 'report')
  })
}

test('diagnostic and context-close failures still attempt browser close and all reports', async () => {
  const calls = [], result = { status: 'running' }
  await runBrowserSession({
    browserType: fakeBrowser(calls, 'context.close'), result,
    run: async () => { throw new Error('journey failed') },
    onFailure: () => { calls.push('diagnostic'); throw new Error('screenshot failed') },
    reports: { result: () => { calls.push('report') }, checkpoint: () => { calls.push('checkpoint report') } },
  })
  assert.equal(result.status, 'failed')
  assert.equal(result.error, 'journey failed')
  assert.equal(result.diagnosticError, 'screenshot failed')
  assert.equal(result.cleanup.context.status, 'failed')
  assert.equal(result.cleanup.browser.closed, true)
  assert.deepEqual(calls.slice(-5), ['diagnostic', 'context.close', 'browser.close', 'report', 'checkpoint report'])
})

test('ENOSPC and EACCES report failures occur after the actual backing process has exited', { timeout: 3000 }, async t => {
  const managed = await liveChild(t, "process.on('SIGTERM', () => process.exit(0))")
  const calls = [], result = { status: 'running' }
  const browserType = {
    launch: async () => ({
      newContext: async () => ({ newPage: async () => ({}), close: async () => { calls.push('context.close') } }),
      close: async () => { calls.push('browser.close'); await managed.stop({ graceMs: 1000, killMs: 1000 }) },
    }),
  }
  const write = code => () => { calls.push(code); assertGone(managed.child); throw Object.assign(new Error(code), { code }) }
  await runBrowserSession({ browserType, result, run: async () => { result.status = 'passed' }, reports: { result: write('ENOSPC'), checkpoint: write('EACCES') } })
  assert.deepEqual(calls, ['context.close', 'browser.close', 'ENOSPC', 'EACCES'])
  assert.equal(result.status, 'failed')
  assert.deepEqual(result.reportErrors, { result: 'ENOSPC', checkpoint: 'EACCES' })
  assert.equal(result.cleanup.browser.closed, true)
})

test('root cleanup failures do not skip later resources or the final report', async () => {
  const calls = [], result = { status: 'passed' }
  const reject = name => () => { calls.push(name); throw new Error(`${name} unavailable`) }
  await finalizeResources(result, {
    database: reject('database'), api: reject('api'), vite: reject('vite'),
    scratch: () => { calls.push('scratch'); return { removed: true } },
  }, { final: reject('report') })
  assert.deepEqual(calls, ['database', 'api', 'vite', 'scratch', 'report'])
  assert.equal(result.status, 'failed')
  for (const resource of ['database', 'api', 'vite']) assert.equal(result.cleanup[resource].status, 'failed')
  assert.equal(result.cleanup.scratch.removed, true)
  assert.equal(result.reportErrors.final, 'report unavailable')
})

test('normal browser and root cleanup preserve a pass and write complete receipts', async () => {
  const result = { status: 'running' }, calls = []
  await runBrowserSession({ browserType: fakeBrowser(calls), result,
    run: async () => { result.status = 'passed' },
    reports: { result: () => { assert.deepEqual(result.cleanup, { context: { closed: true }, browser: { closed: true } }) } },
  })
  await finalizeResources(result, { scratch: () => ({ removed: true }) }, { final: () => { calls.push('final') } })
  assert.equal(result.status, 'passed')
  assert.equal(result.cleanup.scratch.removed, true)
  assert.equal(result.error, undefined)
  assert.deepEqual(calls, ['launch', 'newContext', 'newPage', 'context.close', 'browser.close', 'final'])
})
