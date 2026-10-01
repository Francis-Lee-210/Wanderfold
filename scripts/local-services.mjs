#!/usr/bin/env node

import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  chmod,
  lstat,
  mkdir,
  open,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { closeSync, openSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const ROOT = await realpath(fileURLToPath(new URL('../', import.meta.url)))
const SCRIPT = await realpath(fileURLToPath(import.meta.url))
const CACHE_ROOT = join(ROOT, '.cache')
const STATE_DIR = join(CACHE_ROOT, 'local-services')
const LOG_DIR = join(STATE_DIR, 'logs')
const STATE_FILE = join(STATE_DIR, 'state.json')
const START_LOCK = join(STATE_DIR, 'start.lock')
const MAIL_PORT = 8025
const STARTUP_TIMEOUT_MS = 180_000
const STOP_TIMEOUT_MS = 20_000

class UserError extends Error {}

function assertSupportedPlatform() {
  if (process.platform !== 'darwin' && process.platform !== 'linux') {
    throw new UserError('Local services are supported on macOS and Linux.')
  }
  if (runCommand('lsof', ['-v']) === null) {
    throw new UserError('Local service ownership checks require lsof. Install it before starting services.')
  }
}

function parsePort(value, label) {
  const port = Number(value)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new UserError(`Invalid ${label} in local configuration.`)
  }
  return port
}

function parseLoopbackOrigin(value, label) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new UserError(`Invalid ${label} in local configuration.`)
  }
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.origin !== value) {
    throw new UserError(`${label} must be an HTTP origin on 127.0.0.1.`)
  }
  return { origin: url.origin, port: parsePort(url.port, label) }
}

function localConfiguration() {
  const envFile = join(ROOT, '.env.local')
  try {
    process.loadEnvFile(envFile)
  } catch {
    throw new UserError('The private root .env.local configuration is missing or unreadable.')
  }

  if (process.env.HOST && process.env.HOST !== '127.0.0.1') {
    throw new UserError('HOST in local configuration must be 127.0.0.1.')
  }
  const apiPort = parsePort(process.env.PORT ?? '3000', 'PORT')
  const apiOrigin = `http://127.0.0.1:${apiPort}`
  if (process.env.BETTER_AUTH_URL && process.env.BETTER_AUTH_URL !== apiOrigin) {
    throw new UserError('BETTER_AUTH_URL must match the configured API port.')
  }

  const databaseUrl = process.env.DATABASE_URL
  let database
  try {
    database = new URL(databaseUrl)
  } catch {
    throw new UserError('DATABASE_URL must point to the prepared local database.')
  }
  if (!['postgresql:', 'postgres:'].includes(database.protocol) || database.hostname !== '127.0.0.1') {
    throw new UserError('DATABASE_URL must point to the prepared local database.')
  }

  const authSecret = process.env.BETTER_AUTH_SECRET
  const pinSecret = process.env.PLAYTEST_PIN_HMAC_SECRET
  if (!authSecret || authSecret.length < 32 || !pinSecret || Buffer.byteLength(pinSecret) < 43 || pinSecret === authSecret) {
    throw new UserError('The private local authentication settings are incomplete.')
  }

  const web = parseLoopbackOrigin(process.env.WEB_ORIGIN ?? 'http://127.0.0.1:5173', 'WEB_ORIGIN')
  const viteApiOrigin = process.env.VITE_API_ORIGIN ?? apiOrigin
  const api = parseLoopbackOrigin(viteApiOrigin, 'VITE_API_ORIGIN')
  if (api.origin !== apiOrigin) {
    throw new UserError('VITE_API_ORIGIN must match the configured API port.')
  }
  if (new Set([apiPort, web.port, MAIL_PORT]).size !== 3) {
    throw new UserError('API, Web and Local Inbox must use different ports.')
  }

  return {
    apiPort,
    apiOrigin,
    webPort: web.port,
    webOrigin: web.origin,
    mailPort: MAIL_PORT,
  }
}

async function ensureDirectory(path, { protect = true } = {}) {
  try {
    const info = await lstat(path)
    if (info.isSymbolicLink() || !info.isDirectory()) {
      throw new UserError('A local-services state path is not a regular directory.')
    }
  } catch (error) {
    if (error instanceof UserError) throw error
    if (error.code !== 'ENOENT') throw new UserError('Unable to inspect local-services state paths.')
    try {
      await mkdir(path, { mode: protect ? 0o700 : 0o755 })
    } catch (mkdirError) {
      if (mkdirError.code !== 'EEXIST') throw new UserError('Unable to create local-services state paths.')
      return ensureDirectory(path, { protect })
    }
  }
  if (protect) await chmod(path, 0o700)
}

