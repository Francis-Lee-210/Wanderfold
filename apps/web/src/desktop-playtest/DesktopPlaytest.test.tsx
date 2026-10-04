import { render } from '../test/router'
import { createRef } from 'react'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { Workshop } from '../editor/Workshop'
import { BrowserDraft, starterSheet } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'
import { DesktopPlaytest } from './index'
import { loadDesktopRuntime } from './runtime'
import PlaytestDialog from './PlaytestDialog'
import { createLevelV2 } from '@journalocracy/contracts'
import { renderDesktopPlaytest } from './renderer'
import type { DesktopCommand, DesktopState, RuntimeFactory } from './types'

vi.mock('./runtime', () => ({ loadDesktopRuntime: vi.fn() }))
vi.mock('./renderer', () => ({ renderDesktopPlaytest: vi.fn() }))

it('blocks a direct Paper player before loading runtime or mounting its canvas', () => {
  render(<PlaytestDialog document={createLevelV2('Mobile-only stage')} onClose={() => {}} />)
  expect(screen.getByRole('alert')).toHaveTextContent('This theme is available only on Mobile.')
  expect(loadDesktopRuntime).not.toHaveBeenCalled()
  expect(screen.queryByLabelText(/^Playable level/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Retry loading' })).not.toBeInTheDocument()
})

const frames = new Map<number, FrameRequestCallback>()
let nextFrame = 1
const dialogMethods = ['showModal', 'close'].map(name => ({ name, descriptor: Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name) }))

function initialState(): DesktopState {
  return {
    phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120,
    elapsedSeconds: 0, attempts: 1, deaths: 0,
    player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true },
    checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
  }
}

function runtime(initial: Partial<DesktopState> = {}) {
  let state = { ...initialState(), ...initial }
  const invoke = vi.fn((command: DesktopCommand): DesktopState => {
    if (command.type === 'pause') state = { ...state, paused: command.paused }
    if (command.type === 'restart') state = { ...initialState(), attempts: state.attempts + 1 }
    if (command.type === 'advance') state = { ...state, tick: state.tick + command.steps }
    return state
  })
  return { invoke, setState: (next: Partial<DesktopState>) => { state = { ...state, ...next } } }
}

function openWorkshop() {
  const storage = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'desktop-test', 'workshop')
  const draft = new BrowserDraft(store, async action => action())
  render(<Workshop draft={draft} />)
  return { model: draft.model, draft }
}

async function launch() {
  const standalone = screen.queryByRole('button', { name: 'Play here' })
  if (standalone) await act(async () => fireEvent.click(standalone))
  else {
    const summary = screen.getByText('Play', { selector: 'summary' })
    if (!summary.closest('details')?.open) fireEvent.click(summary)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'On this computer' })))
  }
}

function frame(at: number) {
  const pending = [...frames.values()]
  frames.clear()
  act(() => { for (const callback of pending) callback(at) })
}

beforeEach(() => {
  vi.useFakeTimers()
  frames.clear(); nextFrame = 1
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => { const id = nextFrame++; frames.set(id, callback); return id }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => { frames.delete(id) }))
  // jsdom has no modal top layer or Canvas. Keep the real keyboard/session
  // wiring, and replace only platform APIs and the separate visual renderer.
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: vi.fn(function (this: HTMLDialogElement) { this.open = true }) })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: vi.fn(function (this: HTMLDialogElement) { this.open = false }) })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return this.getAttribute('aria-label')?.startsWith('Playable level') ? { setTransform: vi.fn() } as unknown as CanvasRenderingContext2D : null
  })
  vi.mocked(loadDesktopRuntime).mockReset()
  vi.mocked(loadDesktopRuntime).mockResolvedValue(() => runtime())
})
afterEach(() => {
  cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers()
  for (const { name, descriptor } of dialogMethods) {
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor)
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name)
  }
})

