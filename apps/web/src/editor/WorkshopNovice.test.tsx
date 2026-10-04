import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS } from '@journalocracy/contracts'
import type { ComponentKind } from '@journalocracy/contracts'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { Workshop } from './Workshop'
import { BrowserDraft, blankSheet } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { fitViewport } from './view/viewport'
import { themeAuthoringGuidance } from './authoring-guidance'

vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: () => null }))

const routers: ReturnType<typeof createMemoryRouter>[] = []

function open() {
  const data = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value) }, removeItem: key => { data.delete(key) } }, 'test', 'novice')
  const draft = new BrowserDraft(store, async work => work(), { document: blankSheet(), baseRevision: null })
  const router = createMemoryRouter([{ path: '/', element: <Workshop draft={draft} /> }])
  routers.push(router)
  render(<RouterProvider router={router} />)
  return draft.model
}
function choose(kind: ComponentKind) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: COMPONENTS[kind].label } })
  const button = screen.getByRole('button', { name: new RegExp(`^${COMPONENTS[kind].label}`) })
  fireEvent.click(button)
  return button
}
function point(x: number, y: number) {
  const view = fitViewport({ width: 800, height: 600 }, 32, 18)
  return { clientX: view.x + (x + .5) * 32 * view.scale, clientY: view.y + (y + .5) * 32 * view.scale, button: 0, pointerId: 5 }
}
function place(x: number, y: number) {
  const canvas = screen.getByLabelText('Level map canvas')
  fireEvent.pointerDown(canvas, point(x, y)); fireEvent.pointerUp(canvas, point(x, y))
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, toJSON: () => ({}) })
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 5 } })
  for (const type of [HTMLCanvasElement, HTMLButtonElement]) {
    type.prototype.setPointerCapture = vi.fn(); type.prototype.hasPointerCapture = () => true; type.prototype.releasePointerCapture = vi.fn()
  }
})
afterEach(() => { cleanup(); routers.splice(0).forEach(router => router.dispose()); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })

