import { COMPONENTS, V2_LIMITS, canonicalJson, validV2Dimensions } from '@journalocracy/contracts'
import type { ComponentKind, GridRect, LevelDocumentV2 } from '@journalocracy/contracts'

/** Editor-only window in the current document's coordinates; never serialized. */
export interface ResizeTarget { readonly originX: number; readonly originY: number; readonly width: number; readonly height: number }
export type BoundaryEdge = 'left' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
export interface ResizeBlocker {
  readonly entityId: string
  readonly kind: ComponentKind
  readonly label: string
  readonly location: GridRect
  readonly reason: string
}
export interface ResizeAnalysis extends ResizeTarget {
  readonly blockers: readonly ResizeBlocker[]
  readonly blockerCount: number
  readonly minimumWidth: number
  readonly minimumHeight: number
  readonly cropped: { readonly terrain: number; readonly back: number; readonly front: number }
  /** Exact canonical size, or null when structural blockers already prevent apply. */
  readonly canonicalBytes: number | null
}

const unchangedBytes = new WeakMap<LevelDocumentV2, number>()
const utf8Bytes = (value: unknown) => new TextEncoder().encode(canonicalJson(value)).length
/** Exact byte preflight without constructing new dense layers. Layer names are ASCII enums. */
export function resizedCanonicalBytes(document: LevelDocumentV2, value: ResizeTarget): number {
  const target = resizeTarget(value), oldWidth = document.dimensions.width, oldHeight = document.dimensions.height
  let base = unchangedBytes.get(document)
  if (base === undefined) {
    let layers = 3 // Each nonempty JSON array contributes one bracket beyond its comma-delimited items.
    for (let index = 0; index < document.terrain.length; index++) layers += document.terrain[index].length + document.decorations.back[index].length + document.decorations.front[index].length + 9
    base = utf8Bytes(document) - layers - utf8Bytes(document.dimensions) - utf8Bytes(document.entities)
    // Editor snapshots are immutable; do not cache callers' mutable documents.
    if (Object.isFrozen(document)) unchangedBytes.set(document, base)
  }
  let layers = 3 + target.width * target.height * 22 // empty / none / none
  const left = Math.max(0, target.originX), top = Math.max(0, target.originY)
  const right = Math.min(oldWidth, target.originX + target.width), bottom = Math.min(oldHeight, target.originY + target.height)
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    const index = y * oldWidth + x
    layers += document.terrain[index].length + document.decorations.back[index].length + document.decorations.front[index].length - 13
  }
  const entities = document.entities.map(entity => ({
    ...entity, x: entity.x - target.originX, y: entity.y - target.originY,
    track: entity.track.map(point => ({ x: point.x - target.originX, y: point.y - target.originY })),
    activation: entity.activation ? { ...entity.activation, x: entity.activation.x - target.originX, y: entity.activation.y - target.originY } : null,
  }))
  return base + layers + utf8Bytes({ width: target.width, height: target.height, tileSize: 32 }) + utf8Bytes(entities)
}
export function resizeTarget(widthOrTarget: number | ResizeTarget, height?: number): ResizeTarget {
  const target = typeof widthOrTarget === 'number' ? { originX: 0, originY: 0, width: widthOrTarget, height: height! } : widthOrTarget
  if (!validV2Dimensions(target.width, target.height)) throw new Error('Use whole-number dimensions of at least 16 × 12, within 16,384 total cells.')
  if (!Number.isSafeInteger(target.originX) || !Number.isSafeInteger(target.originY) || !Number.isSafeInteger(target.originX + target.width) || !Number.isSafeInteger(target.originY + target.height)) throw new Error('Map boundaries must use safe whole-number grid coordinates.')
  return target
}

