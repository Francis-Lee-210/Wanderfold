import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderApp } from './test/render-app'
import { CommunityApi } from './community/api'
import { localApi, LocalApi } from './projects/api'
import { blankSheet } from './editor/view/browser-draft'
import * as accessVault from './playtests/access-vault'

vi.mock('./community/ui', async importOriginal => ({ ...await importOriginal<typeof import('./community/ui')>(), MapPreview: () => null }))

const authorId = '792d3b52-dea7-403b-bb87-3e79166cefe1'
const otherId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const account = { id: authorId, name: 'Alice', email: null, emailVerified: false, role: 'author' as const }
const profile = { id: authorId, displayName: 'Alice author', bio: 'Alice biography', revision: 1 }
beforeEach(() => {
  history.replaceState(null, '', '/projects')
  vi.spyOn(localApi, 'me').mockResolvedValue(account)
  vi.spyOn(LocalApi.prototype, 'list').mockResolvedValue({ drafts: [], nextCursor: null })
  vi.spyOn(CommunityApi.prototype, 'browse').mockResolvedValue({ items: [], nextCursor: null })
  vi.spyOn(CommunityApi.prototype, 'profile').mockResolvedValue(profile)
  vi.spyOn(CommunityApi.prototype, 'own').mockResolvedValue({ items: [], nextCursor: null })
  vi.spyOn(CommunityApi.prototype, 'reports').mockResolvedValue({ items: [], nextCursor: null })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/projects') })

it('navigates through accounts, author profiles, reports and Learn in one router', async () => {
  const { router } = renderApp()
  await screen.findByRole('button', { name: 'Create stage' })
  fireEvent.click(screen.getByRole('link', { name: 'Account settings' }))
  await screen.findByRole('heading', { name: 'Account settings' })
  fireEvent.click(screen.getByRole('link', { name: 'Community' }))
  await screen.findByRole('heading', { name: 'No stages here yet.' })
  fireEvent.click(screen.getByRole('link', { name: 'Author’s desk' }))
  await screen.findByDisplayValue(profile.bio)
  fireEvent.click(screen.getByRole('link', { name: 'Your reports' }))
  await screen.findByRole('heading', { name: 'Your reports' })
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  await screen.findByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })
  await act(async () => { await router.navigate('/learn#movement') })
  expect(screen.getByRole('heading', { name: 'Meet the traveller: movement and jump' })).toBeInTheDocument()
  act(() => { history.back() })
  await waitFor(() => expect(router.state.location.hash).toBe(''))
  act(() => { history.forward() })
  await waitFor(() => expect(router.state.location.hash).toBe('#movement'))
  await screen.findByRole('heading', { name: 'Meet the traveller: movement and jump' })
})

it('navigates community forum, post composer and rankings through React Router', async () => {
  vi.spyOn(CommunityApi.prototype, 'forumPosts').mockResolvedValue({ items: [], nextCursor: null })
  const rankings = vi.spyOn(CommunityApi.prototype, 'rankings').mockResolvedValue({ sort: 'votes', formula: null, minimumReviews: 5, priorMean: 3, priorReviews: 5, items: [], nextCursor: null })
  const { router } = renderApp()
  await act(async () => { await router.navigate('/community/forum') })
  await screen.findByRole('heading', { name: 'Talk about the game.' })
  fireEvent.click(screen.getAllByRole('link', { name: 'Write a post' })[0])
  await screen.findByRole('heading', { name: 'Start a conversation.' })
  fireEvent.click(screen.getByRole('link', { name: /Back to the forum/ }))
  await screen.findByRole('heading', { name: 'Talk about the game.' })
  fireEvent.click(screen.getByRole('link', { name: 'Browse map rankings ↗' }))
  await screen.findByRole('heading', { name: 'Find a stage to play.' })
  fireEvent.click(screen.getByRole('button', { name: 'Best reviewed' }))
  await waitFor(() => expect(router.state.location.search).toBe('?sort=rating'))
  await waitFor(() => expect(rankings).toHaveBeenCalledWith('rating'))
})