describe('novice authoring integration', () => {
  it('targets the real ground, start and exit tools and derives progress from the edited map', () => {
    const model = open()
    const checklist = within(screen.getByRole('region', { name: 'Create your first level checklist' }))
    fireEvent.click(checklist.getByRole('button', { name: 'Choose Earth brush' })); place(0, 17)
    fireEvent.click(checklist.getByRole('button', { name: 'Choose traveller start' })); place(1, 16)
    fireEvent.click(checklist.getByRole('button', { name: 'Choose exit light' })); place(29, 16)
    expect(model.getSnapshot().document.terrain[17 * 32]).toBe('solid')
    expect(model.getSnapshot().document.entities.map(entity => entity.kind)).toEqual(['playerSpawn', 'goal'])
    expect(checklist.getAllByText('Found in this map')).toHaveLength(3)
    expect(checklist.getByText('Route not tested yet')).toBeInTheDocument()
    expect(checklist.getByRole('button', { name: 'Save this draft' })).toBeDisabled()
  })

  it('makes oversized default regions configurable before click placement without changing the catalogue', () => {
    const model = open(); choose('fallZone')
    const originalHeight = COMPONENTS.fallZone.height[2]
    expect(screen.getByLabelText('Next height')).toHaveValue(originalHeight)
    expect(screen.getByText(/cells exceed this 32 × 18 map/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fit size to map' }))
    expect(model.getSnapshot().revision).toBe(0)
    expect(screen.getByLabelText('Next height')).toHaveValue(18)
    place(0, 0)
    expect(model.getSnapshot().document.entities[0]).toMatchObject({ kind: 'fallZone', x: 0, y: 0, height: 18 })
    expect(COMPONENTS.fallZone.height[2]).toBe(originalHeight)
    act(() => { model.undo() }); expect(model.getSnapshot().document.entities).toHaveLength(0)
  })

  it('carries the chosen region size through its palette ghost and release transaction', () => {
    const model = open(); const button = choose('fallZone')
    fireEvent.click(screen.getByRole('button', { name: 'Fit size to map' }))
    fireEvent.pointerDown(button, { pointerId: 5, button: 0, clientX: 40, clientY: 40 })
    fireEvent.pointerMove(window, point(0, 0))
    expect(screen.getByText(/Body \d+ × 18/)).toBeInTheDocument()
    expect(model.getSnapshot().revision).toBe(0)
    fireEvent.pointerUp(window, point(0, 0))
    expect(model.getSnapshot().document.entities[0]).toMatchObject({ kind: 'fallZone', height: 18 })
    expect(model.getSnapshot().revision).toBe(1)
  })

  it.each(['click', 'drag'] as const)('commits a focused pending size before %s placement', method => {
    const model = open(); const button = choose('fallZone')
    fireEvent.click(screen.getByRole('button', { name: 'Fit size to map' }))
    const height = screen.getByLabelText('Next height')
    height.focus(); fireEvent.change(height, { target: { value: '12' } })
    expect(model.getSnapshot().revision).toBe(0)
    if (method === 'click') place(0, 0)
    else {
      fireEvent.pointerDown(button, { pointerId: 5, button: 0, clientX: 40, clientY: 40 })
      fireEvent.pointerMove(window, point(0, 0)); fireEvent.pointerUp(window, point(0, 0))
    }
    expect(model.getSnapshot().document.entities[0]).toMatchObject({ kind: 'fallZone', height: 12 })
  })

  it('keeps selected attributes ahead of collapsed map controls and offers both existing slope directions', () => {
    const model = open(); let id = ''
    act(() => { id = model.place('slope', { x: 5, y: 10 }); model.select([id]) })
    const settings = document.querySelector<HTMLDetailsElement>('details.resize-panel')!
    expect(settings.open).toBe(false)
    expect(screen.getByRole('heading', { name: 'Placement' }).compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const direction = within(screen.getByRole('group', { name: 'Slope direction' }))
    fireEvent.click(direction.getByRole('button', { name: 'Left high' }))
    expect(model.getSnapshot().document.entities[0].parameters.risesRight).toBe(false)
    fireEvent.click(direction.getByRole('button', { name: 'Right high' }))
    expect(model.getSnapshot().document.entities[0].parameters.risesRight).toBe(true)
    expect(screen.getByRole('region', { name: 'Authoring checks' })).toBeInTheDocument()
  })

  it.each([
    ['glowworm-cave', 'glowworm-gouache-v1', 'avalanche'],
    ['alpine-snow', 'alpine-gouache-v1', 'quietCrystal'],
    ['round-door-volcanic', 'round-door-gouache-v1', 'headlamp'],
  ] as const)('shows the reviewed %s palette and excludes components outside that theme', (scene, pack, excluded) => {
    const model = open()
    act(() => { model.setTheme(scene) })
    expect(screen.getByText(themeAuthoringGuidance(pack), { selector: '.theme-guidance' })).toBeInTheDocument()
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    const search = palette.getByRole('searchbox', { name: 'Search palette' })
    for (const allowed of ['ferryPlatform', ...UNIVERSAL_TRAVERSAL_COMPONENTS] as const) {
      fireEvent.change(search, { target: { value: COMPONENTS[allowed].label } })
      expect(palette.getByRole('button', { name: new RegExp(`^${COMPONENTS[allowed].label}`) })).toBeInTheDocument()
    }
    fireEvent.change(search, { target: { value: COMPONENTS[excluded].label } })
    expect(palette.queryByRole('button', { name: new RegExp(`^${COMPONENTS[excluded].label}`) })).not.toBeInTheDocument()
    expect(palette.getByText(/No palette items match/)).toBeInTheDocument()
  })

  it('opens the teaching example explicitly and restores the previous sheet with one Undo', () => {
    const model = open()
    act(() => { model.setTitle('My first draft') })
    const before = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'Open Tilt rail example · undoable' }))
    expect(model.getSnapshot().document.title).toBe('Practice · Tilt rail')
    expect(model.getSnapshot().selectedIds).toEqual(['practice-tilt-rail'])
    act(() => { model.undo() }); expect(model.getSnapshot().document).toEqual(before)
  })
})