describe('desktop playtest workshop integration', () => {
  it('seeds the Workshop selection and returns focus to its closed Play summary', async () => {
    const { model } = openWorkshop()
    let id = ''
    act(() => { id = model.place('resonanceSwitch', { x: 8, y: 12 }); model.select([id]) })
    const before = model.getSnapshot()
    const summary = screen.getByText('Play', { selector: 'summary' })
    await launch()
    expect(screen.getByRole('combobox', { name: 'Focus mechanism' })).toHaveValue(id)
    expect(summary.closest('details')?.open).toBe(false)
    expect(screen.getByRole('button', { name: 'Send Gentle motion pulse' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(summary).toHaveFocus()
    expect(model.getSnapshot()).toBe(before)
  })

  it('launches from a Play menu, captures selected focus and returns to the menu summary', async () => {
    const draft = new BrowserDraft(null, null), model = draft.model
    const id = model.place('resonanceSwitch', { x: 8, y: 12 })
    const summary = createRef<HTMLElement>()
    const onLaunch = vi.fn(() => { const menu = summary.current?.closest('details'); if (menu) menu.open = false })
    render(<details open><summary ref={summary}>Play</summary><DesktopPlaytest launcherLabel="On this computer" onLaunch={onLaunch} returnFocusRef={summary} readDocument={() => model.getSnapshot().document} readFocusedEntityId={() => id} /></details>)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'On this computer' })))
    expect(onLaunch).toHaveBeenCalledOnce()
    expect(summary.current?.closest('details')?.open).toBe(false)
    expect(screen.getByRole('combobox', { name: 'Focus mechanism' })).toHaveValue(id)
    expect(screen.getByRole('button', { name: 'Send Gentle motion pulse' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(summary.current).toHaveFocus()
  })

  it('keeps the Play menu open when the draft cannot launch', async () => {
    const onLaunch = vi.fn()
    render(<DesktopPlaytest readDocument={() => ({ ...starterSheet(), entities: [] })} launcherLabel="On this computer" onLaunch={onLaunch} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'On this computer' })))
    expect(onLaunch).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(loadDesktopRuntime).not.toHaveBeenCalled()
  })

  it('returns focus to the launcher after a pointer click that does not focus buttons', async () => {
    render(<><button>Previous control</button><DesktopPlaytest readDocument={starterSheet} sourceLabel="Saved Version" /></>)
    const previous = screen.getByRole('button', { name: 'Previous control' })
    const launcher = screen.getByRole('button', { name: 'Play here' })
    act(() => previous.focus())
    // WebKit pointer clicks do not focus buttons. fireEvent preserves that
    // platform behavior so the launcher must establish the return target.
    await launch()
    expect(screen.getByRole('dialog', { name: 'The first fold' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(launcher).toHaveFocus()
    expect(previous).not.toHaveFocus()
  })

  it('lets movement-only stages use the full scene without an empty sensor column', async () => {
    const engine = runtime()
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => engine)
    render(<DesktopPlaytest readDocument={starterSheet} sourceLabel="Saved Version" />)
    await launch()
    expect(screen.getByText('Desktop playtest · Saved Version')).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: 'Sensor controls' })).not.toBeInTheDocument()
    expect(screen.getByText(/This stage has no sensor controls/)).toBeInTheDocument()
    expect(screen.queryByText(/E focuses sensor controls/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('status')).toHaveTextContent('Paused')
    fireEvent.click(screen.getByRole('button', { name: 'Resume from pause' }))
    expect(engine.invoke).toHaveBeenLastCalledWith({ type: 'pause', paused: false })
    expect(screen.getByLabelText('Playable level. A or D to move, Space to jump.')).toHaveFocus()
  })
  it('offers one live author panel and keeps optional paused previews separate from the E shortcut', async () => {
    const { model } = openWorkshop()
    let id = ''
    act(() => { id = model.place('rhythmLock', { x: 6, y: 10 }) })
    const player = runtime({ nearbyStations: [id], inputs: [{ source: 'audioPulse', enabled: true, value: 0 }] })
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => player)
    await launch()
    const panel = screen.getByRole('complementary', { name: 'Sensor controls' })
    expect(within(panel).getByText('Marked shore reached')).toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: /^Open / })).not.toBeInTheDocument()
    const advanced = within(panel).getByText('Advanced tools').closest('details')!
    expect(advanced.open).toBe(false)
    const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    fireEvent.keyDown(canvas, { key: 'e', code: 'KeyE' })
    expect(panel).toHaveFocus()
    expect(player.invoke.mock.calls.some(([command]) => command.type === 'station')).toBe(false)
    fireEvent.click(within(panel).getByRole('button', { name: 'Stop all sensor input' }))
    expect(player.invoke).toHaveBeenCalledWith({ type: 'input', source: 'audioPulse', enabled: false })
    fireEvent.click(within(panel).getByText('Advanced tools'))
    expect(advanced.open).toBe(true)
    fireEvent.click(within(panel).getByRole('button', { name: 'Inspect Rhythm lock (6, 10)' }))
    expect(player.invoke).toHaveBeenCalledWith({ type: 'station', id })
  })

  it('shows aboard live controls without presenting a vehicle as a sensor station', async () => {
    const { model } = openWorkshop()
    let id = ''
    act(() => { id = model.place('tiltElevator', { x: 6, y: 10 }) })
    act(() => { const document = model.getSnapshot().document; model.replace({ ...document, entities: document.entities.map(entity => entity.id === id ? { ...entity, definitionVersion: 1, activation: { x: 6, y: 8, width: 3, height: 2 } } : entity) }) })
    const player = runtime({ riddenTransport: { id, kind: 'tiltElevator', source: 'tiltY', docked: true, departureReady: false, reboardRequired: false, enabled: true, value: 0 } })
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => player)
    await launch()
    expect(screen.getByRole('group', { name: 'Aboard the elevator' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open Tilt elevator' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Enable Forward/back tilt')).not.toBeInTheDocument()
    const direction = screen.getByRole('button', { name: /Tilt forward/ })
    fireEvent.keyDown(direction, { code: 'Enter' }); fireEvent.keyUp(direction, { code: 'Enter' })
    expect(player.invoke).toHaveBeenCalledWith({ type: 'transport', id, value: 700 })
    expect(player.invoke).toHaveBeenCalledWith({ type: 'transport', id, value: 0 })
    fireEvent(window, new Event('blur'))
    expect(player.invoke).toHaveBeenLastCalledWith({ type: 'pause', paused: true })
    expect(screen.getByRole('button', { name: /Tilt forward/ })).toBeDisabled()
  })

  it('keeps automatic elevator controls live while the traveller jumps inside the moving area', async () => {
    const { model } = openWorkshop()
    let id = ''
    act(() => { id = model.place('tiltElevator', { x: 6, y: 10 }) })
    const ferry = { id, kind: 'tiltElevator' as const, source: 'tiltY' as const, docked: false, departureReady: true, reboardRequired: false, enabled: true, value: 700 }
    const player = runtime({ controlledTransport: ferry, eligibleMovingIds: [id], needsFreshInputIds: [], inputs: [{ source: 'tiltY', enabled: true, value: 700 }], player: { x: 220, y: 230, velocityX: 0, velocityY: -100, grounded: false } })
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => player)
    await launch()
    expect(screen.queryByRole('group', { name: 'Aboard the elevator' })).not.toBeInTheDocument()
    const channel = screen.getByRole('group', { name: 'Forward/back tilt' })
    const right = within(channel).getByRole('button', { name: /Tilt forward/ })
    expect(right).toBeEnabled()
    fireEvent.keyDown(right, { code: 'Enter' })
    expect(player.invoke).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: true, value: 700 })
    expect(screen.getByText('Marked shore reached')).toBeInTheDocument()
    fireEvent.keyUp(right, { code: 'Enter' })
    expect(player.invoke).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: true, value: 0 })
  })

  it('keeps held movement while sensor buttons consume their own Space without jumping or pausing', async () => {
    const { model } = openWorkshop()
    act(() => { model.place('railPlatform', { x: 6, y: 10 }) })
    const player = runtime({ inputs: [{ source: 'tiltX', enabled: false, value: 0 }] })
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => player)
    await launch()
    fireEvent.click(screen.getByRole('button', { name: /Left\/right tilt.*Elsewhere/ }))
    const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    frame(1000)
    fireEvent.keyDown(canvas, { key: 'd', code: 'KeyD' })
    const direction = screen.getByRole('button', { name: /Tilt right/ })
    act(() => direction.focus())
    fireEvent.keyDown(direction, { key: ' ', code: 'Space' })
    frame(1010)
    expect(player.invoke).toHaveBeenCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 700 })
    const advances = player.invoke.mock.calls.map(([command]) => command).filter(command => command.type === 'advance')
    expect(advances[0]).toMatchObject({ movement: { horizontal: 1, jumpPressed: false, jumpHeld: false } })
    fireEvent.keyUp(direction, { key: ' ', code: 'Space' })
    expect(player.invoke).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 0 })
    expect(player.invoke.mock.calls.some(([command]) => command.type === 'station' || command.type === 'pause')).toBe(false)
  })
  it('rejects an incomplete sheet before loading a runtime and leaves the draft intact', async () => {
    const { model } = openWorkshop()

    fireEvent.click(screen.getByRole('button', { name: 'New sheet' }))
    const before = model.getSnapshot()
    await launch()
    expect(screen.getByRole('alert')).toHaveTextContent(/spawn|goal/i)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(loadDesktopRuntime).not.toHaveBeenCalled()
    expect(model.getSnapshot()).toBe(before)
  })

  it('commits the focused editor title on launch and takes a fresh draft when reopened', async () => {
    const create = vi.fn<RuntimeFactory>(() => runtime())
    vi.mocked(loadDesktopRuntime).mockResolvedValue(create)
    const { model } = openWorkshop()
    const title = screen.getByRole('textbox', { name: 'Level title' })
    act(() => title.focus())
    fireEvent.change(title, { target: { value: 'The latest unsaved title' } })
    expect(model.getSnapshot().document.title).toBe('The first fold')
    await launch()
    expect(screen.getByRole('dialog', { name: 'The latest unsaved title' })).toBeInTheDocument()
    expect(create.mock.calls[0][0].title).toBe('The latest unsaved title')
    const opened = create.mock.calls[0][0]
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    const nextTitle = screen.getByRole('textbox', { name: 'Level title' })
    act(() => nextTitle.focus())
    fireEvent.change(nextTitle, { target: { value: 'Revised after playing' } })
    await launch()
    expect(create).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[1][0].title).toBe('Revised after playing')
    expect(opened.title).toBe('The latest unsaved title')
    expect(create.mock.calls[1][0]).not.toBe(opened)
  })

  it('isolates runtime mutations from the document and its undo/redo history', async () => {
    const create = vi.fn<RuntimeFactory>(() => runtime())
    vi.mocked(loadDesktopRuntime).mockResolvedValue(create)
    const { model } = openWorkshop()
    const initial = model.getSnapshot().document
    act(() => model.setTitle('Before playing'))
    const before = model.getSnapshot()
    await launch()
    const snapshot = create.mock.calls[0][0]
    expect(snapshot).toEqual(before.document)
    expect(snapshot).not.toBe(before.document)
    // A runtime adapter is outside the editor's trust boundary. Even a bad
    // adapter retaining and modifying its input must not corrupt authoring.
    Reflect.set(snapshot, 'title', 'Changed by the runtime')
    Reflect.set(snapshot.terrain, '0', 'solid')
    Reflect.set(snapshot.entities[0], 'x', 10)
    Reflect.set(snapshot.decorations.back, '0', 'star')
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(initial)
    fireEvent.click(screen.getByRole('button', { name: /Redo/ }))
    expect(model.getSnapshot().document).toEqual(before.document)
  })

  it('keeps editor history, selection and tools unchanged by player keyboard shortcuts', async () => {
    const engine = runtime()
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => engine)
    const { model } = openWorkshop()
    act(() => { model.setTitle('A keyboard test'); model.select([model.getSnapshot().document.entities[0].id]) })
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' }))
    const before = model.getSnapshot()
    await launch()
    const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    expect(canvas).toHaveFocus()
    for (const [key, code] of [['r', 'KeyR'], ['e', 'KeyE'], ['b', 'KeyB'], ['Delete', 'Delete'], ['ArrowRight', 'ArrowRight']]) {
      fireEvent.keyDown(canvas, { key, code }); fireEvent.keyUp(canvas, { key, code })
    }
    fireEvent.keyDown(canvas, { key: 'z', code: 'KeyZ', ctrlKey: true })
    fireEvent.keyDown(canvas, { key: 'z', code: 'KeyZ', metaKey: true })
    fireEvent.keyDown(canvas, { key: 'y', code: 'KeyY', ctrlKey: true })
    expect(engine.invoke).toHaveBeenCalledWith({ type: 'restart' })
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('pauses on window blur, clears held keys, and resumes without consuming hidden time', async () => {
    const engine = runtime()
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => engine)
    render(<DesktopPlaytest readDocument={starterSheet} />)
    await launch()
    const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    frame(1000)
    fireEvent.keyDown(canvas, { key: 'd', code: 'KeyD' })
    fireEvent.keyDown(canvas, { key: ' ', code: 'Space' })
    fireEvent(window, new Event('blur'))
    expect(within(screen.getByRole('dialog')).getByRole('status')).toHaveTextContent('Paused')
    fireEvent.click(screen.getByRole('button', { name: 'Resume from pause' }))
    frame(61_000)
    expect(engine.invoke.mock.calls.filter(([command]) => command.type === 'advance')).toHaveLength(0)
    frame(61_010)
    const advances = engine.invoke.mock.calls.map(([command]) => command).filter(command => command.type === 'advance')
    expect(advances).toHaveLength(1)
    expect(advances[0]).toMatchObject({ steps: 1, movement: { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false } })
  })

  it('preserves native Space activation for focused buttons and ranges while consuming canvas jumps', async () => {
    const { model } = openWorkshop()
    act(() => model.place('railPlatform', { x: 6, y: 10 }))
    await launch()
    fireEvent.click(screen.getByRole('button', { name: /Left\/right tilt.*Elsewhere/ }))
    const dialog = screen.getByRole('dialog')
    for (const control of [within(dialog).getByRole('button', { name: 'Restart' }), within(dialog).getByRole('slider')]) {
      act(() => control.focus())
      for (const type of ['keydown', 'keyup']) {
        const event = new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true, cancelable: true })
        fireEvent(control, event)
        expect(event.defaultPrevented).toBe(false)
      }
    }
    const canvas = screen.getByLabelText('Playable level. A or D to move, Space to jump.')
    act(() => canvas.focus())
    for (const type of ['keydown', 'keyup']) {
      const event = new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true, cancelable: true })
      fireEvent(canvas, event)
      expect(event.defaultPrevented).toBe(true)
    }
  })

  it('disposes the runtime, animation, and focus handlers when returning to the editor', async () => {
    const engine = runtime()
    vi.mocked(loadDesktopRuntime).mockResolvedValue(() => engine)
    render(<DesktopPlaytest readDocument={starterSheet} />)
    const trigger = screen.getByRole('button', { name: 'Play here' })
    act(() => trigger.focus())
    await launch()
    expect(frames.size).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(frames.size).toBe(0)
    expect(trigger).toHaveFocus()
    expect(engine.invoke.mock.calls.filter(([command]) => command.type === 'dispose')).toHaveLength(1)
    const callsAtClose = engine.invoke.mock.calls.length
    fireEvent(window, new Event('blur'))
    frame(1000)
    expect(engine.invoke).toHaveBeenCalledTimes(callsAtClose)
  })
})