async function ensureLayout() {
  await ensureDirectory(CACHE_ROOT, { protect: false })
  await ensureDirectory(STATE_DIR)
  await ensureDirectory(LOG_DIR)
}

async function checkPrivateFile(path, { allowMissing = false } = {}) {
  let info
  try {
    info = await lstat(path)
  } catch (error) {
    if (allowMissing && error.code === 'ENOENT') return null
    throw new UserError('Unable to inspect local-services state.')
  }
  if (info.isSymbolicLink() || !info.isFile()) throw new UserError('Local-services state must be a regular file.')
  if (typeof process.getuid === 'function' && info.uid !== process.getuid()) {
    throw new UserError('Local-services state belongs to another user.')
  }
  if ((info.mode & 0o077) !== 0) throw new UserError('Local-services state permissions are not private.')
  return info
}

async function readJsonFile(path, { allowMissing = false } = {}) {
  const info = await checkPrivateFile(path, { allowMissing })
  if (!info) return null
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    throw new UserError('Local-services state is unreadable; no process was changed.')
  }
}

async function writePrivateJson(path, data) {
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
    await chmod(temporary, 0o600)
    await rename(temporary, path)
  } catch {
    await rm(temporary, { force: true }).catch(() => {})
    throw new UserError('Unable to update protected local-services state.')
  }
}

async function readState() {
  for (const path of [CACHE_ROOT, STATE_DIR]) {
    try {
      const info = await lstat(path)
      if (info.isSymbolicLink() || !info.isDirectory()) throw new UserError('Local-services state paths are not regular directories.')
      if (path === STATE_DIR && typeof process.getuid === 'function' && info.uid !== process.getuid()) {
        throw new UserError('Local-services state belongs to another user.')
      }
      if (path === STATE_DIR && (info.mode & 0o077) !== 0) throw new UserError('Local-services state permissions are not private.')
    } catch (error) {
      if (error instanceof UserError) throw error
      if (error.code === 'ENOENT') return null
      throw new UserError('Unable to inspect local-services state paths.')
    }
  }
  const state = await readJsonFile(STATE_FILE, { allowMissing: true })
  if (!state) return null
  if (state.root !== ROOT || typeof state.runId !== 'string' || !state.runId) {
    throw new UserError('Saved local-services state belongs to another checkout; no process was changed.')
  }
  return state
}

function processStat(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null
  if (process.platform === 'linux') {
    try {
      const text = readFileSync(`/proc/${pid}/stat`, 'utf8')
      const end = text.lastIndexOf(')')
      if (end < 0) return null
      const fields = text.slice(end + 2).trim().split(/\s+/)
      return { parent: Number(fields[1]), group: Number(fields[2]), start: fields[19] }
    } catch {
      return null
    }
  }
  const start = runCommand('ps', ['-p', String(pid), '-o', 'lstart='])
  const groupText = runCommand('ps', ['-p', String(pid), '-o', 'pgid='])
  const parentText = runCommand('ps', ['-p', String(pid), '-o', 'ppid='])
  if (!start || !groupText || !parentText) return null
  return { parent: Number(parentText.trim()), group: Number(groupText.trim()), start: start.trim() }
}

function runCommand(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  return result.status === 0 ? result.stdout : null
}

function processCommand(pid) {
  return runCommand('ps', ['-p', String(pid), '-o', 'command='])?.trim() ?? null
}

function processHasRunMarker(pid, runId, kind) {
  if (!runId) return false
  const markers = [
    `SWAYBOUND_LOCAL_SERVICES_RUN_ID=${runId}`,
    ...(kind ? [`SWAYBOUND_LOCAL_SERVICES_KIND=${kind}`] : []),
  ]
  if (process.platform === 'linux') {
    try {
      const environment = readFileSync(`/proc/${pid}/environ`)
      return markers.every((marker) => environment.includes(Buffer.from(marker)))
    } catch {
      return false
    }
  }
  const environment = runCommand('ps', ['eww', '-p', String(pid), '-o', 'command='])
  return Boolean(environment && markers.every((marker) => environment.includes(marker)))
}

