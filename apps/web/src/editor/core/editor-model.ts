import { LEVEL_THEMES, CHANNELS, COMPONENTS, V2_LIMITS, LevelValidationError, canonicalJson, componentDefaults, parseLevelV2, validateLevelV2, isMovingMarkedShore, isWindFieldControl } from '@journalocracy/contracts'
import type { LevelThemeId, ChannelSource, ComponentKind, DecorationKind, GridPoint, GridRect, LevelChannel, LevelDocumentV2, LevelEntity, ParameterValue, SignalLink, TerrainKind, ValidationIssue } from '@journalocracy/contracts'
import { contains, gridLine, rectangleCells } from './grid'
import { analyzeResize, resizedDocument, type ResizeAnalysis, type ResizeTarget } from './resize-analysis'
import { normalizePlacementSize, type PlacementSize } from './placement-config'
import { assertNewComponent, assertNewDecoration, authoringComponents, blankThemeSheet, type ThemeProfile } from '../authoring-policy'
import { assertWebAvailable } from '../web-availability'
import { assertSpikeAttachments, isSpike, lowArchSolidRects, resolveSpikePlacement, type SolidRect } from './spike-attachment'

type Mutable<T> = T extends readonly (infer U)[] ? Mutable<U>[] : T extends object ? { -readonly [K in keyof T]: Mutable<T[K]> } : T
type Draft = Mutable<LevelDocumentV2>
export type PaintBrush = { readonly layer: 'terrain'; readonly value: TerrainKind } | { readonly layer: 'back' | 'front'; readonly value: DecorationKind }
/** Authoring default only: imported activation geometry remains unchanged. */
export const FIXED_MARKED_SHORE = { width: 3, height: 2 } as const
export interface EditorSnapshot {
  readonly document: LevelDocumentV2
  readonly revision: number
  readonly selectedIds: readonly string[]
  readonly undoLabel: string | null
  readonly redoLabel: string | null
  readonly playableIssues: readonly ValidationIssue[]
}
interface HistoryEntry { document: LevelDocumentV2; label: string; bytes: number }
export interface EditorClipboard {
  readonly version: 1
  readonly width: number
  readonly height: number
  readonly terrain: readonly TerrainKind[] | null
  readonly decorations: LevelDocumentV2['decorations'] | null
  readonly entities: readonly LevelEntity[]
  readonly channels: readonly LevelChannel[]
  readonly links: readonly SignalLink[]
}
export type PlacementPreview = { readonly valid: true; readonly entity: LevelEntity; readonly existingEntityId?: string } | { readonly valid: false; readonly reason: string; readonly entity?: LevelEntity; readonly existingEntityId?: string }
export interface ThemeChangePreview {
  readonly sourceRevision: number
  readonly profile: ThemeProfile
  readonly resize: ResizeAnalysis
  readonly retainedComponents: readonly LevelEntity[]
  readonly retainedDecorationCells: number
}
export type MovePreview = { readonly valid: true; readonly entities: readonly LevelEntity[] } | { readonly valid: false; readonly reason: string; readonly entities?: readonly LevelEntity[] }
export type EntityGeometryPatch = Partial<Pick<LevelEntity, 'x' | 'y' | 'width' | 'height' | 'activation' | 'track'>>
export type EntityGeometryPreview = { readonly valid: true; readonly entity: LevelEntity } | { readonly valid: false; readonly reason: string; readonly entity?: LevelEntity }
export type ConnectionPreview = { readonly valid: true; readonly replaced: SignalLink | null; readonly alreadyConnected: boolean } | { readonly valid: false; readonly reason: string; readonly replaced: SignalLink | null }
interface AttachmentPolicy { readonly importing?: boolean; readonly offset?: GridPoint }
function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}
function shift(entity: Mutable<LevelEntity>, dx: number, dy: number) {
  entity.x += dx; entity.y += dy
  if (entity.activation) { entity.activation.x += dx; entity.activation.y += dy }
  for (const point of entity.track) { point.x += dx; point.y += dy }
}
function travellingActivation(kind: ComponentKind) { return kind === 'ferryPlatform' || kind === 'tiltElevator' }
function solidCellOverlap(rect: SolidRect, point: GridPoint): boolean {
  return point.x < rect.right && point.x + 1 > rect.left && point.y < rect.bottom && point.y + 1 > rect.top
}
function layer(document: Draft, brush: PaintBrush): (TerrainKind | DecorationKind)[] {
  return brush.layer === 'terrain' ? document.terrain : document.decorations[brush.layer]
}

