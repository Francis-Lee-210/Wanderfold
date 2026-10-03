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
  expect(within(primary).getByRole('link', { name: 'My stages' })).toHaveAttribute('href', '/')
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
  view.rerender(<SiteHeader active="community" account={{ ...account, role: 'admin' }} secondaryActive="moderation" />)
  expect(screen.getByRole('link', { name: 'Review table' })).toHaveAttribute('aria-current', 'page')
})
