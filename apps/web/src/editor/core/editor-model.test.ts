import { webLevelV2, importLegacyPaint, importLegacyRectangle } from './web-test-documents'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { COMPONENTS, canonicalJson, validateLevelV2, markedShoreBounds } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { analyzeResize } from './resize-analysis'
import { blankSheet } from '../view/browser-draft'
import { gridLine, gridRectangle } from './grid'

function placeLegacy(editor: EditorModel, kind: 'railPlatform' | 'tiltElevator', point: {x: number; y: number}) {
  const id = editor.place(kind, point), document = editor.getSnapshot().document
  editor.replace({ ...document, entities: document.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, activation: { x: point.x, y: point.y - Math.min(2, point.y), width: item.width, height: Math.min(2, point.y) } } : item) })
  return id
}
function model() { let next = 0; return new EditorModel(webLevelV2(), () => `test-${++next}`) }

describe('transactional grid editing', () => {
  it('interpolates a drag into one reversible stroke without no-op history', () => {
    const editor = model(); const before = canonicalJson(editor.getSnapshot().document)
    editor.paint([{ x: 4, y: 4 }, { x: 8, y: 4 }], { layer: 'terrain', value: 'solid' })
    for (let x = 4; x <= 8; x++) expect(editor.getSnapshot().document.terrain[4 * 32 + x]).toBe('solid')
    expect(editor.getSnapshot().revision).toBe(1)
    expect(editor.paint([{ x: 4, y: 4 }], { layer: 'terrain', value: 'solid' })).toBe(false)
    editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    editor.redo(); expect(editor.getSnapshot().document.terrain[4 * 32 + 6]).toBe('solid')
  })
  it('rejects a stroke touching a spawn atomically and preserves redo on failure', () => {
    const editor = model()
    editor.setTitle('A fold'); editor.undo()
    const before = editor.getSnapshot()
    expect(() => editor.paint([{ x: 0, y: 12 }, { x: 3, y: 12 }], { layer: 'terrain', value: 'solid' })).toThrow()
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.redo()).toBe(true)
    expect(editor.getSnapshot().document.title).toBe('A fold')
  })
  it('clears a connected imported decoration region without altering collision or crossing its boundary', () => {
    const editor = model()
    importLegacyRectangle(editor, { x: 2, y: 2, width: 5, height: 5 }, { layer: 'back', value: 'cloud' })
    importLegacyPaint(editor, [{ x: 8, y: 3 }], { layer: 'back', value: 'star' })
    editor.fill({ x: 3, y: 3 }, { layer: 'back', value: 'none' })
    const document = editor.getSnapshot().document
    expect(document.decorations.back.filter(value => value === 'cloud')).toHaveLength(0)
    expect(document.decorations.back[3 * 32 + 8]).toBe('star')
    expect(document.decorations.back[0]).toBe('none')
    expect(document.terrain[3 * 32 + 3]).toBe('empty')
    editor.undo(); expect(editor.getSnapshot().document.decorations.back[3 * 32 + 3]).toBe('cloud')
  })
  it('bounds grid tools and keeps reverse lines/rectangles coherent', () => {
    expect(gridLine({ x: 2, y: 1 }, { x: 2, y: 4 })).toEqual([{ x: 2, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 }])
    expect(gridRectangle({ x: 5, y: 7 }, { x: 2, y: 3 })).toEqual({ x: 2, y: 3, width: 4, height: 5 })
    expect(() => gridLine({ x: 0, y: 0 }, { x: 1e9, y: 0 })).toThrow()
  })
})