describe('desktop runtime loading lifetime', () => {
  it('reports first rendered preview and actual completion separately for the captured editor revision', async () => {
    const source = starterSheet(); let revision = 2
    const progress = vi.fn(); const player = runtime()
    const create = vi.fn<RuntimeFactory>(() => player)
    vi.mocked(loadDesktopRuntime).mockResolvedValue(create)
    render(<DesktopPlaytest readDocument={() => { revision = 3; return source }} readRevision={() => revision} onProgress={progress} />)
    await launch()
    expect(progress).not.toHaveBeenCalled()
    expect(create.mock.calls[0][0]).not.toBe(source)
    frame(1000)
    expect(progress).toHaveBeenCalledExactlyOnceWith({ document: source, revision: 3, status: 'loaded' })
    expect(progress.mock.calls[0][0].document).toBe(source)
    player.setState({ phase: 'completed' }); frame(1020)
    expect(progress).toHaveBeenLastCalledWith({ document: source, revision: 3, status: 'completed' })
    frame(1100); frame(1200)
    expect(progress).toHaveBeenCalledTimes(2)
  })

  it('keeps callbacks tied to the launched document when authoring changes during a slow load', async () => {
    let finish!: (create: RuntimeFactory) => void
    vi.mocked(loadDesktopRuntime).mockReturnValue(new Promise(resolve => { finish = resolve }))
    let source = starterSheet(); const captured = source; let revision = 7
    const progress = vi.fn()
    const view = render(<DesktopPlaytest readDocument={() => source} readRevision={() => revision} onProgress={progress} />)
    await launch()
    source = { ...source, title: 'Later edit' }; revision = 8
    view.rerender(<DesktopPlaytest readDocument={() => source} readRevision={() => revision} onProgress={progress} />)
    await act(async () => { finish(() => runtime()) })
    frame(1000)
    expect(progress).toHaveBeenCalledExactlyOnceWith({ document: captured, revision: 7, status: 'loaded' })
    expect(progress.mock.calls[0][0].document).toBe(captured)
  })

  it('does not report progress for a failed render or a cancelled animation callback', async () => {
    const progress = vi.fn()
    vi.mocked(loadDesktopRuntime).mockResolvedValueOnce(() => runtime({ phase: 'completed' }))
    vi.mocked(renderDesktopPlaytest).mockImplementationOnce(() => { throw new Error('Drawing failed') })
    render(<DesktopPlaytest readDocument={starterSheet} onProgress={progress} />)
    await launch()
    frame(1000)
    expect(progress).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Drawing failed')
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    await launch()
    const cancelled = [...frames.values()]
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    act(() => { for (const callback of cancelled) callback(2000) })
    expect(progress).not.toHaveBeenCalled()
  })

  it('lets the guide use the existing play button through its ref', async () => {
    const buttonRef = { current: null as HTMLButtonElement | null }
    render(<DesktopPlaytest readDocument={starterSheet} buttonRef={buttonRef} />)
    expect(buttonRef.current).toBe(screen.getByRole('button', { name: 'Play here' }))
    await act(async () => { buttonRef.current!.click() })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it.each(['hidden tab', 'window without focus'])('starts paused when loading finishes in a %s and never catches up hidden time', async condition => {
    let finish!: (create: RuntimeFactory) => void
    vi.mocked(loadDesktopRuntime).mockReturnValue(new Promise(resolve => { finish = resolve }))
    const engine = runtime()
    render(<DesktopPlaytest readDocument={starterSheet} />)
    await launch()
    if (condition === 'hidden tab') vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    else vi.mocked(document.hasFocus).mockReturnValue(false)
    // The blur/visibility transition happened before PlaytestRun mounted, so
    // event listeners alone cannot notice it when the bundle finally arrives.
    await act(async () => { finish(() => engine) })
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('status')).toHaveTextContent('Paused')
    expect(within(dialog).getByRole('button', { name: 'Resume from pause' })).toBeInTheDocument()
    frame(1000)
    expect(engine.invoke.mock.calls.filter(([command]) => command.type === 'advance')).toHaveLength(0)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    vi.mocked(document.hasFocus).mockReturnValue(true)
    // Browsers may suspend RAF in the background. Resuming before its next
    // callback must not spend that suspended minute as simulation time.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Resume from pause' }))
    frame(61_000)
    expect(engine.invoke.mock.calls.filter(([command]) => command.type === 'advance')).toHaveLength(0)
    frame(61_010)
    const advances = engine.invoke.mock.calls.map(([command]) => command).filter(command => command.type === 'advance')
    expect(advances).toHaveLength(1)
    expect(advances[0].steps).toBe(1)
  })

  it('does not create a session when loading finishes after the player was closed', async () => {
    let finish!: (create: RuntimeFactory) => void
    vi.mocked(loadDesktopRuntime).mockReturnValue(new Promise(resolve => { finish = resolve }))
    const create = vi.fn<RuntimeFactory>(() => runtime())
    const progress = vi.fn()
    render(<DesktopPlaytest readDocument={starterSheet} onProgress={progress} />)
    await launch()
    expect(screen.getByRole('status')).toHaveTextContent('Preparing your stage')
    fireEvent.click(screen.getByRole('button', { name: /Return to editor/ }))
    await act(async () => { finish(create) })
    expect(create).not.toHaveBeenCalled()
    expect(progress).not.toHaveBeenCalled()
    expect(frames.size).toBe(0)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps load failure visible and retries with the same captured draft', async () => {
    const create = vi.fn<RuntimeFactory>(() => runtime())
    vi.mocked(loadDesktopRuntime).mockRejectedValueOnce(new Error('Player bundle is unavailable')).mockResolvedValueOnce(create)
    let draft: LevelDocumentV2 = starterSheet()
    const progress = vi.fn()
    render(<DesktopPlaytest readDocument={() => draft} onProgress={progress} />)
    await launch()
    expect(screen.getByRole('alert')).toHaveTextContent('Player bundle is unavailable')
    expect(progress).not.toHaveBeenCalled()
    draft = { ...draft, title: 'Changed outside this player' }
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Retry loading' })) })
    expect(loadDesktopRuntime).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[0][0].title).toBe('The first fold')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Playable level. A or D to move, Space to jump.')).toBeInTheDocument()
  })
})