/** Complete structural geometry, including motion and folding beyond the anchor. */
function structuralAreas(document: LevelDocumentV2, visit: (entity: LevelDocumentV2['entities'][number], area: GridRect, reason: string) => void) {
  for (const entity of document.entities) {
    visit(entity, entity, 'Component exceeds proposed bounds')
    if (entity.kind === 'foldingBridge') visit(entity, { x: entity.x, y: entity.y - entity.width, width: entity.width, height: entity.height + entity.width }, 'Folding bridge swing exceeds proposed bounds')
    for (const point of entity.track) visit(entity, { ...point, width: entity.width, height: entity.height }, 'Movement track footprint exceeds proposed bounds')
    if (entity.activation) {
      visit(entity, entity.activation, 'Activation area exceeds proposed bounds')
      if (entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator') for (const point of entity.track) {
        visit(entity, { ...entity.activation, x: entity.activation.x + point.x - entity.x, y: entity.activation.y + point.y - entity.y }, 'Travelling activation area exceeds proposed bounds')
      }
    }
  }
}
/** Analysis never publishes a document or changes editor history/selection. */
export function analyzeResize(document: LevelDocumentV2, widthOrTarget: number | ResizeTarget, height?: number): ResizeAnalysis {
  const target = resizeTarget(widthOrTarget, height), { originX, originY, width } = target
  if (document.alpineBackground && (width !== 32 || target.height > 512)) throw new Error('Extending Alpine backgrounds use 32 columns and 12–512 rows.')
  const right = originX + width, bottom = originY + target.height
  const blockers: ResizeBlocker[] = []
  let blockerCount = 0
  let minimumWidth: number = V2_LIMITS.minWidth, minimumHeight: number = V2_LIMITS.minHeight
  structuralAreas(document, (entity, location, reason) => {
    minimumWidth = Math.max(minimumWidth, location.x + location.width - originX)
    minimumHeight = Math.max(minimumHeight, location.y + location.height - originY)
    if (location.x < originX || location.y < originY || location.x + location.width > right || location.y + location.height > bottom) {
      blockerCount++
      if (blockers.length < V2_LIMITS.issues) blockers.push({ entityId: entity.id, kind: entity.kind, label: COMPONENTS[entity.kind].label, location, reason })
    }
  })
  const cropped = { terrain: 0, back: 0, front: 0 }, oldWidth = document.dimensions.width
  for (let y = 0; y < document.dimensions.height; y++) for (let x = 0; x < oldWidth; x++) {
    if (x >= originX && x < right && y >= originY && y < bottom) continue
    const index = y * oldWidth + x
    if (document.terrain[index] !== 'empty') cropped.terrain++
    if (document.decorations.back[index] !== 'none') cropped.back++
    if (document.decorations.front[index] !== 'none') cropped.front++
  }
  const canonicalBytes = blockers.length ? null : resizedCanonicalBytes(document, target)
  if (canonicalBytes !== null && canonicalBytes > V2_LIMITS.bytes) throw new Error('This boundary would exceed the 512 KiB document budget. Reduce the map area or content before applying.')
  return { ...target, blockers, blockerCount, minimumWidth, minimumHeight, cropped, canonicalBytes }
}

/** Smallest content window including all paint and structural motion, plus margin. */
export function fitMapContent(document: LevelDocumentV2, margin = 2): ResizeTarget {
  if (!Number.isSafeInteger(margin) || margin < 0 || margin > V2_LIMITS.cells) throw new Error('Margin must be a nonnegative whole number within the cell budget.')
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  const include = (area: GridRect) => { left = Math.min(left, area.x); top = Math.min(top, area.y); right = Math.max(right, area.x + area.width); bottom = Math.max(bottom, area.y + area.height) }
  structuralAreas(document, (_, area) => include(area))
  const { width, height } = document.dimensions
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x
    if (document.terrain[index] !== 'empty' || document.decorations.back[index] !== 'none' || document.decorations.front[index] !== 'none') include({ x, y, width: 1, height: 1 })
  }
  if (!Number.isFinite(left)) { left = 0; top = 0; right = V2_LIMITS.minWidth; bottom = V2_LIMITS.minHeight }
  return resizeTarget({ originX: document.alpineBackground ? 0 : left - margin, originY: top - margin, width: document.alpineBackground ? 32 : Math.max(V2_LIMITS.minWidth, right - left + margin * 2), height: Math.max(V2_LIMITS.minHeight, bottom - top + margin * 2) })
}

/** The same pure transform serves resize and an atomic theme conversion. */
export function resizedDocument(document: LevelDocumentV2, target: ResizeTarget): LevelDocumentV2 {
  const { width, height, originX, originY } = target
  const cells = <T>(layer: readonly T[], fill: T): T[] => Array.from({ length: width * height }, (_, index) => {
    const x = index % width + originX, y = Math.floor(index / width) + originY
    return x >= 0 && y >= 0 && x < document.dimensions.width && y < document.dimensions.height ? layer[y * document.dimensions.width + x] : fill
  })
  return { ...document, dimensions: { width, height, tileSize: 32 }, terrain: cells(document.terrain, 'empty'), decorations: { back: cells(document.decorations.back, 'none'), front: cells(document.decorations.front, 'none') },
    entities: document.entities.map(entity => ({ ...entity, x: entity.x - originX, y: entity.y - originY, track: entity.track.map(point => ({ x: point.x - originX, y: point.y - originY })), activation: entity.activation ? { ...entity.activation, x: entity.activation.x - originX, y: entity.activation.y - originY } : null })) }
}
export function addMapSpace(target: ResizeTarget, side: 'left' | 'right' | 'top' | 'bottom', cells: number): ResizeTarget {
  if (!Number.isSafeInteger(cells) || cells <= 0) throw new Error('Add space needs a positive whole number of cells.')
  return resizeTarget({ ...target, originX: target.originX - (side === 'left' ? cells : 0), originY: target.originY - (side === 'top' ? cells : 0), width: target.width + (side === 'left' || side === 'right' ? cells : 0), height: target.height + (side === 'top' || side === 'bottom' ? cells : 0) })
}
/** Pure grid-snapped drag result. Validation is staged by the preview owner. */
export function moveBoundary(target: ResizeTarget, edge: BoundaryEdge, dx: number, dy: number): ResizeTarget {
  const left = edge.includes('left'), right = edge.includes('right'), top = edge.includes('top'), bottom = edge.includes('bottom')
  return { originX: target.originX + (left ? dx : 0), originY: target.originY + (top ? dy : 0), width: target.width + (right ? dx : 0) - (left ? dx : 0), height: target.height + (bottom ? dy : 0) - (top ? dy : 0) }
}