describe('component and signal commands', () => {
  it('previews final component, track, activation and channels without touching document or history', () => {
    for (const kind of ['rhythmLock', 'railPlatform', 'tiltElevator'] as const) {
      const editor = new EditorModel(blankSheet(), () => 'placed')
      const before = editor.getSnapshot()
      const preview = editor.previewPlacement(kind, { x: 7, y: 9 })
      expect(preview.valid, kind).toBe(true)
      expect(editor.getSnapshot()).toBe(before)
      expect(before.document.channels).toEqual([])
      expect(before.undoLabel).toBeNull()
      if (!preview.valid) continue
      const id = editor.place(kind, { x: 7, y: 9 })
      const placed = editor.getSnapshot().document.entities.find(item => item.id === id)!
      expect({ ...preview.entity, id: placed.id, binding: placed.binding }).toEqual(placed)
      expect(editor.getSnapshot().revision).toBe(1)
      expect(editor.getSnapshot().undoLabel).toBe(`Place ${COMPONENTS[kind].label}`)
      editor.undo()
      expect(editor.getSnapshot().document).toEqual(before.document)
    }
  })

  it('returns placement failures as readable text without adding a transaction', () => {
    const editor = new EditorModel(blankSheet())
    const before = editor.getSnapshot()
    expect(editor.previewPlacement('railPlatform', { x: 31, y: 0 })).toMatchObject({ valid: false, reason: expect.stringMatching(/track cell/i) })
    expect(editor.previewPlacement('checkpoint', { x: -1, y: 5 })).toMatchObject({ valid: false, reason: expect.stringMatching(/inside this map/i) })
    expect(editor.getSnapshot()).toBe(before)
  })

  it('previews moving unique objects with stable IDs and one reversible move', () => {
    for (const kind of ['playerSpawn', 'goal'] as const) {
      const editor = new EditorModel(blankSheet(), () => 'unique')
      const id = editor.place(kind, { x: 4, y: 8 })
      const before = editor.getSnapshot()
      const preview = editor.previewPlacement(kind, { x: 8, y: 8 })
      expect(preview).toMatchObject({ valid: true, existingEntityId: id, entity: { id, x: 8, y: 8 } })
      expect(editor.getSnapshot()).toBe(before)
      expect(editor.place(kind, { x: 8, y: 8 })).toBe(id)
      expect(editor.getSnapshot().document.entities.filter(item => item.kind === kind)).toHaveLength(1)
      expect(editor.getSnapshot().revision).toBe(before.revision + 1)
      editor.undo()
      expect(editor.getSnapshot().document).toEqual(before.document)
    }
  })

  it('starts a fixed floor sensor with a standard shore at its feet instead of above the traveller', () => {
    const editor = model()
    const id = editor.place('rhythmLock', { x: 8, y: 11 })
    expect(editor.getSnapshot().document.entities.find(item => item.id === id)?.activation).toEqual({ x: 6, y: 10, width: 3, height: 2 })
    const before = editor.getSnapshot().document
    editor.placeMarkedShore(id, { x: 4, y: 8 })
    expect(editor.getSnapshot().document.entities.find(item => item.id === id)).toMatchObject({ x: 8, y: 11, activation: { x: 4, y: 8, width: 3, height: 2 } })
    editor.undo()
    expect(editor.getSnapshot().document).toEqual(before)
  })

  it('authors and roundtrips a whole compass disc with cardinal choices and shore activation', () => {
    const editor = model()
    const id = editor.place('compassBridge', { x: 8, y: 3 })
    const initial = editor.getSnapshot().document.entities.find(e => e.id === id)!
    expect(initial).toMatchObject({ width: 8, height: 8, track: [], parameters: { direction: 'north', toleranceDegrees: 30, dwellMs: 1000 } })
    expect(editor.getSnapshot().document.channels[0].source).toBe('heading')
    for (const direction of ['north', 'east', 'south', 'west']) editor.parameters(id, { direction })
    editor.parameters(id, { toleranceDegrees: 40, dwellMs: 1500 })
    const beforeMove = canonicalJson(editor.getSnapshot().document)
    editor.move([id], 2, 0)
    expect(editor.getSnapshot().document.entities.find(e => e.id === id)?.activation?.x).toBe(initial.activation!.x + 2)
    editor.undo()
    expect(canonicalJson(editor.getSnapshot().document)).toBe(beforeMove)
    const saved = editor.getSnapshot()
    expect(() => editor.parameters(id, { direction: 'diagonal' })).toThrow()
    expect(editor.getSnapshot()).toBe(saved)
    expect(() => editor.paint([{ x: 9, y: 4 }], { layer: 'terrain', value: 'solid' })).toThrow()
    const campaign = JSON.parse(readFileSync('../mobile/assets/levels/north-garden.v2.json', 'utf8'))
    const imported = new EditorModel(campaign)
    const reopened = new EditorModel(JSON.parse(canonicalJson(imported.getSnapshot().document)))
    expect(canonicalJson(reopened.getSnapshot().document)).toBe(canonicalJson(campaign))
    expect(validateLevelV2(reopened.getSnapshot().document, 'playable')).toEqual([])
  })

  it('places current spikes and preserves legacy spikes through editing and undo', () => {
    const document = webLevelV2()
    const legacy = { id: 'legacy-spike', kind: 'spikeUp' as const, definitionVersion: 1 as const,
      x: 4, y: 6, width: 1, height: 1, rotation: 0 as const, parameters: {}, binding: null, activation: null, track: [] }
    const editor = new EditorModel({ ...document, entities: [...document.entities, legacy] }, () => 'new-spike')
    editor.paint([{ x: 5, y: 7 }, { x: 6, y: 7 }], { layer: 'terrain', value: 'solid' })
    const id = editor.place('spikeUp', { x: 6, y: 6 })
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === id)?.definitionVersion).toBe(2)
    editor.move(['legacy-spike'], 1, 0)
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === 'legacy-spike')?.definitionVersion).toBe(1)
    editor.undo()
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === 'legacy-spike')).toEqual(legacy)
    expect(validateLevelV2(editor.getSnapshot().document, 'playable')).toEqual([])
  })

  it('authors rhythm locks with pulse defaults, editable timing and ordinary gate links', () => {
    const editor = model()
    const rhythm = editor.place('rhythmLock', { x: 5, y: 6 })
    const gate = editor.place('gate', { x: 12, y: 9 })
    const authored = editor.getSnapshot().document.entities.find(entity => entity.id === rhythm)!
    expect(authored.parameters).toEqual({ beats: 3, intervalMs: 600, toleranceMs: 200, latch: true })
    expect(editor.getSnapshot().document.channels).toEqual([{ id: authored.binding, source: 'audioPulse', fallback: 'pulse' }])
    editor.parameters(rhythm, { beats: 4, intervalMs: 800, toleranceMs: 100, latch: false })
    editor.connect({ from: rhythm, output: 'active', to: gate, input: 'open' })
    expect(validateLevelV2(editor.getSnapshot().document, 'playable')).toEqual([])
    const before = editor.getSnapshot()
    expect(() => editor.parameters(rhythm, { beats: 1 })).toThrow()
    expect(editor.getSnapshot()).toBe(before)
    expect(before.document.entities.find(entity => entity.id === rhythm)?.parameters).toEqual({ beats: 4, intervalMs: 800, toleranceMs: 100, latch: false })
  })

  it('places sensor components with shared channels and moves footprints, tracks and activation together', () => {
    const editor = model()
    const first = editor.place('railPlatform', { x: 4, y: 7 })
    editor.place('railPlatform', { x: 18, y: 7 })
    expect(editor.getSnapshot().document.channels).toHaveLength(1)
    const previous = editor.getSnapshot().document.entities.find(entity => entity.id === first)!
    editor.move([first], 1, -1)
    const moved = editor.getSnapshot().document.entities.find(entity => entity.id === first)!
    expect(moved.x).toBe(previous.x + 1)
    expect(markedShoreBounds(moved)!.y).toBe(markedShoreBounds(previous)!.y - 1)
    expect(moved.track[1].x).toBe(previous.track[1].x + 1)
    editor.undo(); expect(editor.getSnapshot().document.entities.find(entity => entity.id === first)).toEqual(previous)
    expect(() => editor.move([first], -20, 0)).toThrow()
  })

  it.each(['tiltElevator'] as const)('saves %s boarding areas with moved starts and edited tracks', kind => {
    const editor = model()
    const id = placeLegacy(editor, kind, { x: 8, y: 9 })
    const initial = editor.getSnapshot().document.entities.find(entity => entity.id === id)!
    expect(initial.activation).toEqual({ x: 8, y: 7, width: 3, height: 2 })
    expect(editor.getSnapshot().document.channels[0].source).toBe('tiltY')
    editor.move([id], 1, 1)
    const moved = editor.getSnapshot().document.entities.find(entity => entity.id === id)!
    expect(moved.activation).toEqual({ x: 9, y: 8, width: 3, height: 2 })
    expect(moved.track).toEqual(initial.track.map(point => ({ x: point.x + 1, y: point.y + 1 })))
    const axis = 'y'
    const first = { ...moved.track[0], [axis]: moved.track[0][axis] + 1 }
    editor.editEntity(id, { track: [first, ...moved.track.slice(1)] })
    const edited = editor.getSnapshot().document.entities.find(entity => entity.id === id)!
    expect({ x: edited.x, y: edited.y }).toEqual(first)
    expect(edited.activation![axis]).toBe(moved.activation![axis] + 1)
    expect(edited.track.slice(1)).toEqual(moved.track.slice(1))
    const serialised = canonicalJson(editor.getSnapshot().document)
    expect(canonicalJson(new EditorModel(JSON.parse(serialised)).getSnapshot().document)).toBe(serialised)
    editor.undo(); expect(editor.getSnapshot().document.entities.find(entity => entity.id === id)).toEqual(moved)
    editor.redo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(serialised)
    editor.editEntity(id, { width: 4 })
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === id)?.activation?.width).toBe(4)
  })

  it('rejects folded-back vehicle routes atomically and gives top-edge placement a usable boarding area', () => {
    const editor = model()
    const id = editor.place('tiltElevator', { x: 5, y: 8 })
    const before = editor.getSnapshot()
    expect(() => editor.editEntity(id, { track: [{ x: 5, y: 8 }, { x: 5, y: 13 }, { x: 5, y: 11 }] })).toThrow(/one direction/)
    expect(editor.getSnapshot()).toBe(before)
    const top = editor.place('tiltElevator', { x: 19, y: 0 })
    const elevator = editor.getSnapshot().document.entities.find(entity => entity.id === top)!
    expect(elevator.activation).toBeNull()
    expect(markedShoreBounds(elevator)).toEqual({ x: 19, y: -4, width: 3, height: 5 })
    expect(elevator.track.every(point => point.y >= 0)).toBe(true)
  })

  it('retains a custom travelling area and explicit same-transaction replacement', () => {
    const editor = model(); const id = placeLegacy(editor, 'tiltElevator', { x: 6, y: 9 })
    editor.editEntity(id, { activation: { x: 5, y: 6, width: 5, height: 3 } })
    editor.editEntity(id, { width: 4 })
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === id)?.activation).toEqual({ x: 5, y: 6, width: 5, height: 3 })
    editor.editEntity(id, { track: [{ x: 7, y: 9 }, { x: 7, y: 12 }], activation: { x: 7, y: 7, width: 4, height: 2 } })
    expect(editor.getSnapshot().document.entities.find(entity => entity.id === id)?.activation).toEqual({ x: 7, y: 7, width: 4, height: 2 })
  })

  it('authors prism bridges with a shore input and permanent-success parameters', () => {
    const editor = model(); const id = editor.place('prismBridge', { x: 12, y: 7 })
    const prism = editor.getSnapshot().document.entities.find(entity => entity.id === id)!
    expect(prism).toMatchObject({ width: 6, height: 3, track: [], parameters: { target: 0, tolerance: 150, dwellMs: 800 }, activation: { x: 9, y: 8, width: 3, height: 2 } })
    expect(editor.getSnapshot().document.channels[0].source).toBe('relativeRotation')
    expect(() => editor.parameters(id, { latch: false })).toThrow()
    expect(validateLevelV2(editor.getSnapshot().document, 'playable')).toEqual([])
  })
  it('deletes components, orphaned channels and affected links in one undo operation', () => {
    const editor = model()
    const prism = editor.place('rhythmLock', { x: 5, y: 6 })
    const gate = editor.place('gate', { x: 12, y: 9 })
    editor.connect({ from: prism, output: 'active', to: gate, input: 'open' })
    const before = canonicalJson(editor.getSnapshot().document)
    editor.remove([prism])
    expect(editor.getSnapshot().document.links).toHaveLength(0)
    expect(editor.getSnapshot().document.channels).toHaveLength(0)
    editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
  })
  it('erases a whole multi-cell component and its links when any footprint cell is touched', () => {
    const editor = model()
    const prism = editor.place('rhythmLock', { x: 5, y: 6 })
    const gate = editor.place('gate', { x: 12, y: 9 })
    editor.connect({ from: prism, output: 'active', to: gate, input: 'open' })
    const before = canonicalJson(editor.getSnapshot().document)
    editor.erase([{ x: 12, y: 11 }])
    expect(editor.getSnapshot().document.entities.some(entity => entity.id === gate)).toBe(false)
    expect(editor.getSnapshot().document.links).toHaveLength(0)
    editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    editor.erase([{ x: 12, y: 11 }], 'front')
    expect(editor.getSnapshot().document.entities.some(entity => entity.id === gate)).toBe(true)
  })
  it('copies internal links to fresh IDs, excludes external links and reuses processed channels', () => {
    const editor = model()
    const prism = editor.place('rhythmLock', { x: 3, y: 4 })
    const gate = editor.place('gate', { x: 6, y: 4 })
    const external = editor.place('gate', { x: 10, y: 4 })
    editor.connect({ from: prism, output: 'active', to: gate, input: 'open' })
    editor.connect({ from: prism, output: 'active', to: external, input: 'open' })
    const clipboard = editor.copyEntities([prism, gate])
    expect(clipboard.links).toHaveLength(1)
    const ids = editor.paste(clipboard, { x: 18, y: 4 })
    const document = editor.getSnapshot().document
    const copiedLink = document.links.find(link => ids.includes(link.from))!
    expect(ids).not.toContain(prism)
    expect(ids).toContain(copiedLink.to)
    expect(copiedLink.to).not.toBe(gate)
    expect(document.channels).toHaveLength(1)
    editor.undo(); expect(editor.getSnapshot().document.entities.some(entity => ids.includes(entity.id))).toBe(false)
    editor.redo(); expect(validateLevelV2(editor.getSnapshot().document)).toEqual([])
  })
  it('replaces a connected input atomically and rejects invalid types without losing the old link', () => {
    const editor = model()
    const first = editor.place('rhythmLock', { x: 3, y: 4 })
    const second = editor.place('stabilityBridge', { x: 8, y: 4 })
    const pulse = editor.place('resonanceSwitch', { x: 12, y: 4 })
    const gate = editor.place('gate', { x: 18, y: 4 })
    editor.connect({ from: first, output: 'active', to: gate, input: 'open' })
    editor.connect({ from: second, output: 'active', to: gate, input: 'open' })
    expect(editor.getSnapshot().document.links).toHaveLength(1)
    expect(editor.getSnapshot().document.links[0].from).toBe(second)
    expect(() => editor.connect({ from: pulse, output: 'pulse', to: gate, input: 'open' })).toThrow()
    expect(editor.getSnapshot().document.links[0].from).toBe(second)
    editor.undo(); expect(editor.getSnapshot().document.links[0].from).toBe(first)
  })
  it('previews replacement without allocating IDs, notifying or changing history and commits once', () => {
    let ids = 0
    const editor = new EditorModel(webLevelV2(), () => `preview-test-${++ids}`)
    const first = editor.place('rhythmLock', { x: 3, y: 4 }), second = editor.place('stabilityBridge', { x: 8, y: 4 }), gate = editor.place('gate', { x: 18, y: 4 })
    editor.connect({ from: first, output: 'active', to: gate, input: 'open' })
    const before = editor.getSnapshot(), allocated = ids
    let notices = 0
    editor.subscribe(() => { notices++ })
    const proposed = { from: second, output: 'active', to: gate, input: 'open' }
    expect(editor.previewConnection(proposed)).toEqual({ valid: true, replaced: before.document.links[0], alreadyConnected: false })
    expect(editor.previewConnection(proposed).valid).toBe(true)
    expect(editor.getSnapshot()).toBe(before); expect(ids).toBe(allocated); expect(notices).toBe(0)
    editor.connect(proposed)
    expect(editor.getSnapshot().revision).toBe(before.revision + 1); expect(notices).toBe(1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(editor.getSnapshot().document.links[0].from).toBe(second)
    const connected = editor.getSnapshot(), currentIds = ids
    expect(editor.previewConnection(proposed)).toMatchObject({ valid: true, alreadyConnected: true })
    expect(editor.connect(proposed)).toBe(false); expect(editor.getSnapshot()).toBe(connected); expect(ids).toBe(currentIds)
  })
  it('rejects preview cycles and incompatible ports while retaining the current input and redo', () => {
    const editor = model(), first = editor.place('rhythmLock', { x: 3, y: 4 }), second = editor.place('stabilityBridge', { x: 8, y: 4 }), pulse = editor.place('resonanceSwitch', { x: 12, y: 4 })
    editor.connect({ from: first, output: 'active', to: second, input: 'enabled' })
    editor.setTitle('Later name'); editor.undo()
    const before = editor.getSnapshot()
    expect(editor.previewConnection({ from: second, output: 'active', to: first, input: 'enabled' })).toMatchObject({ valid: false, reason: expect.stringContaining('acyclic') })
    expect(editor.previewConnection({ from: pulse, output: 'pulse', to: second, input: 'enabled' })).toMatchObject({ valid: false, replaced: before.document.links[0], reason: expect.stringContaining('same signal type') })
    expect(editor.previewConnection({ from: first, output: 'missing', to: second, input: 'enabled' })).toMatchObject({ valid: false, reason: expect.stringContaining('Unknown source or target port') })
    expect(editor.getSnapshot()).toBe(before); expect(editor.redo()).toBe(true)
  })
  it('enforces source fan-out in previews while allowing an unchanged eighth connection', () => {
    const editor = model(), source = editor.place('rhythmLock', { x: 3, y: 4 })
    const gates = Array.from({ length: 9 }, (_, index) => editor.place('gate', { x: 2 + index * 3, y: 8 }))
    for (const to of gates.slice(0, 8)) editor.connect({ from: source, output: 'active', to, input: 'open' })
    const before = editor.getSnapshot()
    expect(editor.previewConnection({ from: source, output: 'active', to: gates[8], input: 'open' })).toMatchObject({ valid: false, reason: expect.stringContaining('at most eight links') })
    expect(editor.previewConnection({ from: source, output: 'active', to: gates[7], input: 'open' })).toMatchObject({ valid: true, alreadyConnected: true })
    expect(editor.getSnapshot()).toBe(before)
  })
  it('moves unique starts instead of duplicating them and rejects unsafe parameter values', () => {
    const editor = model()
    editor.place('playerSpawn', { x: 3, y: 12 })
    expect(editor.getSnapshot().document.entities.filter(entity => entity.kind === 'playerSpawn')).toHaveLength(1)
    const rail = editor.place('railPlatform', { x: 4, y: 6 })
    const before = editor.getSnapshot()
    expect(() => editor.parameters(rail, { speed: Infinity })).toThrow()
    expect(editor.getSnapshot()).toBe(before)
  })
})

