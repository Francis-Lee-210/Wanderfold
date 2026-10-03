// Resource ownership for the optional real-browser QA harness. No network or DB
// work happens here; callers supply only the resources created by their run.
const message = error => error instanceof Error ? error.message : String(error)

function fail(result, detail) {
  result.status = 'failed'
  result.error ??= detail
}

// Attach immediately after spawn, before any await: spawn errors can otherwise
// be emitted while the caller writes its checkpoint or polls API readiness.
export function manageChild(child) {
  let error
  const rememberError = failure => { error = failure }
  child.on('error', rememberError)
  const exited = () => child.exitCode !== null || child.signalCode !== null
  const receipt = forced => ({ stopped: true, forced, exitCode: child.exitCode, signal: child.signalCode, ...(!child.pid && error ? { spawnFailed: true } : {}) })

  return {
    child,
    get error() { return error },
    get exited() { return exited() },
    async stop({ graceMs = 5000, killMs = 5000 } = {}) {
      if (exited() || (!child.pid && error)) return receipt(false)
      return new Promise((resolve, reject) => {
        let graceTimer, killTimer, settled = false, forced = false
        const finish = failure => {
          if (settled) return
          settled = true
          clearTimeout(graceTimer); clearTimeout(killTimer)
          child.off('exit', onExit); child.off('error', onError); child.off('spawn', onSpawn)
          if (failure) reject(failure)
          else resolve(receipt(forced))
        }
        const onExit = () => finish()
        const onError = () => {
          // A failed spawn has no process to kill. A live child's kill error
          // still gets the bounded SIGKILL attempt, and cannot hang cleanup.
          if (!child.pid) finish()
        }
        const signal = value => {
          // Never signal a failed or still-pending spawn with no owned PID.
          if (!child.pid) return
          try { child.kill(value) } catch (failure) { rememberError(failure) }
          if (exited() || (!child.pid && error)) finish()
        }
        const onSpawn = () => signal('SIGTERM')
        // Listen before signalling, and recheck state after installing listeners.
        child.once('exit', onExit); child.on('error', onError)
        if (exited() || (!child.pid && error)) { finish(); return }
        graceTimer = setTimeout(() => {
          if (!child.pid) { finish(new Error('QA child did not finish spawning')); return }
          forced = true
          killTimer = setTimeout(() => finish(new Error(`QA child did not exit after SIGKILL${error?.code ? ` (${error.code})` : ''}`)), killMs)
          signal('SIGKILL')
        }, graceMs)
        if (child.pid) signal('SIGTERM')
        else child.once('spawn', onSpawn)
      })
    },
  }
}

// Attempt each resource independently and finish all cleanup before report I/O.
// Failures remain in memory and the caller's stdout even when the disk is full.
export async function finalizeResources(result, cleanups, reports = {}) {
  result.cleanup ??= {}
  for (const [name, cleanup] of Object.entries(cleanups)) {
    try { result.cleanup[name] = await cleanup() }
    catch (error) {
      result.cleanup[name] = { status: 'failed', message: message(error) }
      fail(result, `Cleanup ${name} failed: ${message(error)}`)
    }
  }
  for (const [name, write] of Object.entries(reports)) {
    try { await write() }
    catch (error) {
      result.reportErrors ??= {}
      result.reportErrors[name] = message(error)
      fail(result, `Report ${name} failed: ${message(error)}`)
    }
  }
}

// Ownership starts as soon as launch succeeds, including context/page creation
// and the run's observation/checkpoint setup. Diagnostics are optional and may
// also fail; they cannot bypass either browser close or final report attempts.
export async function runBrowserSession({ browserType, launchOptions, contextOptions, result, run, onFailure, reports }) {
  let browser, context, page
  try {
    browser = await browserType.launch(launchOptions)
    context = await browser.newContext(contextOptions)
    page = await context.newPage()
    await run({ page, context })
  } catch (error) {
    fail(result, message(error))
    if (page && onFailure) {
      try { await onFailure(page) }
      catch (failure) { result.diagnosticError = message(failure) }
    }
  } finally {
    await finalizeResources(result, {
      context: async () => { if (context) await context.close(); return { closed: Boolean(context) } },
      browser: async () => { if (browser) await browser.close(); return { closed: Boolean(browser) } },
    }, reports)
  }
}
