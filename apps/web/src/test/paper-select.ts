import { fireEvent, within } from '@testing-library/react'

export function openPaperSelect(control: HTMLElement) {
  if (control.getAttribute('aria-expanded') !== 'true') fireEvent.click(control)
  const popup = document.getElementById(control.getAttribute('aria-controls') ?? '')
  if (!popup) throw new Error('Paper select did not open')
  return popup
}
export function selectPaperOption(control: HTMLElement, value: string) {
  const option = within(openPaperSelect(control)).getAllByRole('option').find(item => item.dataset.value === value)
  if (!option) throw new Error(`No paper option: ${value}`)
  fireEvent.click(option)
}
export function paperOptionLabels(control: HTMLElement) {
  const labels = within(openPaperSelect(control)).getAllByRole('option').map(item => item.firstElementChild?.textContent)
  fireEvent.keyDown(control, { key: 'Escape' })
  return labels
}
