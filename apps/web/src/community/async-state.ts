import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import type { SetStateAction } from 'react'
import { errorMessage } from '../projects/api'

/** Scope every completion to this mounted account/page lifetime. */
export function useTask(scope: unknown = null, key: unknown = null) {
  // Returning to the same account still gets a new lifetime after an access gap.
  // Tag visible state as well as requests so a discarded action cannot leave
  // a surviving form busy, or clear the replacement action's status.
  const token = useMemo(() => ({ scope, key }), [scope, key])
  const active = useRef<{ token: typeof token; running: boolean } | null>(null)
  const [state, setState] = useState(() => ({ token, busy: false, error: '', notice: '' }))
  const visible = state.token === token ? state : { busy: false, error: '', notice: '' }
  useEffect(() => {
    const lifetime = { token, running: false }
    active.current = lifetime
    return () => { if (active.current === lifetime) active.current = null }
  }, [token])
  const setError = useCallback((value: SetStateAction<string>) => {
    if (active.current?.token !== token) return
    setState(current => {
      const next = current.token === token ? current : { token, busy: false, error: '', notice: '' }
      return { ...next, error: typeof value === 'function' ? value(next.error) : value }
    })
  }, [token])
  const setNotice = useCallback((value: SetStateAction<string>) => {
    if (active.current?.token !== token) return
    setState(current => {
      const next = current.token === token ? current : { token, busy: false, error: '', notice: '' }
      return { ...next, notice: typeof value === 'function' ? value(next.notice) : value }
    })
  }, [token])
  const run = useCallback(async <T,>(work: () => Promise<T>, accept: (value: T) => void) => {
    const lifetime = active.current
    if (!lifetime || lifetime.token !== token || lifetime.running) return
    lifetime.running = true
    setState({ token, busy: true, error: '', notice: '' })
    const current = () => active.current === lifetime
    try { const value = await work(); if (current()) accept(value) }
    catch (failure) { if (current()) setError(errorMessage(failure)) }
    finally {
      if (current()) {
        lifetime.running = false
        setState(previous => previous.token === token ? { ...previous, busy: false } : previous)
      }
    }
  }, [token, setError])
  return { busy: visible.busy, error: visible.error, notice: visible.notice, run, setNotice, setError }
}
/** Re-fetch only when the explicitly supplied API/query scope changes. */
export function useLoadTask<T>(work: () => Promise<T>, accept: (value: T) => void, scope: unknown, key: unknown = null) {
  const task = useTask(scope, key)
  const load = useEffectEvent(() => { void task.run(work, accept) })
  useEffect(() => { load() }, [scope, key])
  return task
}
