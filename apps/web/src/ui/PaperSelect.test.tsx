import { useState } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PaperSelect } from './PaperSelect'
import { selectPaperOption } from '../test/paper-select'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
function Field({ disabled = false }: { disabled?: boolean }) {
  const [value, setValue] = useState('paper')
  return <label>Theme<PaperSelect aria-label="Theme" value={value} disabled={disabled} onChange={event => setValue(event.target.value)}>
    <option value="legacy" hidden disabled>Legacy</option><option value="paper">Paper theatre</option><option value="blocked" disabled>Unavailable</option><option value="alpine">Alpine gouache</option><option value="cave">Glowworm gouache</option>
  </PaperSelect></label>
}
it('uses a paper popup, commits a pointer choice once, and retains focus inside an implicit label', () => {
  render(<Field />)
  const control = screen.getByRole('combobox', { name: 'Theme' })
  expect(document.querySelector('select')).toBeNull()
  selectPaperOption(control, 'alpine')
  expect(control).toHaveTextContent('Alpine gouache')
  expect(control).toHaveAttribute('aria-expanded', 'false')
  expect(control).toHaveFocus()
})
it('supports arrows, Home, End, typeahead and Enter, skipping hidden or disabled choices', () => {
  render(<Field />)
  const control = screen.getByRole('combobox')
  fireEvent.keyDown(control, { key: 'ArrowDown' })
  fireEvent.keyDown(control, { key: 'ArrowDown' })
  fireEvent.keyDown(control, { key: 'Enter' })
  expect(control).toHaveValue('alpine')
  fireEvent.keyDown(control, { key: ' ' })
  fireEvent.keyDown(control, { key: 'Home' })
  fireEvent.keyDown(control, { key: 'Enter' })
  expect(control).toHaveValue('paper')
  fireEvent.keyDown(control, { key: 'g' })
  fireEvent.keyDown(control, { key: 'Enter' })
  expect(control).toHaveValue('cave')
  fireEvent.keyDown(control, { key: 'ArrowUp' })
  fireEvent.keyDown(control, { key: 'End' })
  expect(control.getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: 'Glowworm gouache' }).id)
})
it('keeps its popup in the owning modal and consumes Escape before the modal closes', () => {
  const closeModal = vi.fn()
  render(<section role="dialog" onKeyDown={closeModal}><Field /></section>)
  const control = screen.getByRole('combobox')
  fireEvent.click(control)
  expect(within(screen.getByRole('dialog')).getByRole('listbox')).toBeInTheDocument()
  fireEvent.keyDown(control, { key: 'Escape' })
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(closeModal).not.toHaveBeenCalled()
  expect(control).toHaveFocus()
})
it('dismisses on outside pointer or Tab without changing the value', () => {
  render(<><Field /><button>Next</button></>)
  const control = screen.getByRole('combobox')
  fireEvent.click(control); fireEvent.pointerDown(screen.getByRole('button', { name: 'Next' }))
  expect(control).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(control); fireEvent.keyDown(control, { key: 'Tab' })
  expect(control).toHaveAttribute('aria-expanded', 'false')
  expect(control).toHaveValue('paper')
})
it('autofocuses a new field and lets a second Escape reach the owning picker', () => {
  const cancelPicker = vi.fn()
  render(<section onKeyDown={event => { if (event.key === 'Escape') cancelPicker() }}>
    <PaperSelect autoFocus aria-label="Destination" value="" onChange={() => {}}><option value="">Choose an object</option><option value="gate">Gate</option></PaperSelect>
  </section>)
  const control = screen.getByRole('combobox')
  expect(control).toHaveFocus()
  fireEvent.keyDown(control, { key: 'ArrowDown' })
  fireEvent.keyDown(control, { key: 'Escape' })
  expect(cancelPicker).not.toHaveBeenCalled()
  expect(control).toHaveFocus()
  fireEvent.keyDown(control, { key: 'Escape' })
  expect(cancelPicker).toHaveBeenCalledOnce()
})
it('honours disabled fieldsets, including a fieldset disabled while a popup is open', () => {
  const view = render(<fieldset><Field /></fieldset>)
  const control = screen.getByRole('combobox')
  fireEvent.click(control)
  view.rerender(<fieldset disabled><Field /></fieldset>)
  fireEvent.click(screen.getByRole('option', { name: 'Alpine gouache' }))
  expect(control).toHaveValue('paper')
  fireEvent.keyDown(control, { key: 'Escape' })
  fireEvent.click(control)
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
})
