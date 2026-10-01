import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import type { ValidationIssue } from '@journalocracy/contracts'
import { EditorModel } from '../core/editor-model'
import { blankSheet } from './browser-draft'
import { Inspector } from './Inspector'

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
  const resize: ComponentProps<typeof Inspector>['resize'] = {
    originX: '0', originY: '0', width: '32', height: '18', margin: '2', space: '1', boundaryEditing: false, revision: snapshot.revision, preview: null, error: '',
    onWidth: vi.fn(), onHeight: vi.fn(), onPreview: vi.fn(), onCancel: vi.fn(), onApply: vi.fn(), onFocus: vi.fn(),
    onOriginX: vi.fn(), onOriginY: vi.fn(), onMargin: vi.fn(), onSpace: vi.fn(), onFit: vi.fn(), onAddSpace: vi.fn(), onBoundary: vi.fn(),
  }
  render(<><canvas className="map-canvas" aria-label="Level map canvas" tabIndex={0} /><Inspector snapshot={snapshot} model={model} run={action => { action() }} placingShore={false} onPlaceShore={() => {}} resize={resize} onHelp={() => {}} onFocusTitle={() => {}} /></>)

  expect(screen.getByRole('heading', { name: 'Rest lantern' })).toBeInTheDocument()
  expect(screen.getByText('10 to resolve')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Goal position needs attention/ })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Goal position needs attention/ }))
  expect(model.getSnapshot().selectedIds).toEqual([goalId])
  expect(screen.getByLabelText('Level map canvas')).toHaveFocus()

  fireEvent.click(screen.getByText('Show 2 more'))
  expect(screen.getByText('Additional check 9')).toBeInTheDocument()
})