async function processCwd(pid) {
  if (process.platform === 'linux') {
    try {
      return await realpath(`/proc/${pid}/cwd`)
    } catch {
      return null
    }
  }
  const result = runCommand('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'])
  const entry = result?.split('\n').find((line) => line.startsWith('n'))
  if (!entry) return null
  try {
    return await realpath(entry.slice(1))
  } catch {
    return null
  }
}

function withinRoot(path) {
  if (!path || !isAbsolute(path)) return false
  const rel = relative(ROOT, path)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

async function ownedProcess(identity, commandMarker) {
  if (!identity || !Number.isInteger(identity.pid) || identity.pid <= 0) return false
  const current = processStat(identity.pid)
  if (!current || current.start !== identity.startToken || current.group !== identity.pgid) return false
  const [cwd, command] = await Promise.all([processCwd(identity.pid), Promise.resolve(processCommand(identity.pid))])
  if (!withinRoot(cwd) || !command) return false
  const markerAt = command.indexOf(commandMarker)
  const before = command[markerAt - 1]
  const after = command[markerAt + commandMarker.length]
  if (markerAt < 0 || (before && !/[\s/]/.test(before)) || (after && !/\s/.test(after))) return false
  if (identity.runId && !await processGroupHasRunMarker(identity.pgid, identity.runId, identity.kindMarker)) return false
  return true
}

function processGroupMembers(pgid) {
  if (process.platform === 'linux') {
    const pids = readdirSync('/proc')
    const members = []
    for (const entry of pids) {
      if (!/^\d+$/.test(entry)) continue
      const pid = Number(entry)
      const stat = processStat(pid)
      if (stat?.group === pgid) members.push(pid)
    }
    return members
  }
  const output = runCommand('ps', ['-axo', 'pid=,pgid='])
  if (!output) return null
  return output.split('\n').flatMap((line) => {
    const match = line.trim().match(/^(\d+)\s+(\d+)$/)
    return match && Number(match[2]) === pgid ? [Number(match[1])] : []
  })
}

async function processGroupHasRunMarker(pgid, runId, kind) {
  // Prefer the leader: inspecting our own group also lists the short-lived
  // `ps` helper, which has exited by the time its working directory is read.
  if (processHasRunMarker(pgid, runId, kind)) return true
  const members = processGroupMembers(pgid)
  if (!members?.length) return false
  const directories = await Promise.all(members.map((pid) => processCwd(pid)))
  if (!directories.every(withinRoot)) return false
  return members.some((pid) => processHasRunMarker(pid, runId, kind))
}

async function ownedServiceGroup(service, supervisor) {
  if (!service || service.pgid !== service.pid || !await ownedProcess(service, service.commandMarker)) return false
  if (!await processGroupHasRunMarker(service.pgid, service.runId, service.kindMarker)) return false
  const ownerStat = processStat(service.ownerPid)
  if (ownerStat?.start === service.ownerStartToken) {
    if (ownerStat.group !== supervisor?.pgid) return false
    const ownerCommand = processCommand(service.ownerPid)
    const ownerCwd = await processCwd(service.ownerPid)
    const childStat = processStat(service.pid)
    if (!withinRoot(ownerCwd) || !ownerCommand?.includes(service.ownerCommandMarker) || childStat?.parent !== service.ownerPid) return false
  }
  return groupWithinRoot(service.pgid)
}

async function groupWithinRoot(pgid) {
  const members = processGroupMembers(pgid)
  if (!members) return false
  if (!members.length) return false
  const directories = await Promise.all(members.map((pid) => processCwd(pid)))
  return directories.every(withinRoot)
}

async function serviceGroupAlive(service) {
  if (!service?.pgid) return false
  if (process.platform === 'linux') return processGroupMembers(service.pgid).length > 0
  const members = processGroupMembers(service.pgid)
  return members === null ? Boolean(processStat(service.pid)) : members.length > 0
}

function serviceDefinitions(config) {
  const wrapper = join(ROOT, 'scripts', 'node-tool.sh')
  return [
    {
      name: 'api',
      url: `${config.apiOrigin}/api/v1/ready`,
      commandMarker: 'npm run dev',
      args: [wrapper, 'npm', 'run', 'dev', '--workspace', '@journalocracy/api'],
      timeoutMs: STARTUP_TIMEOUT_MS,
    },
    {
      name: 'web',
      url: `${config.webOrigin}/`,
      commandMarker: 'npm run dev',
      args: [wrapper, 'npm', 'run', 'dev', '--workspace', '@journalocracy/web', '--', '--host', '127.0.0.1', '--port', String(config.webPort), '--strictPort'],
      timeoutMs: STARTUP_TIMEOUT_MS,
    },
    {
      name: 'mail',
      url: `http://127.0.0.1:${config.mailPort}/`,
      commandMarker: 'npm run mail',
      args: [wrapper, 'npm', 'run', 'mail', '--workspace', '@journalocracy/api'],
      timeoutMs: 30_000,
    },
  ]
}

function childEnvironment(serviceName, apiOrigin, runId) {
  const env = { ...process.env }
  env.SWAYBOUND_LOCAL_SERVICES_RUN_ID = runId
  env.SWAYBOUND_LOCAL_SERVICES_KIND = serviceName
  if (serviceName === 'web') {
    for (const key of Object.keys(env)) {
      if (/(SECRET|PASSWORD|TOKEN|DATABASE_URL|PRIVATE_KEY)/i.test(key) || key === 'ADMIN_USER_IDS') delete env[key]
    }
    env.VITE_API_ORIGIN = apiOrigin
  }
  return env
}

async function listenAvailable(port) {
  return new Promise((resolveResult) => {
    const server = createServer()
    server.once('error', () => resolveResult(false))
    server.listen({ host: '127.0.0.1', port, exclusive: true }, () => {
      server.close(() => resolveResult(true))
    })
  })
}

async function assertPortsAvailable(config) {
  for (const port of [config.apiPort, config.webPort, config.mailPort]) {
    if (!await listenAvailable(port)) {
      throw new UserError(`Port ${port} is already in use. No process was stopped.`)
    }
  }
}

async function captureIdentity(pid, commandMarker, owner, runId, kindMarker = null, attempts = 40) {
  for (let index = 0; index < attempts; index += 1) {
    const stat = processStat(pid)
    if (stat) {
      const identity = {
        pid,
        pgid: stat.group,
        startToken: stat.start,
        commandMarker,
        runId,
        kindMarker,
        ...(owner ? {
          ownerPid: owner.pid,
          ownerStartToken: owner.startToken,
          ownerCommandMarker: owner.commandMarker,
        } : {}),
      }
      const ownerMatches = !owner || (stat.parent === owner.pid && await ownedProcess(owner, owner.commandMarker))
      const runMatches = !runId || await processGroupHasRunMarker(stat.group, runId, kindMarker)
      if (stat.group === pid && ownerMatches && runMatches && await ownedProcess(identity, commandMarker)) return identity
    }
    await delay(100)
  }
  throw new UserError('A local service process could not be tied to this checkout.')
}

function listenerMatches(url, group) {
  const port = new URL(url).port
  const output = runCommand('lsof', ['-nP', '-t', `-iTCP@127.0.0.1:${port}`, '-sTCP:LISTEN'])
  if (!output) return false
  const listeners = [...new Set(output.trim().split(/\s+/).map(Number))]
  return listeners.length > 0 && listeners.every(pid => processStat(pid)?.group === group)
}

async function waitForUrl(url, timeoutMs, isStopping, group) {
  const startedAt = Date.now()
  let lastStatus = null
  while (Date.now() - startedAt < timeoutMs) {
    if (isStopping()) throw new UserError('A local service stopped during startup.')
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' })
      lastStatus = response.status
      await response.body?.cancel()
      if (response.ok) {
        if (!listenerMatches(url, group)) throw new UserError('A ready port belongs to another process group; no existing listener was stopped.')
        return
      }
    } catch (error) {
      if (error instanceof UserError) throw error
      // Keep waiting while the prepared local service starts.
    }
    await delay(500)
  }
  throw new UserError(`A local service did not become ready${lastStatus ? ` (HTTP ${lastStatus})` : ''}.`)
}

