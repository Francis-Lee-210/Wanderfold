import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { Workshop } from './Workshop'
import { RecoveryStore } from './core/recovery'
import { BrowserDraft, blankSheet } from './view/browser-draft'

vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: () => null }))
vi.mock('./view/MapCanvas', () => ({ MapCanvas: () => null }))
beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

function open() {
  const values = new Map<string, string>()
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } }
  const draft = new BrowserDraft(new RecoveryStore(storage, 'test', 'palette'), async action => action(), { document: blankSheet(), baseRevision: null })
  render(<Workshop draft={draft} />)
}

it('starts with compact theme information while keeping search and categories outside material scrolling', () => {
  open()
  expect(screen.getByRole('button', { name: /^Theme and scene/ })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByLabelText('Theme')).not.toBeVisible()
  const search = screen.getByRole('searchbox', { name: 'Search palette' })
  expect(search.closest('.palette-controls')).not.toBeNull()
  expect(search.closest('.palette-scroll')).toBeNull()
  expect(screen.getByRole('tablist', { name: 'Palette categories' }).closest('.palette-controls')).not.toBeNull()
  fireEvent.change(search, { target: { value: 'Folded wind' } })
  const results = within(screen.getByRole('tabpanel', { name: 'Search results' }))
  expect(results.getByRole('button', { name: /^Folded wind/ })).toBeInTheDocument()
  expect(results.getByRole('heading', { name: /Moving mechanisms/ })).toBeInTheDocument()
  fireEvent.click(results.getByRole('button', { name: /^Folded wind/ }))
  expect(screen.getByRole('region', { name: 'Before placing component' })).toBeInTheDocument()
})

it('retains category keyboard navigation and search text when expanding and folding theme settings', () => {
  open()
  const building = screen.getByRole('tab', { name: 'Building blocks / decor' })
  building.focus(); fireEvent.keyDown(building, { key: 'ArrowRight' })
  const journey = screen.getByRole('tab', { name: 'Journey' })
  expect(journey).toHaveFocus()
  expect(journey).toHaveAttribute('aria-selected', 'false')
  fireEvent.keyDown(journey, { key: 'Enter' })
  expect(journey).toHaveAttribute('aria-selected', 'true')
  const search = screen.getByRole('searchbox', { name: 'Search palette' })
  fireEvent.change(search, { target: { value: 'wind' } })
  const theme = screen.getByRole('button', { name: /^Theme and scene/ })
  fireEvent.click(theme); expect(screen.getByLabelText('Theme')).toBeVisible()
  fireEvent.click(theme); expect(screen.getByLabelText('Theme')).not.toBeVisible()
  expect(search).toHaveValue('wind')
})