describe('history, regional clipboard and resize', () => {
  it('analyzes full component, track, activation and travelling footprints without editing history', () => {
    const editor = new EditorModel(blankSheet(), () => crypto.randomUUID())
    const body = editor.place('checkpoint', { x: 20, y: 10 })
    const track = editor.place('railPlatform', { x: 8, y: 8 })
    const shore = editor.place('rhythmLock', { x: 8, y: 11 })
    editor.editEntity(shore, { activation: { x: 18, y: 9, width: 3, height: 2 } })
    const elevator = placeLegacy(editor, 'tiltElevator', { x: 2, y: 8 })
    editor.editEntity(elevator, { activation: { x: 2, y: 6, width: 17, height: 2 } })
    const before = editor.getSnapshot()
    const analysis = analyzeResize(before.document, 16, 12)
    expect(analysis.blockers).toEqual(expect.arrayContaining([
      expect.objectContaining({ entityId: body, reason: 'Component exceeds proposed bounds' }),
      expect.objectContaining({ entityId: track, reason: 'Movement track footprint exceeds proposed bounds' }),
      expect.objectContaining({ entityId: shore, reason: 'Activation area exceeds proposed bounds' }),
      expect.objectContaining({ entityId: elevator, reason: 'Travelling activation area exceeds proposed bounds' }),
    ]))
    expect(analysis.minimumWidth).toBe(21)
    expect(analysis.minimumHeight).toBe(12)
    expect(editor.getSnapshot()).toBe(before)
    expect(() => editor.resize(16, 12)).toThrow()
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.resize(analysis.minimumWidth, analysis.minimumHeight)).toBe(true)
  })

  it('counts only cropped nonempty terrain and each decoration layer and respects dimension limits', () => {
    const editor = new EditorModel(blankSheet())
    editor.paint([{ x: 20, y: 9 }], { layer: 'terrain', value: 'solid' })
    editor.paint([{ x: 4, y: 4 }], { layer: 'terrain', value: 'solid' })
    importLegacyPaint(editor, [{ x: 21, y: 8 }], { layer: 'back', value: 'cloud' })
    importLegacyPaint(editor, [{ x: 21, y: 8 }], { layer: 'front', value: 'star' })
    importLegacyPaint(editor, [{ x: 22, y: 7 }], { layer: 'front', value: 'star' })
    const before = editor.getSnapshot()
    expect(analyzeResize(before.document, 16, 12).cropped).toEqual({ terrain: 1, back: 1, front: 2 })
    expect(analyzeResize(before.document, 128, 64)).toMatchObject({ minimumWidth: 16, minimumHeight: 12, cropped: { terrain: 0, back: 0, front: 0 }, blockers: [] })
    expect(() => analyzeResize(before.document, 15, 12)).toThrow(/16,384/)
    expect(() => analyzeResize(before.document, 128, 129)).toThrow(/16,384/)
    expect(editor.getSnapshot()).toBe(before)
  })

  it('resizes all layers as one reversible transaction and treats unchanged dimensions as a no-op', () => {
    const editor = new EditorModel(blankSheet())
    editor.paint([{ x: 20, y: 9 }], { layer: 'terrain', value: 'solid' })
    importLegacyPaint(editor, [{ x: 21, y: 8 }], { layer: 'back', value: 'cloud' })
    importLegacyPaint(editor, [{ x: 22, y: 7 }], { layer: 'front', value: 'star' })
    const before = editor.getSnapshot()
    expect(editor.resize(32, 18)).toBe(false)
    expect(editor.getSnapshot()).toBe(before)
    expect(editor.resize(16, 12)).toBe(true)
    const after = editor.getSnapshot()
    expect(after.revision).toBe(before.revision + 1)
    expect(after.undoLabel).toBe('Resize map')
    expect(after.document.dimensions).toMatchObject({ width: 16, height: 12 })
    expect(editor.resize(16, 12)).toBe(false)
    expect(editor.getSnapshot()).toBe(after)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(editor.getSnapshot().document).toEqual(after.document)
  })
  it('copies tiles and complete components together and preserves all layers on undo', () => {
    const editor = model()
    editor.paintRectangle({ x: 2, y: 4, width: 4, height: 1 }, { layer: 'terrain', value: 'solid' })
    editor.place('checkpoint', { x: 3, y: 3 })
    const clipboard = editor.copyRegion({ x: 2, y: 3, width: 4, height: 2 })
    editor.paste(clipboard, { x: 20, y: 3 })
    expect(editor.getSnapshot().document.terrain[4 * 32 + 20]).toBe('solid')
    expect(editor.getSnapshot().document.entities.some(entity => entity.kind === 'checkpoint' && entity.x === 21)).toBe(true)
    editor.undo(); expect(editor.getSnapshot().document.terrain[4 * 32 + 20]).toBe('empty')
  })
  it('grows without shifting content and rejects a crop that strands entities or tracks', () => {
    const editor = model()
    importLegacyPaint(editor, [{ x: 4, y: 4 }], { layer: 'back', value: 'star' })
    editor.resize(64, 32)
    expect(editor.getSnapshot().document.decorations.back[4 * 64 + 4]).toBe('star')
    expect(editor.getSnapshot().document.terrain[20 * 64 + 50]).toBe('empty')
    const previous = editor.getSnapshot()
    expect(() => editor.resize(16, 12)).toThrow()
    expect(editor.getSnapshot()).toBe(previous)
  })
  it('bounds history, emits stable snapshots and keeps published state immutable', () => {
    const editor = model(); let notifications = 0
    const unsubscribe = editor.subscribe(() => notifications++)
    const initial = editor.getSnapshot()
    expect(editor.getSnapshot()).toBe(initial)
    for (let i = 0; i < 60; i++) editor.setTitle(`Fold ${i}`)
    expect(notifications).toBe(60)
    unsubscribe()
    let count = 0; while (editor.undo()) count++
    expect(count).toBeLessThanOrEqual(EditorModel.maxHistoryEntries - 1)
    expect(Object.isFrozen(editor.getSnapshot().document.terrain)).toBe(true)
    editor.setTitle('A new branch')
    expect(editor.redo()).toBe(false)
  })
})

