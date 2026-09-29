import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Dialog } from '../community/ui'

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
