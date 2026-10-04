import { paperOptionLabels, selectPaperOption, openPaperSelect } from '../../test/paper-select'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { useSyncExternalStore } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { COMPONENTS, COMPONENT_KINDS, componentDefaults } from '@journalocracy/contracts'
import type { LevelEntity, ValidationIssue } from '@journalocracy/contracts'
import { EditorModel } from '../core/editor-model'
import { blankSheet } from './browser-draft'
import { Inspector } from './Inspector'
import { useConnectionPicker } from './use-connection-picker'

afterEach(cleanup)

function resizeControls(revision: number): ComponentProps<typeof Inspector>['resize'] {
  return {
    originX: '0', originY: '0', width: '32', height: '18', margin: '2', space: '1', boundaryEditing: false, revision, preview: null, error: '',
    onWidth: vi.fn(), onHeight: vi.fn(), onPreview: vi.fn(), onCancel: vi.fn(), onApply: vi.fn(), onFocus: vi.fn(),
    onOriginX: vi.fn(), onOriginY: vi.fn(), onMargin: vi.fn(), onSpace: vi.fn(), onFit: vi.fn(), onAddSpace: vi.fn(), onBoundary: vi.fn(),
  }
}

it('keeps every authoring issue reachable with a selection and focuses the referenced component', () => {
  const model = new EditorModel(blankSheet())
  model.place('checkpoint', { x: 4, y: 8 })
  const goalId = model.place('goal', { x: 24, y: 8 })
  model.select([model.getSnapshot().document.entities[0].id])
  const snapshot = {
    ...model.getSnapshot(),
    playableIssues: Array.from({ length: 10 }, (_, index): ValidationIssue => ({
      path: index === 0 ? '$.entities[1].x' : `$.channels[${index}]`,
      code: index === 0 ? 'BOUNDS' : 'CHANNEL',
      message: index === 0 ? 'Goal position needs attention' : `Additional check ${index}`,
    })),
  }
  const resize = resizeControls(snapshot.revision)
  render(<><canvas className="map-canvas" aria-label="Level map canvas" tabIndex={0} /><Inspector snapshot={snapshot} model={model} run={action => { action() }} placingShore={false} onPlaceShore={() => {}} resize={resize} onHelp={() => {}} onFocusTitle={() => {}} /></>)

  expect(screen.getByRole('heading', { name: 'Rest lantern' })).toBeInTheDocument()
  const checksSummary = document.querySelector('.inspector-checks-disclosure > summary')!
  expect(checksSummary).toHaveTextContent('10 to resolve')
  fireEvent.click(checksSummary)
  expect(screen.getByRole('button', { name: /Goal position needs attention/ })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Goal position needs attention/ }))
  expect(model.getSnapshot().selectedIds).toEqual([goalId])
  expect(screen.getByLabelText('Level map canvas')).toHaveFocus()

  fireEvent.click(screen.getByText('Show 7 more'))
  expect(screen.getByText('Additional check 9')).toBeInTheDocument()
})

it('updates the visible check result when the author fixes and undoes an incomplete stage', () => {
  const model = new EditorModel(blankSheet('Check state'))
  const props = { model, run: (action: () => unknown) => { action() }, placingShore: false, onPlaceShore: () => {}, onHelp: () => {}, onFocusTitle: () => {} }
  const view = render(<Inspector {...props} snapshot={model.getSnapshot()} resize={resizeControls(0)} />)
  expect(screen.getByRole('heading', { name: 'Authoring checks 2 to resolve' })).toBeInTheDocument()
  expect(screen.queryByText('Ready')).not.toBeInTheDocument()

  model.place('playerSpawn', { x: 2, y: 16 })
  model.place('goal', { x: 29, y: 16 })
  view.rerender(<Inspector {...props} snapshot={model.getSnapshot()} resize={resizeControls(model.getSnapshot().revision)} />)
  expect(screen.getByRole('heading', { name: 'Authoring checks Ready' })).toBeInTheDocument()
  expect(screen.getByText('Start, exit and layout checks pass.')).toBeInTheDocument()
  expect(screen.queryByText(/to resolve/)).not.toBeInTheDocument()

  model.undo()
  view.rerender(<Inspector {...props} snapshot={model.getSnapshot()} resize={resizeControls(model.getSnapshot().revision)} />)
  expect(screen.getByRole('heading', { name: 'Authoring checks 1 to resolve' })).toBeInTheDocument()
  expect(screen.queryByText('Ready')).not.toBeInTheDocument()
})