async function createService(spec, config, state, onExit) {
  const logPath = join(LOG_DIR, `${state.runId}-${spec.name}.log`)
  const logFd = openSync(logPath, 'a', 0o600)
  chmod(logPath, 0o600).catch(() => {})
  let child
  try {
    child = spawn('bash', spec.args, {
      cwd: ROOT,
      env: childEnvironment(spec.name, config.apiOrigin, state.runId),
      detached: true,
      stdio: ['ignore', logFd, logFd],
    })
  } catch {
    closeSync(logFd)
    throw new UserError(`Unable to start the ${spec.name} service. Check its protected log.`)
  }
  closeSync(logFd)
  child.on('error', () => onExit())
  child.once('exit', () => onExit())
  if (!child.pid) throw new UserError(`Unable to start the ${spec.name} service. Check its protected log.`)

  try {
    state.services[spec.name] = {
      ...(await captureIdentity(child.pid, spec.commandMarker, state.supervisor, state.runId, spec.name)),
      status: 'starting',
      url: spec.name === 'api' ? config.apiOrigin : spec.name === 'web' ? config.webOrigin : `http://127.0.0.1:${MAIL_PORT}`,
      healthUrl: spec.url,
      logPath,
    }
  } catch (error) {
    await cleanupFailedSpawn(child.pid, spec, state)
    throw error
  }
  await writePrivateJson(STATE_FILE, state)
  return child
}

