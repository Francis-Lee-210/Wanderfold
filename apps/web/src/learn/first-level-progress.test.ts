import { describe, expect, it } from 'vitest'
import { blankSheet, starterSheet } from '../editor/view/browser-draft'
import { EditorModel } from '../editor/core/editor-model'
import { acceptFirstLevelPlaytest, firstLevelProgress, isBlankFirstLevel } from './first-level-progress'
import type { FirstLevelPlaytestEvidence, FirstLevelSaveState } from './first-level-progress'

describe('current-document first-level progress', () => {
  it('derives ground, one start and one exit from document edits and Undo', () => {
    const model = new EditorModel(blankSheet())
    const progress = () => { const current = model.getSnapshot(); return firstLevelProgress(current.document, current.revision) }
    expect(isBlankFirstLevel(model.getSnapshot().document)).toBe(true)
    expect(progress().next).toBe('ground')
    model.paint([{ x: 2, y: 17 }, { x: 29, y: 17 }], { layer: 'terrain', value: 'solid' })
    expect(progress().next).toBe('start')
    model.place('playerSpawn', { x: 2, y: 16 })
    expect(progress().next).toBe('exit')
    model.place('goal', { x: 29, y: 16 })
    expect(progress()).toMatchObject({ next: 'playtest', done: { ground: true, start: true, exit: true, playtest: false, save: false } })
    model.undo()
    expect(progress().next).toBe('exit')
  })

  it('does not confuse decoration or structural validity with walkable terrain or a passed route', () => {
    const blank = blankSheet()
    const decorated = { ...blank, decorations: { ...blank.decorations, back: blank.decorations.back.map((tile, index) => index === 0 ? 'grass' as const : tile) } }
    expect(isBlankFirstLevel(decorated)).toBe(false)
    expect(firstLevelProgress(decorated, 1).done.ground).toBe(false)
    expect(firstLevelProgress(starterSheet(), 0).done.playtest).toBe(false)
  })

  it('distinguishes successful preview loading from completion and invalidates both after any edit or Undo', () => {
    const model = new EditorModel(starterSheet())
    const before = model.getSnapshot()
    const loaded: FirstLevelPlaytestEvidence = { document: before.document, revision: before.revision, status: 'loaded' }
    expect(firstLevelProgress(before.document, before.revision, loaded)).toMatchObject({ previewLoaded: true, done: { playtest: false } })
    const completed = { ...loaded, status: 'completed' as const }
    expect(firstLevelProgress(before.document, before.revision, completed).done.playtest).toBe(true)
    model.setTitle('An edit')
    const after = model.getSnapshot()
    expect(firstLevelProgress(after.document, after.revision, completed)).toMatchObject({ previewLoaded: false, playtestOutdated: true, done: { playtest: false } })
    expect(acceptFirstLevelPlaytest(after.document, after.revision, null, completed)).toBeNull()
    model.undo()
    const undone = model.getSnapshot()
    expect(undone.document).toBe(before.document)
    expect(firstLevelProgress(undone.document, undone.revision, completed).done.playtest).toBe(false)
    expect(acceptFirstLevelPlaytest(undone.document, undone.revision, null, completed)).toBeNull()
  })

  it('rejects a different document with the same revision and retains a current completion when reopened', () => {
    const document = starterSheet()
    const completed = { document, revision: 7, status: 'completed' as const }
    expect(acceptFirstLevelPlaytest(structuredClone(document), 7, null, completed)).toBeNull()
    expect(acceptFirstLevelPlaytest(document, 7, completed, { ...completed, status: 'loaded' })).toBe(completed)
  })

  it.each<FirstLevelSaveState | undefined>([
    undefined,
    { kind: 'ready', dirty: true, revision: 3 },
    { kind: 'saving', dirty: false, revision: 3 },
    { kind: 'error', dirty: false, revision: 3 },
    { kind: 'conflict', dirty: false, revision: 3 },
    { kind: 'ready', dirty: false, revision: 3, sessionValid: false },
    { kind: 'ready', dirty: false, revision: -1 },
  ])('keeps save incomplete without an active acknowledgement of current content: %j', save => {
    expect(firstLevelProgress(starterSheet(), 3, null, save).done.save).toBe(false)
  })

  it('accepts an unchanged server acknowledgement, then drops it when edits become dirty', () => {
    const document = starterSheet()
    const save = { kind: 'ready' as const, dirty: false, revision: 4 }
    const complete = { document, revision: 2, status: 'completed' as const }
    expect(firstLevelProgress(document, 2, complete, save)).toMatchObject({ complete: 5, next: null })
    expect(firstLevelProgress(document, 2, complete, { ...save, dirty: true })).toMatchObject({ complete: 4, next: 'save' })
  })
})