/** Transactional document engine. It has no React, Canvas, storage or HTTP API. */
export class EditorModel {
  private history: HistoryEntry[]
  private cursor = 0
  private revision = 0
  private state: EditorSnapshot
  private readonly listeners = new Set<() => void>()
  private readonly idFactory: () => string
  static readonly maxHistoryEntries = 41
  static readonly historyByteBudget = 8 * 1024 * 1024

  constructor(document: LevelDocumentV2 = blankThemeSheet(), idFactory: () => string = () => crypto.randomUUID()) {
    const initial = freeze(parseLevelV2(document))
    this.idFactory = idFactory
    this.history = [{ document: initial, label: 'Initial document', bytes: new TextEncoder().encode(canonicalJson(initial)).length }]
    this.state = this.snapshot(initial, [])
  }

  getSnapshot = (): EditorSnapshot => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener) }

  private snapshot(document: LevelDocumentV2, selectedIds: readonly string[]): EditorSnapshot {
    const existing = new Set(document.entities.map(entity => entity.id))
    return freeze({ document, revision: this.revision, selectedIds: selectedIds.filter(id => existing.has(id)),
      undoLabel: this.cursor > 0 ? this.history[this.cursor].label : null,
      redoLabel: this.cursor + 1 < this.history.length ? this.history[this.cursor + 1].label : null,
      playableIssues: validateLevelV2(document, 'playable') })
  }
  private notify() { for (const listener of this.listeners) listener() }
  private validateCandidate(draft: Draft, policy: AttachmentPolicy = {}): LevelDocumentV2 {
    const parsed = parseLevelV2(draft)
    if (!policy.importing) assertSpikeAttachments(this.state.document, parsed, policy.offset)
    return parsed
  }
  private commit(label: string, edit: (draft: Draft) => void, selectedIds?: readonly string[], policy: AttachmentPolicy = {}): boolean {
    const draft = structuredClone(this.state.document) as Draft
    edit(draft)
    const parsed = this.validateCandidate(draft, policy)
    const serialized = canonicalJson(parsed)
    if (serialized === canonicalJson(this.state.document)) return false
    this.history = this.history.slice(0, this.cursor + 1)
    this.history.push({ document: freeze(parsed), label, bytes: new TextEncoder().encode(serialized).length })
    let bytes = this.history.reduce((total, entry) => total + entry.bytes, 0)
    while (this.history.length > 2 && (this.history.length > EditorModel.maxHistoryEntries || bytes > EditorModel.historyByteBudget)) bytes -= this.history.shift()!.bytes
    this.cursor = this.history.length - 1
    this.revision++
    this.state = this.snapshot(parsed, selectedIds ?? this.state.selectedIds)
    this.notify()
    return true
  }
  select(ids: readonly string[]) {
    this.state = this.snapshot(this.state.document, [...new Set(ids)])
    this.notify()
  }
  undo(): boolean {
    if (this.cursor === 0) return false
    this.cursor--; this.revision++
    this.state = this.snapshot(this.history[this.cursor].document, this.state.selectedIds)
    this.notify(); return true
  }
  redo(): boolean {
    if (this.cursor + 1 === this.history.length) return false
    this.cursor++; this.revision++
    this.state = this.snapshot(this.history[this.cursor].document, this.state.selectedIds)
    this.notify(); return true
  }
  replace(document: LevelDocumentV2) { assertWebAvailable(document); return this.commit('Import level', draft => { delete draft.themeId; delete draft.alpineBackground; Object.assign(draft, structuredClone(document)) }, [], { importing: true }) }
  setTitle(title: string) { return this.commit('Rename level', draft => { draft.title = title }) }
  setTheme(themeId: LevelThemeId) { return this.commit('Change scene', draft => { draft.themeId = themeId; draft.assetPackId = LEVEL_THEMES[themeId].assetPackId; if (draft.assetPackId !== 'alpine-gouache-v1') delete draft.alpineBackground }) }
  setAssetPack(assetPackId: LevelDocumentV2['assetPackId']) { assertWebAvailable({ ...this.state.document, assetPackId }); return this.commit('Change art pack', draft => { draft.assetPackId = assetPackId; delete draft.themeId; delete draft.alpineBackground }) }
  previewThemeChange(profile: ThemeProfile, requestedTarget?: ResizeTarget): ThemeChangePreview {
    const document = this.state.document
    assertWebAvailable({ ...document, ...profile })
    const adoptingAlpine = profile.assetPackId === 'alpine-gouache-v1' && (document.assetPackId !== profile.assetPackId || profile.alpineBackground !== document.alpineBackground)
    const target = requestedTarget ?? { originX: 0, originY: 0, width: adoptingAlpine ? 32 : document.dimensions.width, height: adoptingAlpine ? Math.min(512, document.dimensions.height) : document.dimensions.height }
    // Remove optional presentation fields before applying a target that can change their validity.
    const source = { ...document, ...profile } as Draft
    delete source.alpineBackground
    if (!profile.themeId) delete source.themeId
    const resize = analyzeResize(source, target)
    const proposed = resizedDocument(source, resize)
    if (!resize.blockers.length) parseLevelV2({ ...proposed, ...profile })
    const allowed = authoringComponents(profile.assetPackId)
    return freeze({ sourceRevision: this.state.revision, profile: { ...profile }, resize, retainedComponents: document.entities.filter(entity => !allowed.includes(entity.kind)), retainedDecorationCells: profile.assetPackId in { 'glowworm-gouache-v1': true, 'alpine-gouache-v1': true, 'round-door-gouache-v1': true } ? [...proposed.decorations.back, ...proposed.decorations.front].filter(value => value !== 'none').length : 0 })
  }
  applyThemeChange(preview: ThemeChangePreview): boolean {
    if (preview.sourceRevision !== this.state.revision) throw new Error('The map changed since this preview. Review the theme conversion again.')
    const current = this.previewThemeChange(preview.profile, preview.resize)
    if (current.resize.blockers.length) throw new Error('Theme conversion would strand structural content. Move the listed components or choose another boundary first.')
    return this.commit('Change theme', draft => {
      delete draft.themeId; delete draft.alpineBackground
      Object.assign(draft, structuredClone(resizedDocument(this.state.document, current.resize)), current.profile)
      if (!current.profile.themeId) delete draft.themeId
      if (!current.profile.alpineBackground) delete draft.alpineBackground
    }, undefined, { offset: { x: -current.resize.originX, y: -current.resize.originY } })
  }

  private cellIndex(point: GridPoint, document = this.state.document): number {
    if (!Number.isInteger(point.x) || !Number.isInteger(point.y) || point.x < 0 || point.y < 0 || point.x >= document.dimensions.width || point.y >= document.dimensions.height) throw new Error('Choose a cell inside this map.')
    return point.y * document.dimensions.width + point.x
  }
  paint(points: readonly GridPoint[], brush: PaintBrush, label = 'Paint stroke'): boolean {
    if (brush.layer !== 'terrain') assertNewDecoration(this.state.document, brush.value)
    if (points.length > 16384) throw new Error('The stroke contains too many points.')
    const indices = new Set(points.map(point => this.cellIndex(point)))
    for (let index = 1; index < points.length; index++) for (const point of gridLine(points[index - 1], points[index])) indices.add(this.cellIndex(point))
    return this.commit(label, draft => { const target = layer(draft, brush); for (const index of indices) target[index] = brush.value })
  }
  paintRectangle(bounds: GridRect, brush: PaintBrush) {
    if (brush.layer !== 'terrain') assertNewDecoration(this.state.document, brush.value)
    const indices = rectangleCells(bounds).map(point => this.cellIndex(point))
    return this.commit('Paint rectangle', draft => { const target = layer(draft, brush); for (const index of indices) target[index] = brush.value })
  }
  erase(points: readonly GridPoint[], selectedLayer: PaintBrush['layer'] = 'terrain'): boolean {
    if (points.length > 16384) throw new Error('The stroke contains too many points.')
    const indices = new Set(points.map(point => this.cellIndex(point)))
    for (let index = 1; index < points.length; index++) for (const point of gridLine(points[index - 1], points[index])) indices.add(this.cellIndex(point))
    return this.commit('Erase stroke', draft => {
      const brush: PaintBrush = selectedLayer === 'terrain' ? { layer: 'terrain', value: 'empty' } : { layer: selectedLayer, value: 'none' }
      const target = layer(draft, brush)
      for (const index of indices) target[index] = brush.value
      if (selectedLayer !== 'terrain') return
      const erased = draft.entities.filter(entity => {
        if (rectangleCells(entity).some(point => indices.has(this.cellIndex(point, draft)))) return true
        if (entity.kind !== 'lowArch') return false
        const solids = lowArchSolidRects(entity)
        for (const index of indices) {
          const point = { x: index % draft.dimensions.width, y: Math.floor(index / draft.dimensions.width) }
          if (solids.some(rect => solidCellOverlap(rect, point))) return true
        }
        return false
      })
      const ids = new Set(erased.map(entity => entity.id)); const channels = new Set(erased.map(entity => entity.binding))
      draft.entities = draft.entities.filter(entity => !ids.has(entity.id))
      draft.links = draft.links.filter(link => !ids.has(link.from) && !ids.has(link.to))
      draft.channels = draft.channels.filter(channel => !channels.has(channel.id) || draft.entities.some(entity => entity.binding === channel.id))
    }, [])
  }
  fill(point: GridPoint, brush: PaintBrush): boolean {
    if (brush.layer !== 'terrain') assertNewDecoration(this.state.document, brush.value)
    const start = this.cellIndex(point)
    return this.commit('Fill region', draft => {
      const cells = layer(draft, brush); const previous = cells[start]
      if (previous === brush.value) return
      const queue = [start]; const visited = new Uint8Array(cells.length); visited[start] = 1
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const index = queue[cursor]
        if (cells[index] !== previous) continue
        cells[index] = brush.value
        const width = draft.dimensions.width
        const neighbours = [index - width, index + width]
        if (index % width > 0) neighbours.push(index - 1)
        if (index % width + 1 < width) neighbours.push(index + 1)
        for (const next of neighbours) if (next >= 0 && next < cells.length && !visited[next]) { visited[next] = 1; queue.push(next) }
      }
    })
  }

  entitiesAt(point: GridPoint): readonly LevelEntity[] {
    return this.state.document.entities.filter(entity => contains(entity.kind === 'foldingBridge' ? { ...entity, y: entity.y - entity.width, height: entity.width + entity.height } : entity, point)
      || (entity.kind === 'lowArch' && lowArchSolidRects(entity).some(rect => solidCellOverlap(rect, point))))
      .sort((a, b) => (COMPONENTS[a.kind].occupancy === 'region' ? 1 : 0) - (COMPONENTS[b.kind].occupancy === 'region' ? 1 : 0) || a.width * a.height - b.width * b.height || a.id.localeCompare(b.id))
  }
  private channel(draft: Draft, source: ChannelSource, allocateId: () => string = () => `c-${this.idFactory()}`): string {
    const existing = draft.channels.find(channel => channel.source === source)
    if (existing) return existing.id
    const id = allocateId()
    draft.channels.push({ id, source, fallback: CHANNELS[source].fallback })
    return id
  }
  private defaultTrack(draft: Draft, entity: Mutable<LevelEntity>) {
    const axis = COMPONENTS[entity.kind].track
    if (axis === 'none') return
    for (const direction of axis === 'vertical' ? [-1, 1] : [1, -1]) {
      let endpoint = { x: entity.x, y: entity.y }
      for (let step = 1; step <= 6; step++) {
        const x = entity.x + (axis === 'horizontal' ? direction * step : 0)
        const y = entity.y + (axis === 'vertical' ? direction * step : 0)
        if (x < 0 || y < 0 || x + entity.width > draft.dimensions.width || y + entity.height > draft.dimensions.height) break
        if (travellingActivation(entity.kind) && entity.activation) {
          const area = entity.activation
          const ax = area.x + x - entity.x; const ay = area.y + y - entity.y
          if (ax < 0 || ay < 0 || ax + area.width > draft.dimensions.width || ay + area.height > draft.dimensions.height) break
        }
        let clear = true
        for (let dy = 0; dy < entity.height; dy++) for (let dx = 0; dx < entity.width; dx++) if (draft.terrain[(y + dy) * draft.dimensions.width + x + dx] !== 'empty') clear = false
        if (!clear) break
        endpoint = { x, y }
      }
      if (endpoint.x !== entity.x || endpoint.y !== entity.y) { entity.track = [{ x: entity.x, y: entity.y }, endpoint]; return }
    }
    throw new Error('This platform needs at least one clear adjacent track cell.')
  }
  private preparePlacement(draft: Draft, kind: ComponentKind, point: GridPoint, id: string, channelId: () => string, size?: PlacementSize, capture?: (entity: Mutable<LevelEntity>) => void): Mutable<LevelEntity> {
    const definition = COMPONENTS[kind]
    const dimensions = normalizePlacementSize(kind, size)
    const source = definition.sources[0]
    const areaX = Math.min(draft.dimensions.width - FIXED_MARKED_SHORE.width, Math.max(0, point.x - 2))
    const deck = ['railPlatform', 'pressureLift', 'stabilityBridge', 'foldingBridge'].includes(kind)
    const feetRow = point.y + (deck ? 0 : dimensions.height)
    const areaY = Math.min(draft.dimensions.height - FIXED_MARKED_SHORE.height, Math.max(0, feetRow - FIXED_MARKED_SHORE.height))
    const entity: Mutable<LevelEntity> = { id, kind, definitionVersion: definition.version, ...point, ...dimensions, rotation: 0,
      parameters: componentDefaults(kind), binding: source ? this.channel(draft, source, channelId) : null,
      activation: source ? { x: areaX, y: areaY, ...FIXED_MARKED_SHORE } : null, track: [] }
    if (isMovingMarkedShore(entity) || isWindFieldControl(entity)) entity.activation = null
    if (kind === 'compassBridge') {
      // The first sampling area belongs on a bank at deck height, not in the
      // empty disc footprint. Authors may move it in the ordinary inspector.
      entity.activation = { x: point.x >= 3 ? point.x - 3 : point.x + entity.width,
        y: point.y + entity.height / 2 - 2, ...FIXED_MARKED_SHORE }
    }
    if (travellingActivation(kind) && !isMovingMarkedShore(entity)) {
      if (point.y < 1) throw new Error('Leave at least one row above this vehicle for its boarding area.')
      const height = Math.min(2, point.y)
      entity.activation = { x: point.x, y: point.y - height, width: entity.width, height }
    }
    if (kind === 'prismBridge') {
      entity.activation = { x: point.x >= 3 ? point.x - 3 : point.x + entity.width,
        y: point.y + entity.height - 2, width: 3, height: 2 }
    }
    capture?.(entity)
    this.defaultTrack(draft, entity)
    if (isSpike(kind)) {
      const resolved = resolveSpikePlacement(draft, entity)
      shift(entity, resolved.x - entity.x, resolved.y - entity.y)
    }
    draft.entities.push(entity)
    return entity
  }
  previewPlacement(kind: ComponentKind, point: GridPoint, size?: PlacementSize): PlacementPreview {
    const draft = structuredClone(this.state.document) as Draft
    const existing = (kind === 'playerSpawn' || kind === 'goal') ? draft.entities.find(entity => entity.kind === kind) : undefined
    let entity: Mutable<LevelEntity> | undefined
    try {
      assertNewComponent(this.state.document, kind)
      this.cellIndex(point)
      normalizePlacementSize(kind, size)
      if (existing) { shift(existing, point.x - existing.x, point.y - existing.y); entity = existing }
      else {
        let suffix = 0
        const unused = (prefix: string, ids: readonly string[]) => { let id: string; do { id = `${prefix}-preview-${suffix++}` } while (ids.includes(id)); return id }
        entity = this.preparePlacement(draft, kind, point, unused('e', draft.entities.map(item => item.id)), () => unused('c', draft.channels.map(item => item.id)), size, candidate => { entity = candidate })
      }
      this.validateCandidate(draft)
      return { valid: true, entity, ...(existing ? { existingEntityId: existing.id } : {}) }
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'This component cannot be placed here.', ...(entity ? { entity } : {}), ...(existing ? { existingEntityId: existing.id } : {}) }
    }
  }
  place(kind: ComponentKind, point: GridPoint, size?: PlacementSize): string {
    assertNewComponent(this.state.document, kind)
    this.cellIndex(point)
    normalizePlacementSize(kind, size)
    const existing = (kind === 'playerSpawn' || kind === 'goal') ? this.state.document.entities.find(entity => entity.kind === kind) : undefined
    if (existing) { this.move([existing.id], point.x - existing.x, point.y - existing.y); this.select([existing.id]); return existing.id }
    const id = `e-${this.idFactory()}`
    this.commit(`Place ${COMPONENTS[kind].label}`, draft => {
      this.preparePlacement(draft, kind, point, id, () => `c-${this.idFactory()}`, size)
    }, [id])
    return id
  }
  private prepareMove(draft: Draft, ids: readonly string[], dx: number, dy: number): Mutable<LevelEntity>[] {
    if (!Number.isInteger(dx) || !Number.isInteger(dy)) throw new Error('Components move in whole grid cells.')
    const selected = draft.entities.filter(entity => ids.includes(entity.id))
    for (const entity of selected) shift(entity, dx, dy)
    // A group has one translation: do not snap its members independently.
    if (selected.length === 1 && isSpike(selected[0].kind) && (dx !== 0 || dy !== 0)) {
      const entity = selected[0]
      this.cellIndex(entity, draft)
      const resolved = resolveSpikePlacement(draft, entity)
      shift(entity, resolved.x - entity.x, resolved.y - entity.y)
    }
    return selected
  }
  previewMove(ids: readonly string[], dx: number, dy: number): MovePreview {
    const draft = structuredClone(this.state.document) as Draft
    try {
      this.prepareMove(draft, ids, dx, dy)
      const parsed = this.validateCandidate(draft)
      return freeze({ valid: true, entities: parsed.entities.filter(entity => ids.includes(entity.id)) })
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'These components cannot move here.' }
    }
  }
  move(ids: readonly string[], dx: number, dy: number) {
    return this.commit('Move components', draft => { this.prepareMove(draft, ids, dx, dy) }, ids)
  }
  placeMarkedShore(id: string, point: GridPoint) {
    return this.commit('Move Marked shore', draft => {
      const entity = draft.entities.find(entity => entity.id === id)
      if (!entity?.activation) throw new Error('Select a sensor component with a Marked shore first.')
      entity.activation.x = point.x; entity.activation.y = point.y
    }, [id])
  }
  resetMarkedShore(id: string) {
    return this.commit('Use standard Marked shore', draft => {
      const entity = draft.entities.find(entity => entity.id === id)
      if (!entity?.activation || travellingActivation(entity.kind)) throw new Error('Only a fixed Marked shore uses the standard size.')
      const area = entity.activation
      // Preserve the feet line when resizing a custom shore back to standard.
      entity.activation = { x: Math.min(area.x, draft.dimensions.width - FIXED_MARKED_SHORE.width),
        y: Math.max(0, area.y + area.height - FIXED_MARKED_SHORE.height), ...FIXED_MARKED_SHORE }
    }, [id])
  }
  private prepareEntityGeometry(draft: Draft, id: string, patch: EntityGeometryPatch): Mutable<LevelEntity> {
    const entity = draft.entities.find(entity => entity.id === id)
    if (!entity) throw new Error('This component is no longer in the map.')
    const old = { x: entity.x, y: entity.y, width: entity.width }
    const first = patch.track?.[0]
    const x = patch.x ?? first?.x ?? entity.x, y = patch.y ?? first?.y ?? entity.y
    if (travellingActivation(entity.kind) && entity.activation && patch.activation === undefined) {
      const area = entity.activation
      const attached = area.x === old.x && area.width === old.width && area.y + area.height === old.y
      area.x += x - old.x; area.y += y - old.y
      if (attached && patch.width !== undefined) area.width = patch.width
    }
    Object.assign(entity, structuredClone(patch), { x, y })
    // Resize keeps later travel-axis nodes in world coordinates. Only whole
    // object Move translates the complete route.
    const axis = COMPONENTS[entity.kind].track
    if (entity.track.length) {
      entity.track[0] = { x, y }
      for (const point of entity.track) {
        if (axis === 'horizontal') point.y = y
        if (axis === 'vertical') point.x = x
      }
    }
    return entity
  }
  previewEntityGeometry(id: string, patch: EntityGeometryPatch): EntityGeometryPreview {
    const draft = structuredClone(this.state.document) as Draft
    let entity: LevelEntity | undefined
    try {
      entity = this.prepareEntityGeometry(draft, id, patch)
      const parsed = this.validateCandidate(draft)
      return freeze({ valid: true, entity: parsed.entities.find(item => item.id === id)! })
    } catch (error) {
      return { valid: false, reason: error instanceof Error ? error.message : 'This geometry does not fit.', ...(entity ? { entity } : {}) }
    }
  }
  editEntity(id: string, patch: EntityGeometryPatch) {
    return this.commit('Edit component geometry', draft => { this.prepareEntityGeometry(draft, id, patch) })
  }
  /** Explicit authoring command; fixed snapshots and parsing never upgrade. */
  upgradeMovingMechanisms() {
    return this.commit('Update moving mechanisms', draft => {
      for (const entity of draft.entities) if (entity.definitionVersion === 1 && ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'].includes(entity.kind)) {
        entity.definitionVersion = 2; entity.activation = null
      }
    })
  }
  /** Upgrade only the selected Working Draft wind; immutable maps stay intact. */
  upgradeWindControls(id: string) {
    return this.commit('Upgrade wind controls', draft => {
      const entity = draft.entities.find(item => item.id === id)
      if (!entity || entity.kind !== 'windField' || entity.definitionVersion !== 1) return
      entity.definitionVersion = 2; entity.activation = null
      const source = draft.channels.find(channel => channel.id === entity.binding)?.source
      if (source === 'tiltX' || source === 'tiltY') this.rebind(draft, entity, entity.parameters.axis === 'vertical' ? 'tiltY' : 'tiltX')
    }, [id])
  }
  /** Upgrade this Working Draft reach only; preserve the legacy rightward route. */
  upgradeSlideControls(id: string) {
    return this.commit('Upgrade slide controls', draft => {
      const entity = draft.entities.find(item => item.id === id)
      if (!entity || entity.kind !== 'slideZone' || entity.definitionVersion !== 1) return
      entity.definitionVersion = 2
      entity.parameters.direction = 'right'
    }, [id])
  }
  parameters(id: string, parameters: Readonly<Record<string, ParameterValue>>) {
    return this.commit('Edit component properties', draft => {
      const entity = draft.entities.find(entity => entity.id === id)
      if (!entity) return
      Object.assign(entity.parameters, parameters)
      const source = draft.channels.find(channel => channel.id === entity.binding)?.source
      if (isWindFieldControl(entity) && parameters.axis !== undefined && (source === 'tiltX' || source === 'tiltY')) this.rebind(draft, entity, entity.parameters.axis === 'vertical' ? 'tiltY' : 'tiltX')
    })
  }
  private rebind(draft: Draft, entity: Mutable<LevelEntity>, source: ChannelSource) {
    const previous = entity.binding
    entity.binding = this.channel(draft, source)
    draft.channels = draft.channels.filter(channel => channel.id !== previous || draft.entities.some(entity => entity.binding === channel.id))
  }
  bind(id: string, source: ChannelSource) {
    return this.commit('Change sensor source', draft => {
      const entity = draft.entities.find(entity => entity.id === id)
      if (!entity) return
      this.rebind(draft, entity, source)
    })
  }
  remove(ids: readonly string[]) {
    if (!this.state.document.entities.some(entity => ids.includes(entity.id))) return false
    return this.commit('Delete components and links', draft => {
      const removedChannels = new Set(draft.entities.filter(entity => ids.includes(entity.id)).map(entity => entity.binding))
      draft.entities = draft.entities.filter(entity => !ids.includes(entity.id))
      draft.links = draft.links.filter(link => !ids.includes(link.from) && !ids.includes(link.to))
      draft.channels = draft.channels.filter(channel => !removedChannels.has(channel.id) || draft.entities.some(entity => entity.binding === channel.id))
    }, [])
  }
  private prepareConnection(draft: Draft, link: Omit<SignalLink, 'id'>, id: string) {
    draft.links = draft.links.filter(existing => existing.to !== link.to || existing.input !== link.input)
    draft.links.push({ ...link, id })
  }
  previewConnection(link: Omit<SignalLink, 'id'>): ConnectionPreview {
    const replaced = this.state.document.links.find(existing => existing.to === link.to && existing.input === link.input) ?? null
    const alreadyConnected = !!replaced && replaced.from === link.from && replaced.output === link.output
    const draft = structuredClone(this.state.document) as Draft
    let suffix = 0, id = 'l-preview-0'
    while (draft.links.some(existing => existing.id === id)) id = `l-preview-${++suffix}`
    try {
      this.prepareConnection(draft, link, alreadyConnected ? replaced!.id : id)
      this.validateCandidate(draft)
      return { valid: true, replaced, alreadyConnected }
    } catch (error) {
      return { valid: false, reason: error instanceof LevelValidationError ? error.issues.map(issue => issue.message).join(' ') : error instanceof Error ? error.message : 'This connection cannot be made.', replaced }
    }
  }
  connect(link: Omit<SignalLink, 'id'>) {
    if (this.state.document.links.some(existing => existing.from === link.from && existing.output === link.output && existing.to === link.to && existing.input === link.input)) return false
    return this.commit('Connect signal', draft => {
      this.prepareConnection(draft, link, `l-${this.idFactory()}`)
    })
  }
  disconnect(id: string) { return this.commit('Disconnect signal', draft => { draft.links = draft.links.filter(link => link.id !== id) }) }

  copyEntities(ids: readonly string[]): EditorClipboard {
    const entities = this.state.document.entities.filter(entity => ids.includes(entity.id))
    if (!entities.length) throw new Error('Select components to copy.')
    const x = Math.min(...entities.map(entity => entity.x)); const y = Math.min(...entities.map(entity => entity.y))
    return this.clipboard({ x, y, width: Math.max(...entities.map(entity => entity.x + entity.width)) - x, height: Math.max(...entities.map(entity => entity.y + entity.height)) - y }, entities, false)
  }
  copyRegion(bounds: GridRect): EditorClipboard {
    for (const point of rectangleCells(bounds)) this.cellIndex(point)
    const entities = this.state.document.entities.filter(entity => contains(bounds, entity) && contains(bounds, { x: entity.x + entity.width - 1, y: entity.y + entity.height - 1 }))
    return this.clipboard(bounds, entities, true)
  }
  private clipboard(bounds: GridRect, entities: readonly LevelEntity[], tiles: boolean): EditorClipboard {
    const document = this.state.document; const ids = new Set(entities.map(entity => entity.id))
    const indices = rectangleCells(bounds).map(point => this.cellIndex(point))
    const copy = structuredClone(entities) as Mutable<LevelEntity>[]
    for (const entity of copy) shift(entity, -bounds.x, -bounds.y)
    return freeze({ version: 1, width: bounds.width, height: bounds.height,
      terrain: tiles ? indices.map(index => document.terrain[index]) : null,
      decorations: tiles ? { back: indices.map(index => document.decorations.back[index]), front: indices.map(index => document.decorations.front[index]) } : null,
      entities: copy, channels: document.channels.filter(channel => entities.some(entity => entity.binding === channel.id)),
      links: document.links.filter(link => ids.has(link.from) && ids.has(link.to)) })
  }
  paste(clipboard: EditorClipboard, point: GridPoint): readonly string[] {
    if (clipboard.version !== 1 || clipboard.entities.length > V2_LIMITS.entities || clipboard.channels.length > V2_LIMITS.channels || clipboard.links.length > V2_LIMITS.links) throw new Error('Unsupported or oversized editor clipboard.')
    for (const entity of clipboard.entities) assertNewComponent(this.state.document, entity.kind)
    if (clipboard.decorations) for (const value of [...clipboard.decorations.back, ...clipboard.decorations.front]) assertNewDecoration(this.state.document, value)
    const cells = rectangleCells({ ...point, width: clipboard.width, height: clipboard.height })
    cells.forEach(cell => this.cellIndex(cell))
    if (clipboard.terrain && clipboard.terrain.length !== cells.length) throw new Error('Clipboard terrain dimensions do not match.')
    if (clipboard.decorations && (clipboard.decorations.back.length !== cells.length || clipboard.decorations.front.length !== cells.length)) throw new Error('Clipboard decoration dimensions do not match.')
    const ids = new Map(clipboard.entities.map(entity => [entity.id, `e-${this.idFactory()}`]))
    this.commit('Paste selection', draft => {
      const channels = new Map(clipboard.channels.map(channel => [channel.id, this.channel(draft, channel.source)]))
      for (const [index, cell] of cells.entries()) {
        const target = this.cellIndex(cell, draft)
        if (clipboard.terrain) draft.terrain[target] = clipboard.terrain[index]
        if (clipboard.decorations) { draft.decorations.back[target] = clipboard.decorations.back[index]; draft.decorations.front[target] = clipboard.decorations.front[index] }
      }
      for (const source of clipboard.entities) {
        const entity = structuredClone(source) as Mutable<LevelEntity>
        shift(entity, point.x, point.y); entity.id = ids.get(source.id)!
        if (entity.binding) entity.binding = channels.get(entity.binding) ?? null
        draft.entities.push(entity)
      }
      for (const link of clipboard.links) draft.links.push({ ...link, id: `l-${this.idFactory()}`, from: ids.get(link.from)!, to: ids.get(link.to)! })
    }, [...ids.values()])
    return [...ids.values()]
  }
  resize(widthOrTarget: number | ResizeTarget, height?: number) {
    const target = analyzeResize(this.state.document, widthOrTarget, height)
    if (target.blockers.length) throw new Error('Resize would strand structural content. Review the boundary blockers before applying.')
    const { originX, originY, width, height: rows } = target
    if (originX === 0 && originY === 0 && width === this.state.document.dimensions.width && rows === this.state.document.dimensions.height) return false
    return this.commit('Resize map', draft => {
      Object.assign(draft, structuredClone(resizedDocument(this.state.document, target)))
    }, undefined, { offset: { x: -originX, y: -originY } })
  }
}