async function cleanupFailedSpawn(pid, spec, state) {
  const current = processStat(pid)
  if (!current || current.group !== pid || current.parent !== state.supervisor?.pid) return
  if (processStat(state.supervisor.pid)?.start !== state.supervisor.startToken) return
  const identity = {
    pid,
    pgid: pid,
    startToken: current.start,
    commandMarker: spec.commandMarker,
    runId: state.runId,
    kindMarker: spec.name,
  }
  if (!await ownedProcess(identity, spec.commandMarker) || !await groupWithinRoot(pid)) return
  try {
    process.kill(-pid, 'SIGTERM')
  } catch {
    return
  }
  const deadline = Date.now() + 5000
  while (Date.now() < deadline && (processGroupMembers(pid)?.length ?? 0) > 0) await delay(100)
  if (!processGroupMembers(pid)?.length) return

  const remaining = processStat(pid)
  if (!remaining || remaining.start !== current.start || remaining.group !== pid || remaining.parent !== state.supervisor.pid) return
  if (!await ownedProcess(identity, spec.commandMarker) || !await groupWithinRoot(pid)) return
  try { process.kill(-pid, 'SIGKILL') } catch {}
}

async function requestShutdown(state, reason, finalStatus = 'stopped') {
  if (state.shutdownPromise) return state.shutdownPromise
  state.shutdownPromise = (async () => {
    state.status = 'stopping'
    state.reason = reason
    await writePrivateJson(STATE_FILE, state).catch(() => {})
    let unsafe = false
    for (const service of Object.values(state.services ?? {})) {
      if (!service?.pid) continue
      try {
        if (!await serviceGroupAlive(service)) {
          service.status = 'stopped'
          continue
        }
        if (!await ownedServiceGroup(service, state.supervisor)) {
          unsafe = true
          service.status = 'identity-unverified'
          continue
        }
        process.kill(-service.pgid, 'SIGTERM')
      } catch {
        unsafe = true
      }
    }

    const deadline = Date.now() + STOP_TIMEOUT_MS
    while (Date.now() < deadline) {
      const remaining = await Promise.all(Object.values(state.services ?? {}).map(serviceGroupAlive))
      const anyRemaining = remaining.some(Boolean)
      if (!anyRemaining) break
      await delay(250)
    }

    for (const service of Object.values(state.services ?? {})) {
      if (!service?.pid || !await serviceGroupAlive(service)) {
        if (service) service.status = 'stopped'
        continue
      }
      if (!await ownedServiceGroup(service, state.supervisor)) {
        service.status = 'identity-unverified'
        unsafe = true
        continue
      }
      try {
        process.kill(-service.pgid, 'SIGKILL')
      } catch {
        if (await serviceGroupAlive(service)) unsafe = true
      }
    }
    await delay(500)
    for (const service of Object.values(state.services ?? {})) {
      if (service && await serviceGroupAlive(service)) {
        service.status = 'identity-unverified'
        unsafe = true
      } else if (service) {
        service.status = 'stopped'
      }
    }
    state.status = unsafe ? 'needs-attention' : finalStatus
    await writePrivateJson(STATE_FILE, state).catch(() => {})
  })()
  return state.shutdownPromise
}

