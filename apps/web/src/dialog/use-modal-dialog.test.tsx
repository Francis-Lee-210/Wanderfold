import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { Dialog } from '../community/ui'
import { useModalDialog } from './use-modal-dialog'

afterEach(cleanup)

it('inerts the background, contains Tab and ignores Escape while busy', () => {
  const trigger = document.createElement('button')
  document.body.append(trigger)
  trigger.focus()
  const close = vi.fn()
  const view = render(<Dialog title="Test decision" busy onClose={close}><button>First action</button><button>Last action</button></Dialog>)
  const first = screen.getByRole('button', { name: 'First action' })
  const last = screen.getByRole('button', { name: 'Last action' })
  expect(trigger.inert).toBe(true)
  expect(document.activeElement).toBe(first)
  fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
  expect(document.activeElement).toBe(last)
  fireEvent.keyDown(last, { key: 'Tab' })
  expect(document.activeElement).toBe(first)
  fireEvent.keyDown(first, { key: 'Escape' })
  expect(close).not.toHaveBeenCalled()
  view.rerender(<Dialog title="Test decision" busy={false} onClose={close}><button>First action</button><button>Last action</button></Dialog>)
  fireEvent.keyDown(first, { key: 'Escape' })
  expect(close).toHaveBeenCalledOnce()
  view.unmount()
  expect(trigger.inert).not.toBe(true)
  expect(document.activeElement).toBe(trigger)
  trigger.remove()
})

it('allows an initial heading focus and contains Tab from that static target', () => {
  function HeadingDialog() {
    const heading = useRef<HTMLHeadingElement>(null)
    const modal = useModalDialog(vi.fn(), false, true, undefined, () => heading.current)
    return <section role="dialog" aria-label="Read the decision" {...modal}><h2 ref={heading} tabIndex={-1}>Read the decision</h2><button>First action</button><button>Last action</button></section>
  }
  render(<HeadingDialog />)
  const heading = screen.getByRole('heading', { name: 'Read the decision' })
  expect(heading).toHaveFocus()
  fireEvent.keyDown(heading, { key: 'Tab', shiftKey: true })
  expect(screen.getByRole('button', { name: 'Last action' })).toHaveFocus()
  heading.focus()
  fireEvent.keyDown(heading, { key: 'Tab' })
  expect(screen.getByRole('button', { name: 'First action' })).toHaveFocus()
})

it('moves between a help link and dialog buttons when native Tab skips buttons', () => {
  render(<Dialog title="Version help" busy={false} onClose={vi.fn()}><a href="/learn">Read the guide</a><button disabled>Unavailable action</button><button>Play saved version</button><button>Restore saved version</button></Dialog>)
  const guide = screen.getByRole('link', { name: 'Read the guide' })
  const play = screen.getByRole('button', { name: 'Play saved version' })
  const restore = screen.getByRole('button', { name: 'Restore saved version' })
  guide.focus()
  expect(fireEvent.keyDown(guide, { key: 'Tab' })).toBe(false)
  expect(play).toHaveFocus()
  fireEvent.keyDown(play, { key: 'Tab' })
  expect(restore).toHaveFocus()
  fireEvent.keyDown(restore, { key: 'Tab', shiftKey: true })
  expect(play).toHaveFocus()
  fireEvent.keyDown(play, { key: 'Tab', shiftKey: true })
  expect(guide).toHaveFocus()
})

it('skips hidden and collapsed actions while keeping a disclosure summary reachable', () => {
  render(<Dialog title="Available actions" busy={false} onClose={vi.fn()}><div style={{ display: 'none' }}><button>Hidden action</button></div><button>First action</button><button tabIndex={-1}>Programmatic action</button><button style={{ visibility: 'hidden' }}>Invisible action</button><details><summary>More actions</summary><button>Collapsed action</button></details><button>Last action</button></Dialog>)
  const first = screen.getByRole('button', { name: 'First action' })
  const summary = screen.getByText('More actions')
  const last = screen.getByRole('button', { name: 'Last action' })
  const close = screen.getByRole('button', { name: 'Close Available actions' })
  expect(close).toHaveFocus()
  fireEvent.keyDown(close, { key: 'Tab' })
  expect(first).toHaveFocus()
  fireEvent.keyDown(first, { key: 'Tab' })
  expect(summary).toHaveFocus()
  fireEvent.keyDown(summary, { key: 'Tab' })
  expect(last).toHaveFocus()
  fireEvent.keyDown(last, { key: 'Tab', shiftKey: true })
  expect(summary).toHaveFocus()
  summary.parentElement?.setAttribute('open', '')
  fireEvent.keyDown(summary, { key: 'Tab' })
  expect(screen.getByRole('button', { name: 'Collapsed action' })).toHaveFocus()
})

it('leaves a nested portal’s Tab and Escape to its own modal without reaching the background', () => {
  const close = vi.fn(), backgroundKey = vi.fn()
  function ParentDialog() {
    const [open, setOpen] = useState(false)
    const modal = useModalDialog(close)
    return <section role="dialog" aria-label="Parent decision" {...modal}><button onClick={() => setOpen(true)}>Open player</button>{open && createPortal(<section role="dialog" aria-label="Nested player"><button>Player first</button><button>Player last</button></section>, document.body)}</section>
  }
  render(<div onKeyDown={backgroundKey}><ParentDialog /></div>)
  fireEvent.click(screen.getByRole('button', { name: 'Open player' }))
  const playerLast = screen.getByRole('button', { name: 'Player last' })
  playerLast.focus()
  expect(fireEvent.keyDown(playerLast, { key: 'Tab' })).toBe(true)
  expect(playerLast).toHaveFocus()
  expect(fireEvent.keyDown(playerLast, { key: 'Escape' })).toBe(true)
  expect(close).not.toHaveBeenCalled()
  expect(backgroundKey).not.toHaveBeenCalled()
})
