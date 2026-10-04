import { act, cleanup, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { ACCESS_CHANGED_EVENT, localApi } from '../projects/api'
import type { Account } from '../projects/api'
import { LearnPage } from './LearnPage'
afterEach(() => { cleanup(); vi.restoreAllMocks() })
it('uses the confirmed account in Learn navigation and ignores superseded account requests', async () => {
  let first: ((account: Account | null) => void) | undefined
  const account = { id: 'guide-admin', name: 'Rowan', email: null, emailVerified: false, role: 'admin' as const }
  const me = vi.spyOn(localApi, 'me').mockImplementationOnce(() => new Promise(resolve => { first = resolve })).mockResolvedValueOnce(account).mockResolvedValueOnce(null)
  render(<LearnPage />)
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  expect(await screen.findByRole('link', { name: 'Review table' })).toBeInTheDocument()
  await act(async () => { first?.(null) })
  expect(screen.getByRole('link', { name: 'Review table' })).toBeInTheDocument()
  expect(me.mock.calls[0][0]?.aborted).toBe(true)
  await act(async () => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Review table' })).not.toBeInTheDocument()
})