async function supervisorMain(runId) {
  const state = await readState()
  if (!state || state.runId !== runId || state.status !== 'starting') return
  const config = localConfiguration()
  state.supervisor = await captureIdentity(process.pid, `scripts/local-services.mjs __supervise ${runId}`, null, runId, 'supervisor')
  state.services = {}
  state.status = 'starting'
  state.startedAt = new Date().toISOString()
  await writePrivateJson(STATE_FILE, state)

  let stopping = false
  let shutdownPromise = null
  let startupTask = Promise.resolve()
  const stop = (reason, finalStatus = 'stopped') => {
    stopping = true
    shutdownPromise ??= startupTask.catch(() => {}).then(() => requestShutdown(state, reason, finalStatus))
    return shutdownPromise
  }
  process.once('SIGTERM', () => { void stop('user-requested-stop') })
  process.once('SIGINT', () => { void stop('user-requested-stop') })

  const children = []
  try {
    await assertPortsAvailable(config)
    for (const spec of serviceDefinitions(config)) {
      if (stopping) throw new UserError('Startup was interrupted.')
      const task = (async () => {
        const child = await createService(spec, config, state, () => {
          if (!stopping) void stop(`${spec.name}-exited-unexpectedly`, 'failed')
        })
        children.push({ child, spec })
        await waitForUrl(spec.url, spec.timeoutMs, () => stopping, state.services[spec.name].pgid)
        state.services[spec.name].status = 'ready'
        await writePrivateJson(STATE_FILE, state)
      })()
      startupTask = task
      await task
    }
    if (stopping) return
    state.status = 'running'
    await writePrivateJson(STATE_FILE, state)

    while (!stopping) {
      for (const { child, spec } of children) {
        if (child.exitCode !== null || child.signalCode !== null) {
          await stop(`${spec.name}-exited-unexpectedly`, 'failed')
          break
        }
      }
      if (!stopping) await delay(1000)
    }
  } catch (error) {
    console.error(error instanceof UserError ? error.message : 'Local service startup failed; see protected logs.')
    await stop('startup-failed', 'failed')
  }
}

async function startLockAlive(lock) {
  // The starter is identified by its PID/start time/group/checkout/command.
  // runId is only a lock-release nonce: service markers start at the supervisor.
  return Boolean(lock?.pid && lock.root === ROOT && lock.commandMarker && await ownedProcess({ ...lock, runId: null, kindMarker: null }, lock.commandMarker))
}

async function acquireStartLock(runId) {
  let handle
  try {
    handle = await open(START_LOCK, 'wx', 0o600)
  } catch (error) {
    if (error.code !== 'EEXIST') throw new UserError('Unable to reserve local-service startup.')
    const existing = await readJsonFile(START_LOCK, { allowMissing: true })
    if (await startLockAlive(existing)) throw new UserError('Local services are already starting.')
    // Never unlink from a stale snapshot: another starter may already have
    // replaced that file with its live lock. Interrupted starts fail closed.
    throw new UserError(`A stale startup lock needs inspection at ${START_LOCK}. No process or saved state was changed.`)
  }
  try {
    const stat = processStat(process.pid)
    await handle.writeFile(JSON.stringify({
      root: ROOT,
      runId,
      pid: process.pid,
      pgid: stat?.group ?? null,
      startToken: stat?.start ?? null,
      commandMarker: 'scripts/local-services.mjs start',
    }))
    await handle.chmod(0o600)
  } finally {
    await handle.close()
  }
}

async function releaseStartLock(runId) {
  const lock = await readJsonFile(START_LOCK, { allowMissing: true })
  if (lock?.root === ROOT && lock.runId === runId) await rm(START_LOCK, { force: true })
}

async function groupIsAlive(service) {
  return serviceGroupAlive(service)
}

async function recoverableState(state) {
  if (!state) return true
  if (state.root !== ROOT) throw new UserError('Saved local-services state belongs to another checkout; no process was changed.')
  // The only caller already owns START_LOCK; checking that lock here would
  // mistake the current starter for a competing invocation.
  if (state.status === 'starting' && Date.now() - Date.parse(state.startedAt) < 60_000) return false
  if (state.supervisor && await ownedProcess(state.supervisor, `scripts/local-services.mjs __supervise ${state.runId}`)) {
    if (state.status === 'running' || state.status === 'starting') return false
  }
  for (const service of Object.values(state.services ?? {})) {
    if (!await groupIsAlive(service)) continue
    if (!await ownedServiceGroup(service, state.supervisor)) {
      throw new UserError('A saved service PID could not be verified against this checkout; run local:status and stop it manually.')
    }
    return false
  }
  return true
}

async function writeInitialState(runId, config) {
  const state = {
    version: 1,
    root: ROOT,
    runId,
    status: 'starting',
    startedAt: new Date().toISOString(),
    ports: { api: config.apiPort, web: config.webPort, mail: config.mailPort },
    origins: { api: config.apiOrigin, web: config.webOrigin, mail: `http://127.0.0.1:${config.mailPort}` },
    supervisor: null,
    services: {},
  }
  await writePrivateJson(STATE_FILE, state)
  return state
}

