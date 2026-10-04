import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TransportControls } from './TransportControls'
import type { RiddenTransport } from './types'

const elevator: RiddenTransport = { id: 'elevator', kind: 'tiltElevator', source: 'tiltY', docked: true, departureReady: true, reboardRequired: false, enabled: true, value: 0 }
beforeEach(() => {
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLButtonElement.prototype.setPointerCapture = vi.fn()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('sends held live tilt, returns to neutral on release, and clears on lost focus', () => {
  const send = vi.fn()
  render(<TransportControls transport={elevator} disabled={false} send={send} />)
  const left = screen.getByRole('button', { name: /Tilt back/ })
  fireEvent.pointerDown(left, { pointerId: 3, button: 0 })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'elevator', value: -700 })
  fireEvent.pointerUp(left, { pointerId: 3 })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'elevator', value: 0 })
  const right = screen.getByRole('button', { name: /Tilt forward/ })
  fireEvent.keyDown(right, { code: 'Enter' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'elevator', value: 700 })
  fireEvent.keyUp(right, { code: 'Enter' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'elevator', value: 0 })
  fireEvent.pointerDown(right, { pointerId: 4, button: 0 }); fireEvent.pointerCancel(right, { pointerId: 4 })
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: false, value: 0 })
  fireEvent.keyDown(right, { code: 'Enter' })
  fireEvent.blur(right)
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: false, value: 0 })
})

it.each(['stopped', 'paused'] as const)('does not re-enable aboard input on late key release after it is %s', reason => {
  const send = vi.fn()
  const { rerender } = render(<TransportControls transport={elevator} disabled={false} send={send} />)
  const right = screen.getByRole('button', { name: /Tilt forward/ })
  fireEvent.keyDown(right, { code: 'Enter' })
  rerender(<TransportControls transport={{ ...elevator, enabled: false }} disabled={reason === 'paused'} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent('Input stopped.')
  send.mockClear()
  fireEvent.keyUp(right, { code: 'Enter' })
  fireEvent.blur(right)
  expect(send).not.toHaveBeenCalled()
})

it('disables a held source when its aboard controls unmount', () => {
  const send = vi.fn()
  const { unmount } = render(<TransportControls transport={elevator} disabled={false} send={send} />)
  fireEvent.pointerDown(screen.getByRole('button', { name: /Tilt forward/ }), { pointerId: 8, button: 0 })
  unmount()
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: false, value: 0 })
})

it('describes an enabled neutral vehicle between docks without asking to release an already centred input', () => {
  render(<TransportControls transport={{ ...elevator, docked: false }} disabled={false} send={vi.fn()} />)
  expect(screen.getByRole('status')).toHaveTextContent('Neutral. Hold a direction to continue along the route.')
})

it('makes elevator world direction and reboarding requirements explicit', () => {
  const send = vi.fn()
  const { rerender } = render(<TransportControls transport={{ ...elevator, reboardRequired: true, departureReady: false }} disabled={false} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent(/Step onto the shore, then board again/)
  rerender(<TransportControls transport={{ ...elevator, id: 'lift', kind: 'tiltElevator', source: 'tiltY', departureReady: false }} disabled={false} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent(/Neutral briefly/)
  fireEvent.keyDown(screen.getByRole('button', { name: /Tilt forward/ }), { code: 'Space' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'lift', value: 700 })
  rerender(<TransportControls transport={{ ...elevator, kind: 'tiltElevator', source: 'tiltY' }} disabled={true} send={send} />)
  expect(screen.getByRole('button', { name: /Tilt back/ })).toBeDisabled()
})

it('does not mount transport controls for a retired kind still readable by the shared protocol', () => {
  const send = vi.fn()
  const { container } = render(<TransportControls transport={{ ...elevator, kind: 'ferryPlatform', source: 'tiltX' }} disabled={false} send={send} />)
  expect(container.querySelector('fieldset')).toBeNull()
  expect(send).not.toHaveBeenCalled()
})
