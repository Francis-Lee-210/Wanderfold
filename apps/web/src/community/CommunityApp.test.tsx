import { render } from '../test/router'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CommunityApi } from './api'
import { CommunityApp } from './CommunityApp'
import { ACCESS_CHANGED_EVENT, localApi } from '../projects/api'

const author = { id: 'alice', name: 'Alice', email: 'alice@example.test', emailVerified: true as const, role: 'author' as const }

afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('hides and disables the author surface through session loss while retaining the profile draft', async () => {
  history.replaceState(null, '', '/community/authoring')
  const me = vi.spyOn(localApi, 'me').mockResolvedValue(author)
  vi.spyOn(CommunityApi.prototype, 'profile').mockResolvedValue({ id: author.id, displayName: 'Paper author', bio: 'Saved bio', revision: 1 })
  vi.spyOn(CommunityApi.prototype, 'own').mockResolvedValue({ items: [], nextCursor: null })
  const { container } = render(<CommunityApp />)
  const bio = await screen.findByLabelText('About your stages') as HTMLTextAreaElement
  fireEvent.change(bio, { target: { value: 'Unsubmitted bio draft' } })
  me.mockRejectedValueOnce(new Error('offline'))
  act(() => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
  await waitFor(() => expect(container.querySelector('.community-private-surface')).toHaveAttribute('hidden'))
  expect(container.querySelector('textarea')).toHaveValue('Unsubmitted bio draft')
  me.mockResolvedValue(author)
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await waitFor(() => expect(container.querySelector('.community-private-surface')).not.toHaveAttribute('hidden'))
  expect(screen.getByLabelText('About your stages')).toHaveValue('Unsubmitted bio draft')
})


it('refreshes the account and author portrait on focus without discarding an unsaved profile', async () => {
  history.replaceState(null, '', '/community/authoring')
  const me = vi.spyOn(localApi, 'me').mockResolvedValue({ ...author, avatarId: 'app-icon' })
  vi.spyOn(CommunityApi.prototype, 'profile').mockResolvedValue({ id: author.id, displayName: 'Paper author', bio: 'Saved bio', revision: 1, avatarId: 'app-icon' })
  vi.spyOn(CommunityApi.prototype, 'own').mockResolvedValue({ items: [], nextCursor: null })
  const { container } = render(<CommunityApp />)
  const bio = await screen.findByLabelText('About your stages')
  fireEvent.change(bio, { target: { value: 'Keep my unsaved biography' } })
  me.mockResolvedValue({ ...author, avatarId: '54-home' })
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await waitFor(() => expect(container.querySelector('.site-account img')).toHaveAttribute('src', '/avatars/v1/54-home.webp'))
  expect(container.querySelector('.community-profile img')).toHaveAttribute('src', '/avatars/v1/54-home.webp')
  expect(bio).toHaveValue('Keep my unsaved biography')
})
