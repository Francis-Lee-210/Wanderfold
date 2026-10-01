import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source = readFileSync(new URL('./local-services.mjs', import.meta.url), 'utf8')

function extractFunction(name) {
  const declaration = new RegExp(`^(?:async\\s+)?function\\s+${name}\\s*\\(`, 'm')
  const match = declaration.exec(source)
  assert.ok(match, `Expected top-level function ${name} in local-services.mjs`)

  const openBrace = source.indexOf('{', match.index + match[0].length)
  assert.notEqual(openBrace, -1, `Expected function body for ${name}`)

  let depth = 0
  let state = 'code'
  let escaped = false
  for (let index = openBrace; index < source.length; index += 1) {
    const character = source[index]
    const next = source[index + 1]

    if (state === 'line-comment') {
      if (character === '\n') state = 'code'
      continue
    }
    if (state === 'block-comment') {
      if (character === '*' && next === '/') {
        state = 'code'
        index += 1
      }
      continue
    }
    if (state === 'single' || state === 'double' || state === 'template') {
      if (escaped) {
        escaped = false
      } else if (character === '\\') {
        escaped = true
      } else if (
        (state === 'single' && character === "'") ||
        (state === 'double' && character === '"') ||
        (state === 'template' && character === '`')
      ) {
        state = 'code'
      }
      continue
    }

    if (character === '/' && next === '/') {
      state = 'line-comment'
      index += 1
    } else if (character === '/' && next === '*') {
      state = 'block-comment'
      index += 1
    } else if (character === "'") {
      state = 'single'
    } else if (character === '"') {
      state = 'double'
    } else if (character === '`') {
      state = 'template'
    } else if (character === '{') {
      depth += 1
    } else if (character === '}') {
      depth -= 1
      if (depth === 0) return source.slice(match.index, index + 1)
    }
  }

  assert.fail(`Expected balanced function body for ${name}`)
}

function loadFunctions(names, dependencies = {}) {
  const declarations = names.map(extractFunction).join('\n\n')
  const exports = names.map((name) => `${name}: ${name}`).join(', ')
  const context = vm.createContext({
    ROOT: '/repo',
    UserError: class UserError extends Error {},
    ...dependencies,
  })
  vm.runInContext(`${declarations}\nglobalThis.__tested = { ${exports} }`, context)
  return context.__tested
}

function validIdentityDependencies(overrides = {}) {
  return {
    processStat: () => ({ start: 'start-1', group: 123 }),
    processCwd: async () => '/repo',
    processCommand: () => 'node /repo/scripts/local-services.mjs start',
    withinRoot: (path) => path === '/repo' || path.startsWith('/repo/'),
    ...overrides,
  }
}

test('starter lock accepts matching process identity without service environment markers', async () => {
  let markerChecks = 0
  const { startLockAlive } = loadFunctions(
    ['ownedProcess', 'startLockAlive'],
    validIdentityDependencies({
      processGroupHasRunMarker: async () => {
        markerChecks += 1
        return false
      },
    }),
  )

  const alive = await startLockAlive({
    root: '/repo',
    pid: 123,
    pgid: 123,
    startToken: 'start-1',
    runId: 'starter-nonce',
    kindMarker: 'starter',
    commandMarker: 'scripts/local-services.mjs start',
  })

  assert.equal(alive, true)
  assert.equal(markerChecks, 0, 'starter liveness must not depend on service env markers')
})

test('a second acquire rejects a live startup lock without deleting or replacing it', async () => {
  const existingLock = {
    root: '/repo',
    pid: 123,
    pgid: 123,
    startToken: 'start-1',
    runId: 'first-starter',
    commandMarker: 'scripts/local-services.mjs start',
  }
  let openCalls = 0
  let removeCalls = 0
  const { acquireStartLock } = loadFunctions(['acquireStartLock'], {
    START_LOCK: '/repo/.cache/local-services/start.lock',
    open: async () => {
      openCalls += 1
      const error = new Error('already exists')
      error.code = 'EEXIST'
      throw error
    },
    readJsonFile: async () => existingLock,
    startLockAlive: async () => true,
    rm: async () => { removeCalls += 1 },
    process: { pid: 456 },
    processStat: () => ({ start: 'second-start', group: 456 }),
  })

  await assert.rejects(acquireStartLock('second-starter'), /already starting/)
  assert.equal(openCalls, 1)
  assert.equal(removeCalls, 0)
})

test('a stale lock fails closed without unlinking or replacing the observed file', async () => {
  let openCalls = 0
  let removeCalls = 0
  const { acquireStartLock } = loadFunctions(['acquireStartLock'], {
    START_LOCK: '/repo/.cache/local-services/start.lock',
    open: async () => {
      openCalls += 1
      const error = new Error('already exists')
      error.code = 'EEXIST'
      throw error
    },
    readJsonFile: async () => ({ root: '/repo', pid: 123, commandMarker: 'old starter' }),
    startLockAlive: async () => false,
    rm: async () => { removeCalls += 1 },
    process: { pid: 456 },
    processStat: () => ({ start: 'second-start', group: 456 }),
  })

  await assert.rejects(acquireStartLock('second-starter'), /stale startup lock needs inspection/)
  assert.equal(openCalls, 1, 'the stale lock must not be overwritten through a retry')
  assert.equal(removeCalls, 0, 'a stale snapshot is never unlinked')
})