async function printServices(state) {
  const ports = state?.ports ?? {}
  const services = state?.services ?? {}
  const urls = state?.origins ?? {}
  const labels = [
    ['api', 'API', ports.api, urls.api],
    ['web', 'Web', ports.web, urls.web],
    ['mail', 'Local Inbox', ports.mail, urls.mail],
  ]
  for (const [key, label, port, url] of labels) {
    let status = services[key]?.status ?? (state?.status === 'running' ? 'starting' : 'stopped')
    const service = services[key]
    if (service && service.status !== 'stopped') {
      if (await ownedServiceGroup(service, state.supervisor)) {
        status = await httpReady(service.healthUrl) && listenerMatches(service.healthUrl, service.pgid) ? 'ready' : 'running, not ready'
      } else if (await groupIsAlive(service)) {
        status = 'identity unverified'
      } else {
        status = 'stopped'
      }
    }
    const log = services[key]?.logPath ? ` · log ${services[key].logPath}` : ''
    console.log(`${label}: ${status}${port ? ` · ${port}` : ''}${url ? ` · ${url}` : ''}${log}`)
  }
}

async function httpReady(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' })
    await response.body?.cancel()
    return response.ok
  } catch {
    return false
  }
}

async function startCommand() {
  assertSupportedPlatform()
  const config = localConfiguration()
  await ensureLayout()
  const runId = randomUUID()
  await acquireStartLock(runId)
  try {
    // Check under the lock; another starter may have completed while we waited.
    const previous = await readState()
    if (previous && !await recoverableState(previous)) {
      if (previous.status === 'running') {
        console.log('Local services are already running for this checkout.')
        await printServices(previous)
        return
      }
      throw new UserError('Local services are already starting or need attention. Run local:status before starting again.')
    }
    await assertPortsAvailable(config)
    await writeInitialState(runId, config)
    const supervisorLog = join(LOG_DIR, `${runId}-supervisor.log`)
    const logFd = openSync(supervisorLog, 'a', 0o600)
    chmod(supervisorLog, 0o600).catch(() => {})
    const child = spawn(process.execPath, [SCRIPT, '__supervise', runId], {
      cwd: ROOT,
      env: { ...process.env, SWAYBOUND_LOCAL_SERVICES_RUN_ID: runId, SWAYBOUND_LOCAL_SERVICES_KIND: 'supervisor' },
      detached: true,
      stdio: ['ignore', logFd, logFd],
    })
    closeSync(logFd)
    child.unref()
    if (!child.pid) throw new UserError('Unable to start the local-services supervisor.')
    const deadline = Date.now() + STARTUP_TIMEOUT_MS + 15_000
    let state = null
    while (Date.now() < deadline) {
      state = await readState()
      if (state?.runId !== runId) throw new UserError('Local-services startup state changed unexpectedly.')
      if (state.status === 'running') {
        console.log('Local services are ready. PostgreSQL must already be running with migrations applied.')
        await printServices(state)
        await releaseStartLock(runId)
        return
      }
      if (state.status === 'failed' || state.status === 'needs-attention') {
        await printServices(state)
        throw new UserError('Local services did not start cleanly; inspect the protected logs above.')
      }
      if (!state.supervisor && !processStat(child.pid)) {
        console.log(`Supervisor log: ${supervisorLog}`)
        throw new UserError('Local-services supervisor exited before startup.')
      }
      await delay(500)
    }
    throw new UserError('Local-services startup is still in progress; run local:status for current state.')
  } finally {
    await releaseStartLock(runId)
  }
}

async function probePort(port) {
  return new Promise((resolveResult) => {
    const server = createServer()
    server.once('error', () => resolveResult('in-use'))
    server.listen({ host: '127.0.0.1', port, exclusive: true }, () => {
      server.close(() => resolveResult('stopped'))
    })
  })
}

