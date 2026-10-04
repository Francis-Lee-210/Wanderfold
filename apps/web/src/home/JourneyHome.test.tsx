import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { renderApp } from '../test/render-app'
import { localApi } from '../projects/api'
import { JourneyHome } from './JourneyHome'
const account = { id: 'home-author', name: 'Author', email: null, emailVerified: false, role: 'author' as const }
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); history.replaceState(null, '', '/') })
it('lands signed-in visitors on the journey and keeps the private collection at /projects', async () => {
  history.replaceState(null, '', '/')
  vi.spyOn(localApi, 'me').mockResolvedValue(account)
  renderApp()
  expect(await screen.findByRole('heading', { name: /A little wander/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'My stages' })).toHaveAttribute('href', '/projects')
  expect(screen.queryByRole('button', { name: 'Create stage' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
})
it('keeps functional destinations available when motion is disabled', () => {
  render(<JourneyHome account={account} accessAvailable onSignOut={async () => {}} />)
  fireEvent.click(screen.getByRole('button', { name: 'Reduce motion' }))
  expect(document.querySelector('.journey-page')).toHaveClass('journey-still')
  for (const [name, href] of [['Make a stage', '/projects'], ['Open the field guide', '/learn'], ['Step into the community', '/community'], ['Game forum', '/community/forum'], ['Map rankings', '/community/rankings']]) {
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  }
})
it('updates scroll progress with animation frames and respects the system motion preference', () => {
  let motionChanged = () => {}, reduce = false, frame: FrameRequestCallback | undefined
  vi.stubGlobal('matchMedia', () => ({ get matches() { return reduce }, addEventListener: (_: string, listener: () => void) => { motionChanged = listener }, removeEventListener: vi.fn() }))
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frame = callback; return 1 })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  render(<JourneyHome account={account} accessAvailable onSignOut={async () => {}} />)
  const scene = document.querySelector<HTMLElement>('[data-scroll-scene]')!
  vi.spyOn(scene, 'getBoundingClientRect').mockReturnValue({ top: -300, bottom: 1000, height: 1300 } as DOMRect)
  act(() => { fireEvent.scroll(window); frame?.(0) })
  expect(Number(scene.style.getPropertyValue('--progress'))).toBeGreaterThan(0)
  act(() => { reduce = true; motionChanged(); frame?.(1) })
  expect(scene.style.getPropertyValue('--progress')).toBe('0')
})
it('announces a failed sign-out without losing navigation', async () => {
  render(<JourneyHome account={account} accessAvailable onSignOut={async () => { throw new Error('Connection lost') }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Connection lost')
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled()
})