it.each(COMPONENT_KINDS)('uses the canonical SVG in both inspector entries for %s', kind => {
  const model = new EditorModel(blankSheet())
  const definition = COMPONENTS[kind]
  const entity: LevelEntity = {
    id: 'icon-test', kind, definitionVersion: definition.version, x: 2, y: 3,
    width: definition.width[2], height: definition.height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: null, activation: null, track: [],
  }
  const original = model.getSnapshot()
  const snapshot = { ...original, selectedIds: [entity.id], document: { ...original.document, entities: [entity] } }
  const resize: ComponentProps<typeof Inspector>['resize'] = {
    originX: '0', originY: '0', width: '32', height: '18', margin: '2', space: '1', boundaryEditing: false, revision: snapshot.revision, preview: null, error: '',
    onWidth: vi.fn(), onHeight: vi.fn(), onPreview: vi.fn(), onCancel: vi.fn(), onApply: vi.fn(), onFocus: vi.fn(),
    onOriginX: vi.fn(), onOriginY: vi.fn(), onMargin: vi.fn(), onSpace: vi.fn(), onFit: vi.fn(), onAddSpace: vi.fn(), onBoundary: vi.fn(),
  }
  const view = render(<Inspector snapshot={snapshot} model={model} run={action => { action() }} placingShore={false} onPlaceShore={() => {}} resize={resize} onHelp={() => {}} onFocusTitle={() => {}} />)

  const expected = `component:${kind}`
  const selectedIcon = view.container.querySelector('.inspector-identity .large-symbol > svg[data-material-icon]')
  const sceneIcon = view.container.querySelector('.entity-list .scene-material > svg[data-material-icon]')
  expect(view.container.querySelector('.inspector-identity h2')?.textContent).toBe(definition.label)
  expect(selectedIcon?.getAttribute('data-material-icon')).toBe(expected)
  expect(sceneIcon?.getAttribute('data-material-icon')).toBe(expected)
  expect(view.container.querySelector('.entity-list button')?.textContent).toContain(`${definition.label}2,3`)
  view.unmount()
})


it('filters wind sources by version and axis and upgrades only the selected legacy wind', () => {
  const model = new EditorModel(blankSheet()), id = model.place('windField', { x: 4, y: 4 })
  const resize: ComponentProps<typeof Inspector>['resize'] = {
    originX: '0', originY: '0', width: '32', height: '18', margin: '2', space: '1', boundaryEditing: false, revision: 0, preview: null, error: '',
    onWidth: vi.fn(), onHeight: vi.fn(), onPreview: vi.fn(), onCancel: vi.fn(), onApply: vi.fn(), onFocus: vi.fn(),
    onOriginX: vi.fn(), onOriginY: vi.fn(), onMargin: vi.fn(), onSpace: vi.fn(), onFit: vi.fn(), onAddSpace: vi.fn(), onBoundary: vi.fn(),
  }
  const inspector = () => <Inspector snapshot={model.getSnapshot()} model={model} run={action => { action() }} placingShore={false} onPlaceShore={() => {}} resize={resize} onHelp={() => {}} onFocusTitle={() => {}} />
  const view = render(inspector())
  const options = () => paperOptionLabels(screen.getByRole('combobox', { name: 'Input control' }))
  expect(options()).toEqual(['Left/right tilt', 'Relative sound level'])
  expect(screen.queryByRole('button', { name: 'Place Marked shore on map' })).not.toBeInTheDocument()
  expect(screen.queryByRole('spinbutton', { name: 'Area width' })).not.toBeInTheDocument()
  expect(screen.getByText(/The entire wind field accepts input/)).toBeInTheDocument()
  model.parameters(id, { axis: 'vertical' }); view.rerender(inspector())
  expect(options()).toEqual(['Forward/back tilt', 'Relative sound level'])
  const before = model.getSnapshot().document
  model.replace({ ...before, entities: before.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, activation: { x: 2, y: 10, width: 3, height: 2 } } : item) })
  model.select([id]); view.rerender(inspector())
  expect(options()).toEqual(['Forward/back tilt', 'Relative sound level'])
  expect(screen.getByRole('button', { name: 'Place Marked shore on map' })).toBeInTheDocument()
  fireEvent.click(view.container.querySelector('.inspector-advanced > summary')!)
  expect(screen.getByRole('spinbutton', { name: 'Area width' })).toHaveValue(3)
  fireEvent.click(screen.getByRole('button', { name: 'Upgrade wind controls' }))
  view.rerender(inspector())
  expect(model.getSnapshot().undoLabel).toBe('Upgrade wind controls')
  expect(screen.queryByRole('button', { name: 'Place Marked shore on map' })).not.toBeInTheDocument()
  model.undo(); view.rerender(inspector())
  expect(screen.getByRole('button', { name: 'Upgrade wind controls' })).toBeInTheDocument()
  expect(screen.getByRole('spinbutton', { name: 'Area width' })).toHaveValue(3)
  view.unmount()
})

