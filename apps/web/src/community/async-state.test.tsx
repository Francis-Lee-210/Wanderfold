import { StrictMode, useState } from 'react'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLoadTask } from './async-state'
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (error: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
afterEach(cleanup)
describe('community request lifetimes', () => {
  it('ignores a previous account response while a new scoped request is accepted, including Strict Mode mounting', async () => {
    const old = deferred<string>(); const next = deferred<string>(); const scope = {}
    const read = vi.fn((account: string) => account === 'alice' ? old.promise : next.promise)
    const hook = renderHook(({ account }) => { const [data, setData] = useState(''); const task = useLoadTask(() => read(account), setData, scope, account); return { data, ...task } }, { initialProps: { account: 'alice' }, wrapper: StrictMode })
    hook.rerender({ account: 'bob' })
    await act(async () => { next.resolve('Bob publication'); await next.promise })
    expect(hook.result.current.data).toBe('Bob publication')
    await act(async () => { old.resolve('Alice private publication'); await old.promise })
    expect(hook.result.current.data).toBe('Bob publication'); expect(hook.result.current.error).toBe('')
    expect(read.mock.calls.filter(([account]) => account === 'bob')).toHaveLength(1)
  })
  it('does not let a late failed request overwrite the current page or accept after unmount', async () => {
    const old = deferred<string>(); const current = deferred<string>(); const accept = vi.fn(); const scope = {}
    const hook = renderHook(({ key }) => useLoadTask(() => key === 'old' ? old.promise : current.promise, accept, scope, key), { initialProps: { key: 'old' } })
    hook.rerender({ key: 'current' })
    await act(async () => { old.reject(new Error('Outdated failure')); await old.promise.catch(() => {}) })
    expect(hook.result.current.error).toBe('')
    hook.unmount()
    await act(async () => { current.resolve('After unmount'); await current.promise })
    expect(accept).not.toHaveBeenCalled()
  })
})