it('keeps community filters in the URL and restores their controls on Back/Forward', async () => {
  history.replaceState(null, '', '/community?q=first&difficulty=gentle')
  renderApp()
  await screen.findByRole('heading', { name: 'No stages here yet.' })
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'second' } })
  fireEvent.click(screen.getByRole('button', { name: 'Find stages' }))
  await waitFor(() => expect(location.search).toBe('?q=second&difficulty=gentle'))
  await screen.findByRole('heading', { name: 'No stages here yet.' })
  act(() => { history.back() })
  await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue('first'))
  act(() => { history.forward() })
  await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue('second'))
})

it('does not accept an old author response after navigating to another author', async () => {
  let resolve!: (value: typeof profile) => void
  vi.spyOn(CommunityApi.prototype, 'author').mockImplementationOnce(() => new Promise(yes => { resolve = yes })).mockResolvedValue({ ...profile, id: otherId, displayName: 'Bob author' })
  history.replaceState(null, '', `/community/authors/${authorId}`)
  const { router } = renderApp()
  await waitFor(() => expect(CommunityApi.prototype.author).toHaveBeenCalledWith(authorId))
  await act(async () => { await router.navigate(`/community/authors/${otherId}`) })
  await screen.findByRole('heading', { name: 'Bob author' })
  await act(async () => { resolve(profile) })
  expect(screen.queryByRole('heading', { name: 'Alice author' })).not.toBeInTheDocument()
})

it('removes an old fixed version while the newly linked version is loading', async () => {
  const document = blankSheet('First fixed stage')
  const detail = { id: otherId, author: profile, document, version: { id: authorId, number: 1, description: 'First description', difficulty: 'gentle' as const, sources: [], approvedAt: '2026-10-03T00:00:00Z', snapshot: { id: authorId, title: document.title, contentHash: 'a'.repeat(64), schemaVersion: 2 as const, rulesVersion: document.rulesVersion, assetPackId: document.assetPackId } } }
  let resolve!: (value: typeof detail) => void
  vi.spyOn(CommunityApi.prototype, 'publicDetail').mockResolvedValueOnce(detail).mockImplementationOnce(() => new Promise(yes => { resolve = yes }))
  vi.spyOn(CommunityApi.prototype, 'publicHistory').mockResolvedValue({ items: [detail.version, { ...detail.version, id: otherId, number: 2 }], nextCursor: null })
  history.replaceState(null, '', `/community/stages/${otherId}/versions/1`)
  renderApp()
  await screen.findByRole('heading', { name: 'First fixed stage' })
  fireEvent.click(screen.getByRole('link', { name: 'Version 2' }))
  await screen.findByText('Checking this fixed map…')
  expect(screen.queryByRole('heading', { name: 'First fixed stage' })).not.toBeInTheDocument()
  await act(async () => { resolve({ ...detail, version: { ...detail.version, number: 2, snapshot: { ...detail.version.snapshot, title: 'Second fixed stage' } } }) })
  await screen.findByRole('heading', { name: 'Second fixed stage' })
})

it('consumes reset callbacks reached through client navigation without retaining an old token', async () => {
  const { router } = renderApp()
  await screen.findByRole('button', { name: 'Create stage' })
  await act(async () => { await router.navigate('/reset-password?token=first-token') })
  await screen.findByRole('heading', { name: 'Set a new password' })
  expect(location.search).toBe('')
  await act(async () => { await router.navigate('/account') })
  await screen.findByRole('heading', { name: 'Account settings' })
  await act(async () => { await router.navigate('/reset-password') })
  expect(screen.queryByRole('heading', { name: 'Set a new password' })).not.toBeInTheDocument()
  await act(async () => { await router.navigate('/reset-password?token=second-token') })
  await screen.findByRole('heading', { name: 'Set a new password' })
  expect(location.search).toBe('')
})

it('signs out on the current community route without retaining the previous account header', async () => {
  vi.spyOn(localApi, 'auth').mockImplementation(async () => { vi.mocked(localApi.me).mockResolvedValue(null); return {} })
  history.replaceState(null, '', '/community')
  renderApp()
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
  expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/?returnTo=%2Fcommunity')
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Author’s desk' })).not.toBeInTheDocument())
})