function connectedInspector(model: EditorModel, report = vi.fn()) {
  function Harness() {
    const snapshot = useSyncExternalStore(model.subscribe, model.getSnapshot)
    const connection = useConnectionPicker(model, snapshot, { report })
    return <Inspector snapshot={snapshot} model={model} run={action => action()} placingShore={false} onPlaceShore={() => {}} resize={resizeControls(snapshot.revision)} onHelp={() => {}} onFocusTitle={() => {}} connection={connection} />
  }
  return render(<Harness />)
}

it('leads with behaviour and activation placement while exact geometry starts collapsed', () => {
  const model = new EditorModel(blankSheet()), source = model.place('resonanceSwitch', { x: 4, y: 8 })
  model.select([source])
  const view = connectedInspector(model)
  expect(screen.getByRole('spinbutton', { name: 'Cooldown' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Place Marked shore on map' })).toBeInTheDocument()
  expect(view.container.querySelector('.inspector-advanced')).not.toHaveAttribute('open')
  expect(screen.getByRole('spinbutton', { name: 'Column' }).closest('details')).toBe(view.container.querySelector('.inspector-advanced'))
  expect(screen.getByRole('combobox', { name: 'Processed channel' }).closest('details')).toBe(view.container.querySelector('.inspector-advanced'))
  expect(view.container.querySelector('.inspector-identity')?.textContent).toContain('Resonance stone')
  expect(view.container.querySelectorAll('.selected-properties > .inspector-section')[1]?.textContent).toContain('Behaviour')
  fireEvent.click(view.container.querySelector('.inspector-advanced > summary')!)
  expect(screen.getByRole('spinbutton', { name: 'Column' })).toHaveValue(4)
  expect(screen.getByRole('combobox', { name: 'Processed channel' })).toBeInTheDocument()
})

it('picks a typed destination without editing, confirms replacement once and exposes outgoing actions', () => {
  const model = new EditorModel(blankSheet()), original = model.place('resonanceSwitch', { x: 3, y: 6 }), source = model.place('resonanceSwitch', { x: 9, y: 6 }), gate = model.place('gate', { x: 18, y: 6 })
  model.connect({ from: original, output: 'pulse', to: gate, input: 'toggle' }); model.select([source])
  const before = model.getSnapshot()
  connectedInspector(model)
  const start = screen.getByRole('button', { name: 'Connect to…' }); start.focus(); fireEvent.click(start)
  expect(screen.getByRole('combobox', { name: 'Connection destination' })).toHaveFocus()
  expect(within(openPaperSelect(screen.getByRole('combobox', { name: 'Connection destination' }))).getAllByRole('option')).toHaveLength(2)
  selectPaperOption(screen.getByRole('combobox', { name: 'Connection destination' }), gate)
  expect(screen.getByRole('combobox', { name: 'Connection destination action' })).toHaveValue('toggle')
  expect(model.getSnapshot().document).toBe(before.document)
  expect(screen.getByRole('button', { name: 'Replace connection' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Replace connection' }))
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  expect(model.getSnapshot().document.links).toHaveLength(1)
  expect(model.getSnapshot().document.links[0].from).toBe(source)
  expect(screen.getByText('1/8 connections from this object.')).toBeInTheDocument()
  const selectTarget = screen.getByRole('button', { name: 'Select Paper gate (18, 6)' })
  fireEvent.click(screen.getByRole('button', { name: 'Connect to…' }))
  selectPaperOption(screen.getByRole('combobox', { name: 'Connection destination' }), gate)
  expect(screen.getByRole('button', { name: 'Already connected' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel connection' }))
  fireEvent.click(selectTarget)
  expect(model.getSnapshot().selectedIds).toEqual([gate])
})

it('cancels with Escape from the picker and retains source focus, document and history', () => {
  const model = new EditorModel(blankSheet()), source = model.place('resonanceSwitch', { x: 3, y: 6 })
  model.place('gate', { x: 18, y: 6 }); model.select([source])
  connectedInspector(model)
  const start = screen.getByRole('button', { name: 'Connect to…' }); start.focus(); fireEvent.click(start)
  const before = model.getSnapshot()
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Connection destination' }), { key: 'Escape' })
  expect(screen.queryByRole('combobox', { name: 'Connection destination' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Connect to…' })).toHaveFocus()
  expect(model.getSnapshot()).toBe(before)
})

it('shows loop rejection before confirmation and invalidates pending picks after undo', () => {
  const model = new EditorModel(blankSheet()), first = model.place('prismWheel', { x: 3, y: 6 }), second = model.place('prismWheel', { x: 9, y: 6 })
  model.connect({ from: first, output: 'active', to: second, input: 'enabled' }); model.select([second])
  connectedInspector(model)
  fireEvent.click(screen.getByRole('button', { name: 'Connect to…' }))
  const before = model.getSnapshot()
  selectPaperOption(screen.getByRole('combobox', { name: 'Connection destination' }), first)
  expect(screen.getByRole('alert')).toHaveTextContent('acyclic')
  expect(screen.getByRole('button', { name: 'Connect' })).toBeDisabled()
  expect(model.getSnapshot()).toBe(before)
  act(() => { model.undo() })
  expect(screen.queryByRole('combobox', { name: 'Connection destination' })).not.toBeInTheDocument()
  expect(model.getSnapshot().document.links).toHaveLength(0)
})


it('shows version-specific slide fields and a selected undoable upgrade', () => {
  const model = new EditorModel(blankSheet()), id = model.place('slideZone', { x: 4, y: 4 })
  const inspector = () => <Inspector snapshot={model.getSnapshot()} model={model} run={action => action()} placingShore={false} onPlaceShore={() => {}} resize={resizeControls(model.getSnapshot().revision)} onHelp={() => {}} onFocusTitle={() => {}} />
  const view = render(inspector())
  expect(screen.getByRole('combobox', { name: 'Slide direction' })).toHaveValue('both')
  const document = model.getSnapshot().document
  model.replace({ ...document, entities: document.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, parameters: { speed: 420 } } : item) })
  model.select([id]); view.rerender(inspector())
  expect(screen.queryByRole('combobox', { name: 'Slide direction' })).not.toBeInTheDocument()
  expect(screen.getByRole('spinbutton', { name: 'Slide speed' })).toHaveValue(420)
  fireEvent.click(screen.getByRole('button', { name: 'Upgrade slide controls' })); view.rerender(inspector())
  expect(screen.getByRole('combobox', { name: 'Slide direction' })).toHaveValue('right')
  model.undo(); view.rerender(inspector())
  expect(screen.queryByRole('combobox', { name: 'Slide direction' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Upgrade slide controls' })).toBeInTheDocument()
})
