import { useCallback, useState, useSyncExternalStore } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ComponentKind } from '@journalocracy/contracts'
import { EditorModel, type EntityGeometryPreview } from '../core/editor-model'
import { EntityHandles } from './EntityHandles'
import { blankSheet } from './browser-draft'

function open(kind: ComponentKind = 'railPlatform') {
  const model = new EditorModel(blankSheet()), id = model.place(kind, { x: 5, y: 8 }); model.select([id])
  const reports: string[] = []
  function Harness() {
    const snapshot = useSyncExternalStore(model.subscribe, model.getSnapshot), [preview, setPreview] = useState<EntityGeometryPreview | null>(null)
    const [active, setActive] = useState(false), onActive = useCallback((value: boolean) => setActive(value), [])
    const item = snapshot.selectedIds.length === 1 ? snapshot.document.entities.find(e => e.id === snapshot.selectedIds[0]) : undefined
    return <><output aria-label="Preview">{preview ? JSON.stringify(preview) : 'none'}</output><output aria-label="Pointer gesture">{String(active)}</output>{item && <EntityHandles key={item.id} entity={item} revision={snapshot.revision} view={{ x: 0, y: 0, scale: 1 }} model={model} onPreview={setPreview} onActive={onActive} report={value => reports.push(value)} />}</>
  }
  render(<Harness />)
  return { model, id, reports }
}
beforeEach(() => {
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLButtonElement.prototype.setPointerCapture = vi.fn(); HTMLButtonElement.prototype.hasPointerCapture = () => true; HTMLButtonElement.prototype.releasePointerCapture = vi.fn()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
it.each(['slope', 'playerSpawn'] as const)('shows a move handle and only applicable edge handles for %s', kind => {
  open(kind)
  expect(screen.getByRole('button', { name: 'Move component' })).toBeVisible()
  expect(screen.queryAllByRole('button', { name: /^Resize component / })).toHaveLength(kind === 'slope' ? 4 : 0)
  expect(screen.queryByRole('button', { name: /^Resize component .*-/ })).not.toBeInTheDocument()
})
it('recalculates final release coordinates and commits exactly one reversible edit', () => {
  const { model } = open(), before = model.getSnapshot(), handle = screen.getByRole('button', { name: 'Resize component right' })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 })
  fireEvent.pointerMove(handle, { pointerId: 2, clientX: 130, clientY: 100 })
  expect(model.getSnapshot()).toBe(before); expect(screen.getByLabelText('Pointer gesture')).toHaveTextContent('true')
  fireEvent.pointerUp(handle, { pointerId: 2, clientX: 164, clientY: 100 })
  expect(model.getSnapshot().document.entities[0].width).toBe(5)
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  act(() => { model.undo() }); expect(model.getSnapshot().document).toEqual(before.document)
})
it.each(['Resize component right', 'Move component'].flatMap(label => ['pointercancel', 'lostpointercapture', 'blur', 'selection', 'revision', 'escape'].map(reason => ({ label, reason }))))('cancels $label on $reason without publishing the preview', ({ label, reason }) => {
  const { model } = open(), before = model.getSnapshot(), handle = screen.getByRole('button', { name: label })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 }); fireEvent.pointerMove(handle, { pointerId: 2, clientX: 164, clientY: 100 })
  if (reason === 'pointercancel') fireEvent.pointerCancel(handle, { pointerId: 2 })
  if (reason === 'lostpointercapture') fireEvent.lostPointerCapture(handle, { pointerId: 2 })
  if (reason === 'blur') fireEvent.blur(window)
  if (reason === 'selection') act(() => { model.select([]) })
  if (reason === 'revision') act(() => { model.setTitle('Concurrent change') })
  if (reason === 'escape') fireEvent.keyDown(handle, { key: 'Escape' })
  fireEvent.pointerUp(handle, { pointerId: 2, clientX: 164, clientY: 100 })
  expect(model.getSnapshot().document.entities).toEqual(before.document.entities)
  expect(model.getSnapshot().revision).toBe(before.revision + (reason === 'revision' ? 1 : 0))
  expect(screen.getByLabelText('Preview')).toHaveTextContent('none')
})
it('moves the board and every track point in one reversible gesture', () => {
  const { model, id } = open()
  act(() => { model.editEntity(id, { track: [{ x: 5, y: 8 }, { x: 12, y: 8 }, { x: 20, y: 8 }] }) })
  const before = model.getSnapshot(), handle = screen.getByRole('button', { name: 'Move component' })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 })
  fireEvent.pointerMove(handle, { pointerId: 2, clientX: 132, clientY: 132 })
  expect(model.getSnapshot()).toBe(before)
  expect(JSON.parse(screen.getByLabelText('Preview').textContent!).entity.track).toEqual([{ x: 6, y: 9 }, { x: 13, y: 9 }, { x: 21, y: 9 }])
  fireEvent.pointerUp(handle, { pointerId: 2, clientX: 164, clientY: 132 })
  expect(model.getSnapshot().document.entities[0]).toMatchObject({ x: 7, y: 9, width: 3, height: 1, track: [{ x: 7, y: 9 }, { x: 14, y: 9 }, { x: 22, y: 9 }] })
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  act(() => { model.undo() }); expect(model.getSnapshot().document).toEqual(before.document)
})
it('moves a manual Shore with its component using arrows and Shift, with Enter and Escape', () => {
  const { model } = open('compassBridge'), before = model.getSnapshot(), item = before.document.entities[0], handle = screen.getByRole('button', { name: 'Move component' })
  fireEvent.keyDown(handle, { key: 'ArrowRight' }); fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true }); fireEvent.keyDown(handle, { key: 'ArrowDown' })
  expect(model.getSnapshot()).toBe(before)
  fireEvent.keyDown(handle, { key: 'Enter' })
  expect(model.getSnapshot().document.entities[0]).toMatchObject({ x: item.x + 11, y: item.y + 1, width: item.width, height: item.height, activation: { ...item.activation, x: item.activation!.x + 11, y: item.activation!.y + 1 } })
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  const committed = model.getSnapshot()
  fireEvent.keyDown(handle, { key: 'ArrowLeft' }); fireEvent.keyDown(handle, { key: 'Escape' }); expect(model.getSnapshot()).toBe(committed)
  fireEvent.keyDown(handle, { key: 'ArrowLeft' }); fireEvent.keyDown(handle, { key: 'z', ctrlKey: true }); expect(screen.getByLabelText('Preview')).toHaveTextContent('none')
  act(() => { model.undo() }); expect(model.getSnapshot().document).toEqual(before.document)
})
it('rejects no-op and invalid moves while preserving redo', () => {
  const { model, reports } = open()
  act(() => { model.setTitle('Redo'); model.undo() })
  const before = model.getSnapshot(), handle = screen.getByRole('button', { name: 'Move component' })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 }); fireEvent.pointerUp(handle, { pointerId: 2, clientX: 100, clientY: 100 })
  expect(model.getSnapshot()).toBe(before)
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 }); fireEvent.pointerUp(handle, { pointerId: 2, clientX: 1060, clientY: 100 })
  expect(model.getSnapshot()).toBe(before); expect(reports).toHaveLength(1)
  act(() => { expect(model.redo()).toBe(true) })
})
it('previews arrow and Shift-arrow adjustments until Enter, while Escape and commands cancel', () => {
  const { model } = open(), before = model.getSnapshot(), handle = screen.getByRole('button', { name: 'Resize component left' })
  fireEvent.keyDown(handle, { key: 'ArrowLeft' }); expect(model.getSnapshot()).toBe(before)
  fireEvent.keyDown(handle, { key: 'Enter' }); expect(model.getSnapshot().document.entities[0]).toMatchObject({ x: 4, width: 4 })
  const committed = model.getSnapshot()
  fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true }); expect(screen.getByLabelText('Preview')).toHaveTextContent('"width":8')
  fireEvent.keyDown(handle, { key: 'Escape' }); expect(model.getSnapshot()).toBe(committed)
  fireEvent.keyDown(handle, { key: 'ArrowRight' }); fireEvent.keyDown(handle, { key: 'z', ctrlKey: true }); expect(screen.getByLabelText('Preview')).toHaveTextContent('none')
})
it('keeps no-op and invalid release gestures out of history', () => {
  const { model, id, reports } = open(); act(() => { model.editEntity(id, { track: [{x: 5, y: 8}, {x: 29, y: 8}] }) }); const before = model.getSnapshot(), handle = screen.getByRole('button', { name: 'Resize component left' })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 }); fireEvent.pointerUp(handle, { pointerId: 2, clientX: 100, clientY: 100 })
  expect(model.getSnapshot()).toBe(before)
  fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100, clientY: 100 }); fireEvent.pointerUp(handle, { pointerId: 2, clientX: -220, clientY: 100 })
  expect(model.getSnapshot()).toBe(before); expect(reports).toHaveLength(1)
})
