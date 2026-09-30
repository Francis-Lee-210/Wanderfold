import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import PlaytestDialog from '../desktop-playtest/PlaytestDialog'
import { loadDesktopRuntime } from '../desktop-playtest/runtime'
import { starterSheet } from '../editor/view/browser-draft'
import type { DesktopCommand, DesktopState } from '../desktop-playtest/types'

vi.mock('../desktop-playtest/runtime', () => ({ loadDesktopRuntime: vi.fn() }))
vi.mock('../desktop-playtest/renderer', () => ({ renderDesktopPlaytest: vi.fn() }))
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')
let current: DesktopState
let invoke: Mock<(command: DesktopCommand) => DesktopState>
beforeEach(() => {
  current = { phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120, elapsedSeconds: 0, attempts: 1, deaths: 0, player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [{ source: 'tiltX', enabled: true, value: 700 }] }
  invoke = vi.fn((command: DesktopCommand) => {
    if (command.type === 'pause') current = { ...current, paused: command.paused }
    if (command.type === 'input') current = { ...current, inputs: current.inputs.map(input => input.source === command.source ? { ...input, enabled: command.enabled ?? input.enabled } : input) }
    return current
  })
  vi.mocked(loadDesktopRuntime).mockResolvedValue(() => ({ invoke }))
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false } })
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ setTransform: vi.fn() } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals()
  if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShow); else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose); else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})
describe('guide inside the desktop modal', () => {
  it('pauses and releases input, keeps one modal and same canvas, then requires Resume after Escape closes help', async () => {
    await act(async () => { render(<PlaytestDialog document={starterSheet()} onClose={vi.fn()} />) })
    const dialog = screen.getByRole('dialog'); const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    fireEvent.keyDown(canvas, { code: 'KeyD', key: 'd' }); fireEvent.keyDown(canvas, { code: 'Space', key: ' ' })
    const trigger = within(dialog).getByRole('button', { name: 'Help: desktop playtest' }); trigger.focus(); fireEvent.click(trigger)
    const guide = screen.getByRole('complementary', { name: 'Contextual guide' })
    expect(screen.getAllByRole('dialog')).toHaveLength(1); expect(dialog).toContainElement(guide)
    expect(within(guide).getByRole('heading', { name: 'Play here and test on a phone' })).toBeInTheDocument()
    expect(current.paused).toBe(true); expect(invoke).toHaveBeenCalledWith({ type: 'input', source: 'tiltX', enabled: false })
    expect(within(dialog).getByRole('button', { name: 'Resume' })).toBeDisabled()
    fireEvent.keyDown(guide, { key: 'Escape' })
    expect(screen.queryByRole('complementary', { name: 'Contextual guide' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus(); expect(current.paused).toBe(true)
    expect(screen.getByLabelText('Playable level. A or D to move, Space to jump.')).toBe(canvas)
    expect(invoke.mock.calls.some(([command]) => command.type === 'pause' && !command.paused)).toBe(false)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Resume' }))
    expect(current.paused).toBe(false); expect(canvas).toHaveFocus()
  })
})