test('stale, foreign-checkout, and lookalike starter identities are rejected', async () => {
  let stat = { start: 'start-1', group: 123 }
  let cwd = '/repo'
  let command = 'node /repo/scripts/local-services.mjs start'
  const { startLockAlive } = loadFunctions(
    ['ownedProcess', 'startLockAlive'],
    validIdentityDependencies({
      processStat: () => stat,
      processCwd: async () => cwd,
      processCommand: () => command,
    }),
  )
  const lock = {
    root: '/repo',
    pid: 123,
    pgid: 123,
    startToken: 'start-1',
    commandMarker: 'scripts/local-services.mjs start',
  }

  stat = null
  assert.equal(await startLockAlive(lock), false, 'a stale PID is not an owner')

  stat = { start: 'start-1', group: 123 }
  cwd = '/another-checkout'
  assert.equal(await startLockAlive(lock), false, 'a matching PID outside this checkout is not an owner')

  cwd = '/repo'
  command = 'node /repo/scripts/local-services.mjs starter'
  assert.equal(await startLockAlive(lock), false, 'a longer lookalike command must not match the start command')
})

test('ordinary service identity still requires matching run and kind markers', async () => {
  const markers = new Map()
  const markerCalls = []
  const { ownedProcess } = loadFunctions(
    ['ownedProcess', 'processGroupHasRunMarker'],
    validIdentityDependencies({
      processCommand: () => 'npm run dev',
      processGroupMembers: () => [123],
      processHasRunMarker: (pid, runId, kind) => {
        markerCalls.push({ pid, runId, kind })
        const marker = markers.get(pid)
        return marker?.runId === runId && marker?.kind === kind
      },
    }),
  )
  const service = {
    pid: 123,
    pgid: 123,
    startToken: 'start-1',
    runId: 'run-7',
    kindMarker: 'api',
  }

  assert.equal(await ownedProcess(service, 'npm run dev'), false, 'missing env markers must fail service identity')
  markers.set(123, { runId: 'other-run', kind: 'api' })
  assert.equal(await ownedProcess(service, 'npm run dev'), false, 'a different run ID must fail service identity')
  markers.set(123, { runId: 'run-7', kind: 'web' })
  assert.equal(await ownedProcess(service, 'npm run dev'), false, 'a different service kind must fail service identity')
  markers.set(123, { runId: 'run-7', kind: 'api' })
  assert.equal(await ownedProcess(service, 'npm run dev'), true)
  assert.ok(markerCalls.some((call) => call.runId === 'run-7' && call.kind === 'api'))
})

test('stopped prior state remains recoverable under the current starter lock; running state is reusable', async () => {
  let lockReads = 0
  const { recoverableState } = loadFunctions(['recoverableState'], {
    START_LOCK: '/repo/.cache/local-services/start.lock',
    readJsonFile: async () => {
      lockReads += 1
      return { root: '/repo', pid: 123, runId: 'current-starter' }
    },
    startLockAlive: async () => true,
    groupIsAlive: async () => false,
    ownedProcess: async () => true,
  })

  assert.equal(await recoverableState({ root: '/repo', status: 'stopped', services: {} }), true)
  assert.equal(lockReads, 0, 'recovery must not mistake the current starter lock for a competing invocation')
  assert.equal(await recoverableState({
    root: '/repo',
    status: 'running',
    runId: 'existing-run',
    supervisor: { pid: 321 },
    services: {},
  }), false, 'a verified running supervisor should be reused')
})

test('start rechecks state after acquiring the lock and releases the lock on the reuse path', async () => {
  const events = []
  const runningState = {
    root: '/repo',
    status: 'running',
    runId: 'existing-run',
    supervisor: { pid: 321 },
    services: {},
  }
  const { startCommand } = loadFunctions(
    ['startCommand', 'recoverableState'],
    {
      process: { pid: 456, execPath: '/node', env: {} },
      assertSupportedPlatform: () => events.push('platform'),
      localConfiguration: () => ({ apiPort: 3001, webPort: 5173, mailPort: 8025 }),
      ensureLayout: async () => events.push('layout'),
      randomUUID: () => 'new-run',
      acquireStartLock: async () => events.push('acquire'),
      readState: async () => {
        events.push('read-state')
        assert.ok(events.includes('acquire'), 'state must be rechecked after the startup lock is acquired')
        return runningState
      },
      ownedProcess: async () => true,
      releaseStartLock: async () => events.push('release'),
      printServices: async () => events.push('print'),
      assertPortsAvailable: async () => assert.fail('reuse must not probe or claim ports'),
      writeInitialState: async () => assert.fail('reuse must not replace existing state'),
      spawn: () => assert.fail('reuse must not start another supervisor'),
      console: { log: () => events.push('already-running') },
    },
  )

  await startCommand()

  assert.ok(events.indexOf('acquire') < events.indexOf('read-state'))
  assert.ok(events.indexOf('read-state') < events.indexOf('print'))
  assert.ok(events.indexOf('print') < events.indexOf('release'))
  assert.ok(events.includes('already-running'))
  assert.ok(events.includes('release'), 'the lock must be released when reusing running services')
})
