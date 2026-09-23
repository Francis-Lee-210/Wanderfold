import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { errorMessage } from '../projects/api'

/** Scope every completion to this mounted account/page lifetime. */
export function useTask(scope: unknown = null, key: unknown = null) {
  const generation = useRef(0); const running = useRef(false)
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('')
  useEffect(() => () => { generation.current++; running.current = false }, [scope, key])
  const run = useCallback(async <T,>(work: () => Promise<T>, accept: (value: T) => void) => {
    if (running.current) return
    const ticket = generation.current; running.current = true; setBusy(true); setError(''); setNotice('')
    try { const value = await work(); if (generation.current === ticket) accept(value) }
    catch (failure) { if (generation.current === ticket) setError(errorMessage(failure)) }
    finally { if (generation.current === ticket) { running.current = false; setBusy(false) } }
  }, [])
  return { busy, error, notice, run, setNotice, setError }
}
/** Re-fetch only when the explicitly supplied API/query scope changes. */
export function useLoadTask<T>(work: () => Promise<T>, accept: (value: T) => void, scope: unknown, key: unknown = null) {
  const task = useTask(scope, key)
  const load = useEffectEvent(() => { void task.run(work, accept) })
  useEffect(() => { load() }, [scope, key])
  return task
}