async function statusCommand() {
  assertSupportedPlatform()
  const state = await readState()
  if (!state) {
    const config = localConfiguration()
    console.log('No services are managed by this checkout.')
    for (const [label, port, url] of [
      ['API', config.apiPort, config.apiOrigin],
      ['Web', config.webPort, config.webOrigin],
      ['Local Inbox', MAIL_PORT, `http://127.0.0.1:${MAIL_PORT}`],
    ]) {
      console.log(`${label}: ${await probePort(port)} · ${port} · ${url}`)
    }
    return
  }
  await printServices(state)
  const supervisorAlive = state.supervisor && await ownedProcess(state.supervisor, `scripts/local-services.mjs __supervise ${state.runId}`)
  console.log(`Supervisor: ${supervisorAlive ? 'running' : state.status === 'stopped' ? 'stopped' : 'not verified'}`)
  if (state.status) console.log(`State: ${state.status}`)
}

async function stopCommand() {
  assertSupportedPlatform()
  const state = await readState()
  if (!state) {
    console.log('No running services are managed by this checkout.')
    return
  }
  const anyGroupAlive = await Promise.all(Object.values(state.services ?? {}).map(serviceGroupAlive))
  if (state.status === 'stopped' && !anyGroupAlive.some(Boolean)) {
    console.log('No running services are managed by this checkout.')
    return
  }
  const lock = await readJsonFile(START_LOCK, { allowMissing: true })
  if (await startLockAlive(lock)) {
    throw new UserError('Local services are still starting; run local:status and retry local:stop shortly.')
  }

  const supervisorMarker = `scripts/local-services.mjs __supervise ${state.runId}`
  if (state.supervisor && await ownedProcess(state.supervisor, supervisorMarker)) {
    try {
      process.kill(state.supervisor.pid, 'SIGTERM')
    } catch {
      throw new UserError('The supervisor could not be signalled safely; no service was stopped.')
    }
    const deadline = Date.now() + STOP_TIMEOUT_MS + 5_000
    while (Date.now() < deadline) {
      const latest = await readState()
      if (latest?.runId !== state.runId) throw new UserError('Local-services state changed while stopping.')
      if (latest.status === 'stopped' || latest.status === 'failed') {
        await printServices(latest)
        console.log(`Local services state: ${latest.status}`)
        return
      }
      if (!await ownedProcess(state.supervisor, supervisorMarker)) break
      await delay(250)
    }
  }

  let unsafe = false
  for (const service of Object.values(state.services ?? {})) {
    if (!await groupIsAlive(service)) continue
    if (!await ownedServiceGroup(service, state.supervisor)) {
      unsafe = true
      continue
    }
    try {
      process.kill(-service.pgid, 'SIGTERM')
    } catch {
      unsafe = true
    }
  }
  const deadline = Date.now() + STOP_TIMEOUT_MS
  while (Date.now() < deadline) {
    const remaining = await Promise.all(Object.values(state.services ?? {}).map(groupIsAlive))
    if (!remaining.some(Boolean)) break
    await delay(250)
  }
  for (const service of Object.values(state.services ?? {})) {
    if (!await groupIsAlive(service)) {
      if (service) service.status = 'stopped'
      continue
    }
    if (!await ownedServiceGroup(service, state.supervisor)) {
      unsafe = true
      service.status = 'identity-unverified'
      continue
    }
    try {
      process.kill(-service.pgid, 'SIGKILL')
      service.status = 'stopped'
    } catch {
      unsafe = true
    }
  }
  await delay(500)
  for (const service of Object.values(state.services ?? {})) {
    if (service && await serviceGroupAlive(service)) {
      service.status = 'identity-unverified'
      unsafe = true
    } else if (service) {
      service.status = 'stopped'
    }
  }
  state.status = unsafe ? 'needs-attention' : 'stopped'
  await writePrivateJson(STATE_FILE, state)
  await printServices(state)
  console.log(`Local services state: ${state.status}`)
  if (unsafe) throw new UserError('Some process identities could not be verified; those processes were left untouched.')
}

function printUsage() {
  console.log('Usage: npm run local:start | npm run local:status | npm run local:stop')
  console.log('Requires the prepared local PostgreSQL database with migrations already applied.')
  console.log('This helper never initializes, resets, migrates or stops PostgreSQL.')
}

async function main() {
  process.umask(0o077)
  const [command, runId] = process.argv.slice(2)
  if (command === '__supervise') {
    assertSupportedPlatform()
    await supervisorMain(runId)
    return
  }
  if (command === 'start') return startCommand()
  if (command === 'status') return statusCommand()
  if (command === 'stop') return stopCommand()
  printUsage()
  process.exitCode = command ? 1 : 0
}

try {
  await main()
} catch (error) {
  console.error(error instanceof UserError ? error.message : 'Local-services command failed; inspect protected logs and local setup.')
  process.exitCode = 1
}
