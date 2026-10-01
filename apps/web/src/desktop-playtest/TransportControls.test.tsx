import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TransportControls } from './TransportControls'
import type { RiddenTransport } from './types'

const ferry: RiddenTransport = { id: 'ferry', kind: 'ferryPlatform', source: 'tiltX', docked: true, departureReady: true, reboardRequired: false, enabled: true, value: 0 }
beforeEach(() => {
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLButtonElement.prototype.setPointerCapture = vi.fn()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('sends held live tilt, returns to neutral on release, and clears on lost focus', () => {
  const send = vi.fn()
  render(<TransportControls transport={ferry} disabled={false} send={send} />)
  const left = screen.getByRole('button', { name: /Tilt left/ })
  fireEvent.pointerDown(left, { pointerId: 3, button: 0 })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'ferry', value: -700 })
  fireEvent.pointerUp(left, { pointerId: 3 })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'ferry', value: 0 })
  const right = screen.getByRole('button', { name: /Tilt right/ })
  fireEvent.keyDown(right, { code: 'Enter' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'ferry', value: 700 })
  fireEvent.keyUp(right, { code: 'Enter' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'ferry', value: 0 })
  fireEvent.pointerDown(right, { pointerId: 4, button: 0 }); fireEvent.pointerCancel(right, { pointerId: 4 })
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
  fireEvent.keyDown(right, { code: 'Enter' })
  fireEvent.blur(right)
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
})

it.each(['stopped', 'paused'] as const)('does not re-enable aboard input on late key release after it is %s', reason => {
  const send = vi.fn()
  const { rerender } = render(<TransportControls transport={ferry} disabled={false} send={send} />)
  const right = screen.getByRole('button', { name: /Tilt right/ })
  fireEvent.keyDown(right, { code: 'Enter' })
  rerender(<TransportControls transport={{ ...ferry, enabled: false }} disabled={reason === 'paused'} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent('Input stopped.')
  send.mockClear()
  fireEvent.keyUp(right, { code: 'Enter' })
  fireEvent.blur(right)
  expect(send).not.toHaveBeenCalled()
})

it('disables a held source when its aboard controls unmount', () => {
  const send = vi.fn()
  const { unmount } = render(<TransportControls transport={ferry} disabled={false} send={send} />)
  fireEvent.pointerDown(screen.getByRole('button', { name: /Tilt right/ }), { pointerId: 8, button: 0 })
  unmount()
  expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
})

it('describes an enabled neutral vehicle between docks without asking to release an already centred input', () => {
  render(<TransportControls transport={{ ...ferry, docked: false }} disabled={false} send={vi.fn()} />)
  expect(screen.getByRole('status')).toHaveTextContent('Neutral. Hold a direction to continue along the route.')
})

it('makes elevator world direction and ferry reboarding requirements explicit', () => {
  const send = vi.fn()
  const { rerender } = render(<TransportControls transport={{ ...ferry, reboardRequired: true, departureReady: false }} disabled={false} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent(/Step onto the shore, then board again/)
  rerender(<TransportControls transport={{ ...ferry, id: 'lift', kind: 'tiltElevator', source: 'tiltY', departureReady: false }} disabled={false} send={send} />)
  expect(screen.getByRole('status')).toHaveTextContent(/Neutral briefly/)
  fireEvent.keyDown(screen.getByRole('button', { name: /Tilt forward/ }), { code: 'Space' })
  expect(send).toHaveBeenLastCalledWith({ type: 'transport', id: 'lift', value: 700 })
  rerender(<TransportControls transport={{ ...ferry, kind: 'tiltElevator', source: 'tiltY' }} disabled={true} send={send} />)
  expect(screen.getByRole('button', { name: /Tilt back/ })).toBeDisabled()
})