describe('folding bridge authoring', () => {
  it('edits hinge direction and length, preserves export identity and undo, and protects its sweep', () => {
    const editor = model()
    const id = editor.place('foldingBridge', { x: 8, y: 10 })
    editor.parameters(id, { foldDirection: 'left' })
    editor.editEntity(id, { width: 6, activation: { x: 14, y: 9, width: 3, height: 2 } })
    const edited = editor.getSnapshot().document
    expect(editor.entitiesAt({ x: 13, y: 5 }).map(e => e.id)).toContain(id)
    expect(edited.entities.find(e => e.id === id)).toMatchObject({ kind: 'foldingBridge', width: 6, parameters: { foldDirection: 'left' }, track: [] })
    expect(validateLevelV2(edited)).toEqual([])
    const before = canonicalJson(edited)
    expect(() => editor.paint([{ x: 10, y: 5 }], { layer: 'terrain', value: 'solid' })).toThrow()
    expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    expect(() => editor.move([id], 0, -7)).toThrow()
    editor.undo(); expect(editor.getSnapshot().document.entities.find(e => e.id === id)?.width).toBe(4)
    editor.redo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    const imported = new EditorModel(JSON.parse(before))
    expect(canonicalJson(imported.getSnapshot().document)).toBe(before)
  })
})

