import { render } from '../test/router'
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { SiteHeader } from './SiteHeader'
import type { Account } from '../projects/api'

const account: Account = { id: 'author', name: 'Paper author', username: 'paper-author', email: null, emailVerified: false, role: 'author' }
afterEach(cleanup)

it('keeps public navigation available without exposing author or moderator links', () => {
  render(<SiteHeader active="learn" />)
  const primary = screen.getByRole('navigation', { name: 'Main navigation' })
  expect(within(primary).getByRole('link', { name: 'My stages' })).toHaveAttribute('href', '/projects')
  expect(within(primary).getByRole('link', { name: 'Community' })).toHaveAttribute('href', '/community')
  expect(within(primary).getByRole('link', { name: 'Learn' })).toHaveAttribute('aria-current', 'page')
  expect(screen.queryByRole('navigation', { name: 'Author navigation' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Account settings' })).not.toBeInTheDocument()
})

it('keeps author links permission-aware and marks the current section', () => {
  const view = render(<SiteHeader active="account" account={account} secondaryActive="authoring" />)
  expect(screen.getByRole('link', { name: 'Account settings' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Author’s desk' })).toHaveAttribute('aria-current', 'page')
  expect(screen.queryByRole('link', { name: 'Review table' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Content reports' })).not.toBeInTheDocument()
  view.rerender(<SiteHeader active="community" account={{ ...account, role: 'admin' }} secondaryActive="moderation" />)
  expect(screen.getByRole('link', { name: 'Review table' })).toHaveAttribute('aria-current', 'page')
})

it('keeps forum and map rankings visible to guests within the shared community header', () => {
  const view = render(<SiteHeader active="community" secondaryActive="forum" />)
  const community = screen.getByRole('navigation', { name: 'Community navigation' })
  expect(within(community).getByRole('link', { name: 'Game forum' })).toHaveAttribute('href', '/community/forum')
  expect(within(community).getByRole('link', { name: 'Game forum' })).toHaveAttribute('aria-current', 'page')
  expect(within(community).getByRole('link', { name: 'Map rankings' })).toHaveAttribute('href', '/community/rankings')
  expect(screen.getByRole('link', { name: 'Wanderfold · Workshop' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('link', { name: 'Content reports' })).not.toBeInTheDocument()
  view.rerender(<SiteHeader active="community" secondaryActive="rankings" />)
  expect(screen.getByRole('link', { name: 'Map rankings' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Game forum' })).not.toHaveAttribute('aria-current')
})

it('keeps content moderation restricted to administrators and marks its own section', () => {
  render(<SiteHeader active="community" account={{ ...account, role: 'admin' }} secondaryActive="content-moderation" signingOut onSignOut={() => {}} />)
  expect(screen.getByRole('link', { name: 'Content reports' })).toHaveAttribute('href', '/community/moderation/content')
  expect(screen.getByRole('link', { name: 'Content reports' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Review table' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('button', { name: 'Signing out…' })).toBeDisabled()
})


it('shows the default circular portrait and follows updated account identity', () => {
  const view = render(<SiteHeader active="account" account={account} />)
  const portrait = screen.getByText('Paper author').closest('.avatar-name')!.querySelector('img')!
  expect(portrait).toHaveAttribute('src', '/avatars/v1/app-icon.webp')
  expect(portrait).toHaveClass('user-avatar')
  expect(portrait).toHaveAttribute('alt', '')
  view.rerender(<SiteHeader active="account" account={{ ...account, avatarId: '54-home' }} />)
  expect(portrait).toHaveAttribute('src', '/avatars/v1/54-home.webp')
})