it('ignores a session response started before community sign-out', async () => {
  let resolve!: (value: typeof account) => void
  vi.mocked(localApi.me).mockResolvedValue(null).mockResolvedValueOnce(account).mockImplementationOnce(() => new Promise(yes => { resolve = yes }))
  vi.spyOn(localApi, 'auth').mockResolvedValue({})
  history.replaceState(null, '', '/community')
  renderApp()
  await screen.findByRole('button', { name: 'Sign out' })
  fireEvent.focus(window)
  await waitFor(() => expect(resolve).toBeDefined())
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await act(async () => { await Promise.resolve() })
  await act(async () => { resolve(account) })
  expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/?returnTo=%2Fcommunity')
  expect(screen.queryByRole('link', { name: 'Author’s desk' })).not.toBeInTheDocument()
})

function deferredSignOut() {
  let resolve!: (value: object) => void
  let reject!: (error: Error) => void
  const response = new Promise<object>((yes, no) => { resolve = yes; reject = no })
  const auth = vi.spyOn(localApi, 'auth').mockReturnValueOnce(response)
  const clearAccess = vi.spyOn(accessVault, 'clearPlaytestAccess')
  return { resolve, reject, auth, clearAccess }
}

it('waits for sign-out before leaving the current author profile and clearing access', async () => {
  const request = deferredSignOut()
  history.replaceState(null, '', '/community/authoring')
  renderApp()
  await screen.findByDisplayValue(profile.bio)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(location.pathname).toBe('/community/authoring')
  expect(screen.queryByRole('textbox', { name: 'About your stages' })).not.toBeInTheDocument()
  expect(request.clearAccess).not.toHaveBeenCalled()
  vi.mocked(localApi.me).mockResolvedValue(null)
  await act(async () => { request.resolve({}) })
  await waitFor(() => expect(location.pathname).toBe('/community'))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/?returnTo=%2Fcommunity'))
  expect(request.clearAccess).toHaveBeenCalled()
  expect(screen.queryByRole('link', { name: 'Author’s desk' })).not.toBeInTheDocument()
})

it.each(['success', 'failure'])('keeps newer Learn navigation when an old sign-out finishes with %s', async outcome => {
  const request = deferredSignOut()
  history.replaceState(null, '', '/community/authoring')
  renderApp()
  await screen.findByDisplayValue(profile.bio)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(request.auth).toHaveBeenCalledWith('sign-out', {})
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  await screen.findByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })
  await act(async () => {
    if (outcome === 'success') { vi.mocked(localApi.me).mockResolvedValue(null); request.resolve({}) }
    else request.reject(new Error('Sign-out connection failed'))
  })
  expect(location.pathname).toBe('/learn')
  expect(screen.getByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })).toBeInTheDocument()
  expect(screen.queryByText('Sign-out connection failed')).not.toBeInTheDocument()
  expect(request.clearAccess).toHaveBeenCalledTimes(outcome === 'success' ? 1 : 0)
})

it('keeps a failed sign-out on its current route and allows session recovery and retry', async () => {
  const request = deferredSignOut()
  history.replaceState(null, '', '/community/authoring')
  renderApp()
  await screen.findByDisplayValue(profile.bio)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await act(async () => { request.reject(new Error('Sign-out connection failed')) })
  expect(location.pathname).toBe('/community/authoring')
  expect(screen.getByRole('alert')).toHaveTextContent('Sign-out connection failed')
  expect(screen.queryByRole('textbox', { name: 'About your stages' })).not.toBeInTheDocument()
  expect(request.clearAccess).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Check connection / session' }))
  await screen.findByRole('textbox', { name: 'About your stages' })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  request.auth.mockImplementationOnce(async () => { vi.mocked(localApi.me).mockResolvedValue(null); return {} })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await waitFor(() => expect(location.pathname).toBe('/community'))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/?returnTo=%2Fcommunity'))
  expect(request.clearAccess).toHaveBeenCalled()
})

it.each(['authoring', 'reports', `manage/${otherId}`, 'moderation', `review/${otherId}`, 'blocked'])('keeps signed-out /community/%s behind account access', async path => {
  vi.mocked(localApi.me).mockResolvedValue(null)
  history.replaceState(null, '', `/community/${path}`)
  renderApp()
  await screen.findByRole('heading', { name: 'Open your author’s desk.' })
  expect(CommunityApi.prototype.profile).not.toHaveBeenCalled()
  expect(CommunityApi.prototype.own).not.toHaveBeenCalled()
  expect(CommunityApi.prototype.reports).not.toHaveBeenCalled()
})