describe('reusable alpine themes', () => {
  it('preserves legacy vertical snapshots when changing the authoring theme', () => {
    for(const zone of ['upper','cliff']) {
      const legacy=JSON.parse(readFileSync(`../mobile/assets/levels/alpine-${zone}.region.json`,'utf8'))
      const editor=model()
      editor.replace(legacy)
      editor.setTheme('alpine-snow')
      expect(editor.getSnapshot().document.entities).toEqual(legacy.entities)
      expect(editor.getSnapshot().document.terrain).toEqual(legacy.terrain)
      expect(validateLevelV2(JSON.parse(canonicalJson(editor.getSnapshot().document)),'playable')).toEqual([])
      editor.undo()
      expect(canonicalJson(editor.getSnapshot().document)).toBe(canonicalJson(legacy))
    }
  })
  it('exports shared materials without official mountain plates', () => {
    const web=JSON.parse(readFileSync('public/art/alpine/manifest.json','utf8'))
    const mobile=JSON.parse(readFileSync('../mobile/assets/art/alpine/manifest.json','utf8'))
    expect(Object.keys(web.files).filter(id=>id.startsWith('stage-'))).toEqual([])
    expect(Object.keys(mobile.files).some(id=>id.startsWith('stage-'))).toBe(true)
    for(const name of ['rain-flat','snow-flat','bridge','mirror','receiver','rock-fill']) {
      expect(web.sprites[name]).toEqual(mobile.sprites[name])
      const id=web.sprites[name].asset
      expect(web.files[id].sha256).toBe(mobile.files[id].sha256)
    }
  })
  it('persists an explicit theme as one undoable edit without changing geometry', () => {
    const editor = model(), before = editor.getSnapshot().document
    editor.setTheme('alpine-snow')
    expect(editor.getSnapshot().document.themeId).toBe('alpine-snow')
    expect(editor.getSnapshot().document.assetPackId).toBe('alpine-gouache-v1')
    expect(editor.getSnapshot().document.terrain).toEqual(before.terrain)
    expect(validateLevelV2(JSON.parse(canonicalJson(editor.getSnapshot().document)), 'draft')).toEqual([])
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
    editor.redo(); expect(editor.getSnapshot().document.themeId).toBe('alpine-snow')
    const current = editor.getSnapshot()
    expect(() => editor.setAssetPack('paper-theatre-v1')).toThrow(/only on Mobile/)
    expect(editor.getSnapshot()).toBe(current)
    editor.setAssetPack('round-door-gouache-v1'); expect(editor.getSnapshot().document).not.toHaveProperty('themeId')
    editor.undo(); expect(editor.getSnapshot().document.themeId).toBe('alpine-snow')
    const legacy = { ...webLevelV2() }; delete legacy.themeId
    editor.replace(legacy); expect(editor.getSnapshot().document).not.toHaveProperty('themeId')
  })
  it('imports each horizontal material example with ordinary validation and restores the prior sheet', () => {
    for(const zone of ['rain','snow']) {
      const template=JSON.parse(readFileSync(`public/levels/alpine-${zone}.horizontal.json`,'utf8'))
      expect(validateLevelV2(template, 'playable')).toEqual([])
      const editor=model(), before=canonicalJson(editor.getSnapshot().document)
      editor.replace(template)
      expect(editor.getSnapshot().document.dimensions.height).toBe(18)
      expect(canonicalJson(editor.getSnapshot().document)).toBe(canonicalJson(template))
      editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(before)
    }
  })
})


