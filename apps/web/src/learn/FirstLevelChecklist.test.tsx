import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { blankSheet, starterSheet } from '../editor/view/browser-draft'
import { FirstLevelChecklist } from './FirstLevelChecklist'

afterEach(cleanup)

describe('actionable first-level guidance', () => {
  it('opens for a blank map and exposes actual control actions, separately from the full guide', () => {
    const action = vi.fn(); const open = vi.fn()
    render(<FirstLevelChecklist document={blankSheet()} revision={0} onAction={action} onOpen={open} save={{ kind: 'ready', dirty: true, revision: 1 }} />)
    expect(screen.getByRole('status')).toHaveTextContent('Next: Paint ground')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    for (const [name, expected] of [['Choose Earth brush', 'ground'], ['Choose traveller start', 'start'], ['Choose exit light', 'exit'], ['Play this draft', 'playtest'], ['Save this draft', 'save']]) {
      fireEvent.click(screen.getByRole('button', { name }))
      expect(action).toHaveBeenLastCalledWith(expected)
    }
    expect(open).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Read the full first-level guide' }))
    expect(open).toHaveBeenCalledWith('first-level')
  })

  it('keeps an existing map collapsed until reopened and never writes to it', () => {
    const document = starterSheet(); const before = structuredClone(document)
    render(<FirstLevelChecklist document={document} revision={6} onAction={vi.fn()} onOpen={vi.fn()} />)
    expect(screen.queryByRole('heading', { name: 'Create your first level' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Create your first level/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Next: Try the route')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss first level checklist' }))
    fireEvent.click(screen.getByRole('button', { name: /Create your first level/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Next: Try the route')
    expect(document).toEqual(before)
  })

  it('updates document feedback, distinguishes loading, and makes a later edit require another route test', () => {
    const initial = blankSheet(); const document = starterSheet()
    const props = { onAction: vi.fn(), onOpen: vi.fn() }
    const view = render(<FirstLevelChecklist {...props} document={initial} revision={0} />)
    const loaded = { document, revision: 3, status: 'loaded' as const }
    view.rerender(<FirstLevelChecklist {...props} document={document} revision={3} playtest={loaded} />)
    expect(screen.getByText('Preview loaded · exit not reached yet')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Next: Try the route')
    view.rerender(<FirstLevelChecklist {...props} document={document} revision={3} playtest={{ ...loaded, status: 'completed' }} />)
    expect(screen.getByText('Exit reached in this document')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Next: Save draft')
    view.rerender(<FirstLevelChecklist {...props} document={{ ...document, title: 'Updated map' }} revision={4} playtest={{ ...loaded, status: 'completed' }} />)
    expect(screen.getByText('Map changed · try this version')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Next: Try the route')
  })

  it('reports account session checks, pending and failed saves without a success tick', () => {
    const props = { document: blankSheet(), revision: 2, onAction: vi.fn(), onOpen: vi.fn() }
    const view = render(<FirstLevelChecklist {...props} save={{ kind: 'ready', dirty: false, revision: 2, sessionValid: false }} />)
    expect(screen.getByText('Account session needs checking')).toBeInTheDocument()
    expect(screen.queryByText(/Browser copy only/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save this draft' })).toBeDisabled()
    for (const [kind, text] of [['saving', 'Waiting for the server'], ['error', 'Save failed · current draft is not confirmed']] as const) {
      view.rerender(<FirstLevelChecklist {...props} save={{ kind, dirty: false, revision: 2 }} />)
      expect(screen.getByText(text).closest('li')).toHaveAttribute('data-complete', 'false')
    }
    view.rerender(<FirstLevelChecklist {...props} save={{ kind: 'conflict', dirty: true, revision: 2 }} />)
    expect(screen.getByRole('button', { name: 'Save this draft' })).toBeDisabled()
    view.rerender(<FirstLevelChecklist {...props} save={{ kind: 'ready', dirty: false, revision: 3 }} />)
    expect(screen.getByText('Current draft saved · revision 3').closest('li')).toHaveAttribute('data-complete', 'true')
    view.rerender(<FirstLevelChecklist {...props} save={{ kind: 'ready', dirty: true, revision: 3 }} />)
    expect(screen.getByText('Current edits are not saved to your account').closest('li')).toHaveAttribute('data-complete', 'false')
  })

  it('offers a separate explicit undoable teaching example without auto-loading it', () => {
    const insert = vi.fn()
    render(<FirstLevelChecklist document={blankSheet()} revision={0} onAction={vi.fn()} onOpen={vi.fn()} onInsertExample={insert} />)
    expect(insert).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Then try one mechanism: Tilt rail'))
    expect(screen.getByText(/Undo returns to your map/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open Tilt rail example · undoable' }))
    expect(insert).toHaveBeenCalledOnce()
  })
})