describe('round-door reusable themes and explicit flame authoring', () => {
  it('theme switches preserve geometry and never create official story actors or hazards', () => {
    for (const theme of ['round-door-pastoral', 'round-door-volcanic'] as const) {
      const editor = model(), before = editor.getSnapshot().document
      editor.setTheme(theme)
      const after = editor.getSnapshot().document
      expect(after.assetPackId).toBe('round-door-gouache-v1')
      expect(after.terrain).toEqual(before.terrain)
      expect(after.entities).toEqual(before.entities)
      expect(validateLevelV2(JSON.parse(canonicalJson(after)), 'draft')).toEqual([])
      editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
    }
  })
  it('horizontal templates use normal V2 validation and roundtrip through undo', () => {
    for (const theme of ['pastoral', 'volcanic']) {
      const example = JSON.parse(readFileSync(`public/levels/round-door-${theme}.horizontal.json`, 'utf8'))
      expect(validateLevelV2(example, 'playable')).toEqual([])
      expect(example.entities.some((e: {kind:string}) => e.kind === 'flameVent')).toBe(true)
      const editor = model(), before = editor.getSnapshot().document
      editor.replace(example)
      expect(canonicalJson(editor.getSnapshot().document)).toBe(canonicalJson(example))
      editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
    }
    const pack = JSON.parse(readFileSync('public/art/round-door/manifest.json', 'utf8'))
    expect(Object.keys(pack.files).sort()).toEqual(['basalt-crumble-v2', 'flame-frames-v1', 'hero-bare-v1', 'hero-cloak-v1', 'hero-motion-v2', 'meadow-village-day-v2', 'mordor-distance-v1', 'orchard-fittings-v1', 'ordinary-ferries-v1', 'rescue-gate-v1', 'shared-mechanisms-v1', 'terrain-props-v1', 'universal-components-v1', 'universal-flames-v1', 'village-props-v2', 'volcanic-props-v2', 'volcanic-spikes-v1'])
    expect(pack.files['shared-mechanisms-v1'].deferred).toBe(true)
    expect(pack.files['ordinary-ferries-v1'].deferred).toBe(true)
    for (const sprite of ['village-day', 'hero-bare-idle', 'volcanic-spikes', 'gate-frame', 'gate-leaf', 'float-deck', 'checkpoint-lamp', 'trail-exit']) expect(pack.sprites[sprite]).toBeDefined()
    for (const sprite of ['front-bare', 'wizard-idle', 'beast-run-0']) expect(pack.sprites[sprite]).toBeUndefined()
  })
})


describe('Folded wind version 2 authoring', () => {
  it('previews and places a full-field wind at the map edge without a separate Shore', () => {
    const editor = new EditorModel(blankSheet())
    const before = editor.getSnapshot(), preview = editor.previewPlacement('windField', { x: 28, y: 0 })
    expect(preview).toMatchObject({ valid: true, entity: { definitionVersion: 2, activation: null, x: 28, y: 0 } })
    expect(editor.getSnapshot()).toBe(before)
    const id = editor.place('windField', { x: 28, y: 0 }), entity = editor.getSnapshot().document.entities.find(item => item.id === id)!
    expect(markedShoreBounds(entity)).toEqual({ x: 28, y: 0, width: 4, height: 3 })
    expect(editor.getSnapshot().document.channels.find(channel => channel.id === entity.binding)?.source).toBe('tiltX')
    expect(() => editor.placeMarkedShore(id, { x: 2, y: 2 })).toThrow(/Marked shore/)
    expect(editor.getSnapshot().revision).toBe(1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
  })

  it('changes direction and tilt binding in exactly one reversible transaction', () => {
    const editor = model(), id = editor.place('windField', { x: 8, y: 5 })
    const before = editor.getSnapshot(), saved = canonicalJson(before.document)
    editor.parameters(id, { axis: 'vertical' })
    const after = editor.getSnapshot(), wind = after.document.entities.find(item => item.id === id)!
    expect(after.revision).toBe(before.revision + 1)
    expect(wind.parameters.axis).toBe('vertical')
    expect(after.document.channels.find(channel => channel.id === wind.binding)?.source).toBe('tiltY')
    expect(after.document.channels.map(channel => channel.source)).toEqual(['tiltY'])
    expect(validateLevelV2(after.document)).toEqual([])
    editor.undo(); expect(canonicalJson(editor.getSnapshot().document)).toBe(saved)
    editor.redo(); expect(editor.getSnapshot().document).toEqual(after.document)
  })

  it('keeps sustained sound bound when its direction changes', () => {
    const editor = model(), id = editor.place('windField', { x: 8, y: 5 })
    editor.bind(id, 'audioLevel')
    const before = editor.getSnapshot().document, binding = before.entities.find(item => item.id === id)!.binding
    editor.parameters(id, { axis: 'vertical' })
    expect(editor.getSnapshot().document.entities.find(item => item.id === id)?.binding).toBe(binding)
    expect(editor.getSnapshot().document.channels).toEqual(before.channels)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
  })

  it('upgrades only one legacy wind while preserving identity, field geometry, force and links', () => {
    const editor = model(), first = editor.place('windField', { x: 8, y: 5 }), second = editor.place('windField', { x: 15, y: 5 })
    const source = editor.place('stabilityBridge', { x: 22, y: 5 })
    editor.connect({ from: source, output: 'active', to: first, input: 'enabled' })
    const placed = editor.getSnapshot().document
    const legacy = { ...placed, channels: placed.channels.map(channel => channel.source === 'tiltX' ? { ...channel, source: 'tiltY' as const } : channel), entities: placed.entities.map(item => item.kind === 'windField' ? { ...item, definitionVersion: 1 as const, activation: { x: 2, y: 11, width: 3, height: 2 }, parameters: { ...item.parameters, force: 720 } } : item) }
    editor.replace(legacy)
    const before = editor.getSnapshot(), original = before.document.entities.find(item => item.id === first)!
    editor.upgradeMovingMechanisms(); expect(editor.getSnapshot()).toBe(before)
    editor.upgradeWindControls(first)
    const after = editor.getSnapshot(), upgraded = after.document.entities.find(item => item.id === first)!
    expect(after.revision).toBe(before.revision + 1)
    expect(upgraded).toEqual({ ...original, definitionVersion: 2, activation: null, binding: expect.any(String) })
    expect(after.document.channels.find(channel => channel.id === upgraded.binding)?.source).toBe('tiltX')
    expect(after.document.entities.find(item => item.id === second)).toEqual(before.document.entities.find(item => item.id === second))
    expect(after.document.links).toEqual(before.document.links)
    expect(legacy.entities.find(item => item.id === first)?.definitionVersion).toBe(1)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before.document)
    editor.redo(); expect(editor.getSnapshot().document).toEqual(after.document)
  })

  it.each(['horizontal', 'vertical'] as const)('preserves an audio binding during a legacy %s wind upgrade', axis => {
    const editor = model(), id = editor.place('windField', { x: 8, y: 5 })
    editor.bind(id, 'audioLevel'); editor.parameters(id, { axis })
    const original = editor.getSnapshot().document
    editor.replace({ ...original, entities: original.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, activation: { x: 2, y: 10, width: 3, height: 2 } } : item) })
    const before = editor.getSnapshot().document
    editor.upgradeWindControls(id)
    expect(editor.getSnapshot().document.channels).toEqual(before.channels)
    expect(editor.getSnapshot().document.entities.find(item => item.id === id)?.binding).toBe(before.entities.find(item => item.id === id)?.binding)
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
  })

  it('keeps the full field derived after geometry edits, copy and map-boundary translation', () => {
    const editor = model(), id = editor.place('windField', { x: 8, y: 5 })
    editor.editEntity(id, { x: 9, y: 6, width: 6, height: 5 })
    const copy = editor.paste(editor.copyEntities([id]), { x: 20, y: 4 })[0]
    editor.resize({ originX: -2, originY: -1, width: 36, height: 20 })
    const wind = editor.getSnapshot().document.entities.find(item => item.id === copy)!
    expect(wind).toMatchObject({ x: 22, y: 5, width: 6, height: 5, definitionVersion: 2, activation: null })
    expect(markedShoreBounds(wind)).toEqual({ x: 22, y: 5, width: 6, height: 5 })
    expect(validateLevelV2(editor.getSnapshot().document)).toEqual([])
    editor.undo(); expect(editor.getSnapshot().document.entities.find(item => item.id === copy)).toMatchObject({ x: 20, y: 4, activation: null })
  })
})


describe('directional slide authoring', () => {
  it('creates V2 Both slides and upgrades only the selected legacy reach with undo', () => {
    const editor = model(), first = editor.place('slideZone', { x: 0, y: 4 }), second = editor.place('slideZone', { x: 16, y: 4 })
    expect(editor.getSnapshot().document.entities.find(item => item.id === first)).toMatchObject({ definitionVersion: 2, parameters: { speed: 360, direction: 'both' } })
    const latest = editor.getSnapshot().document
    const legacy = { ...latest, entities: latest.entities.map(item => item.kind === 'slideZone' ? { ...item, definitionVersion: 1 as const, parameters: { speed: 400 } } : item) }
    editor.replace(legacy)
    editor.setTheme('glowworm-cave')
    expect(editor.getSnapshot().document.entities.filter(item => item.kind === 'slideZone').every(item => item.definitionVersion === 1)).toBe(true)
    const before = editor.getSnapshot().document, original = before.entities.find(item => item.id === first)!
    editor.upgradeSlideControls(first)
    const after = editor.getSnapshot().document
    expect(after.entities.find(item => item.id === first)).toEqual({ ...original, definitionVersion: 2, parameters: { speed: 400, direction: 'right' } })
    expect(after.entities.find(item => item.id === second)).toEqual(before.entities.find(item => item.id === second))
    expect(after.channels).toEqual(before.channels)
    expect(after.links).toEqual(before.links)
    expect(legacy.entities.find(item => item.id === first)?.parameters).toEqual({ speed: 400 })
    expect(editor.getSnapshot().undoLabel).toBe('Upgrade slide controls')
    editor.undo(); expect(editor.getSnapshot().document).toEqual(before)
    editor.redo(); expect(editor.getSnapshot().document).toEqual(after)
    editor.parameters(first, { direction: 'left' }); expect(validateLevelV2(editor.getSnapshot().document)).toEqual([])
    expect(() => editor.parameters(second, { direction: 'both' })).toThrow()
    const restored = new EditorModel(before)
    expect(restored.getSnapshot().document).toEqual(before)
  })
})
