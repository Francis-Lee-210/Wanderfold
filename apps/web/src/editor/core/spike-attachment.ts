import { COMPONENTS } from '@journalocracy/contracts'
import type { ComponentKind, GridPoint, GridRect, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'

type SpikeKind = Extract<ComponentKind, 'spikeUp' | 'spikeDown' | 'spikeLeft' | 'spikeRight'>
export type SolidRect = { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
const backing: Record<SpikeKind, GridPoint> = {
  spikeUp: { x: 0, y: 1 }, spikeDown: { x: 0, y: -1 },
  spikeLeft: { x: 1, y: 0 }, spikeRight: { x: -1, y: 0 },
}
const side: Record<SpikeKind, string> = { spikeUp: 'below', spikeDown: 'above', spikeLeft: 'to its right', spikeRight: 'to its left' }
const depths = [.18, .38, .56, .72, .86, .98, 1, .92, .81, .69, .48, .30] as const
const epsilon = 1e-8

export function isSpike(kind: ComponentKind): kind is SpikeKind { return Object.hasOwn(backing, kind) }
export function spikeAttachmentReason(kind: SpikeKind): string {
  return `Place this spike in a clear cell against a solid surface ${side[kind]}.`
}
function overlaps(a: GridRect, b: GridRect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}
function body(entity: LevelEntity): SolidRect {
  return { left: entity.x, top: entity.y, right: entity.x + entity.width, bottom: entity.y + entity.height }
}
/** Mirrors hangingRockSolids in apps/mobile/lib/gameplay/glowworm/cavern_mechanics.dart,
 * in grid rather than pixel units.
 * The ceiling-root columns extend above the authored footprint; their bottoms
 * are fractional. Never round them or substitute the entity's bounding box.
 */
export function lowArchSolidRects(entity: LevelEntity): readonly SolidRect[] {
  if (entity.kind !== 'lowArch') return []
  const root = entity.y - 8
  const height = entity.height + 7.375
  return depths.map((depth, index) => ({
    left: entity.x + entity.width * index / depths.length,
    right: entity.x + entity.width * (index + 1) / depths.length,
    top: 0, bottom: root + height * depth,
  })).filter(rect => rect.bottom > rect.top)
}
function archSolids(document: LevelDocumentV2): readonly SolidRect[] {
  return document.entities.flatMap(lowArchSolidRects)
}
function clear(document: LevelDocumentV2, entity: LevelEntity, solids: readonly SolidRect[]): boolean {
  const { x, y, width, height } = entity
  if (!Number.isInteger(x) || !Number.isInteger(y) || width !== 1 || height !== 1 || x < 0 || y < 0 || x + width > document.dimensions.width || y + height > document.dimensions.height) return false
  if (document.terrain[y * document.dimensions.width + x] !== 'empty') return false
  // Exclusive authored footprints (including bridge sweeps) still reserve their
  // cells. Regions and decorative art neither reserve cells nor provide support.
  for (const other of document.entities) {
    if (other.id === entity.id || COMPONENTS[other.kind].occupancy !== 'exclusive') continue
    const footprint = other.kind === 'foldingBridge' ? { ...other, y: other.y - other.width, height: other.height + other.width } : other
    if (overlaps(entity, footprint)) return false
  }
  const b = body(entity)
  return !solids.some(rect => b.left < rect.right - epsilon && b.right > rect.left + epsilon && b.top < rect.bottom - epsilon && b.bottom > rect.top + epsilon)
}
function fullyCovered(start: number, end: number, segments: readonly (readonly [number, number])[]): boolean {
  let covered = start
  for (const [from, to] of [...segments].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    if (from > covered + epsilon) break
    covered = Math.max(covered, to)
    if (covered >= end - epsilon) return true
  }
  return false
}
function supported(document: LevelDocumentV2, entity: LevelEntity, kind: SpikeKind, solids: readonly SolidRect[]): boolean {
  const offset = backing[kind], x = entity.x + offset.x, y = entity.y + offset.y
  if (x >= 0 && y >= 0 && x < document.dimensions.width && y < document.dimensions.height) {
    const tile = document.terrain[y * document.dimensions.width + x]
    if (tile === 'solid' || (kind === 'spikeUp' && tile === 'oneWay')) return true
  }
  const b = body(entity)
  const horizontal = kind === 'spikeUp' || kind === 'spikeDown'
  const face = kind === 'spikeUp' ? b.bottom : kind === 'spikeDown' ? b.top : kind === 'spikeLeft' ? b.right : b.left
  const segments = solids.filter(rect => Math.abs((kind === 'spikeUp' ? rect.top : kind === 'spikeDown' ? rect.bottom : kind === 'spikeLeft' ? rect.left : rect.right) - face) < epsilon)
    .map(rect => horizontal ? [rect.left, rect.right] as const : [rect.top, rect.bottom] as const)
  return fullyCovered(horizontal ? b.left : b.top, horizontal ? b.right : b.bottom, segments)
}

function attached(document: LevelDocumentV2, entity: LevelEntity, solids: readonly SolidRect[]): boolean {
  if (!isSpike(entity.kind)) return false
  return clear(document, entity, solids) && supported(document, entity, entity.kind, solids)
}
export function hasSpikeAttachment(document: LevelDocumentV2, entity: LevelEntity): boolean {
  return attached(document, entity, archSolids(document))
}
/** Legacy onSolid spikes retain their protruding collision/body in
 * apps/mobile/lib/gameplay/world/level_geometry.dart. Their own terrain cell is
 * existing physical backing, but it is never a valid newly authored placement.
 */
function embeddedInSolid(document: LevelDocumentV2, entity: LevelEntity): boolean {
  return document.terrain[entity.y * document.dimensions.width + entity.x] === 'solid'
}

/** Exact valid cells win. Search only cardinal neighbours, at most one tile away.
 * A click inside backing can snap directly outward; a blocked cell belonging to
 * another obstacle cannot be used as a route to a different supporting surface.
 */
export function resolveSpikePlacement(document: LevelDocumentV2, entity: LevelEntity): GridPoint {
  if (!isSpike(entity.kind)) return { x: entity.x, y: entity.y }
  const kind = entity.kind, solids = archSolids(document)
  if (clear(document, entity, solids) && supported(document, entity, kind, solids)) return { x: entity.x, y: entity.y }
  const requestClear = clear(document, entity, solids)
  const candidates = [{ x: entity.x, y: entity.y - 1 }, { x: entity.x - 1, y: entity.y }, { x: entity.x + 1, y: entity.y }, { x: entity.x, y: entity.y + 1 }]
  for (const point of candidates) {
    const candidate = { ...entity, ...point }
    const offset = backing[kind]
    if (!requestClear && (point.x + offset.x !== entity.x || point.y + offset.y !== entity.y)) continue
    if (clear(document, candidate, solids) && supported(document, candidate, kind, solids)) return point
  }
  throw new Error(spikeAttachmentReason(kind))
}

/** Imports are deliberately outside this guard. An unchanged legacy spike can
 * remain floating/embedded; a new or geometry-edited spike must be attached.
 * Map-window rebasing supplies an offset so it does not migrate legacy content.
 */
export function assertSpikeAttachments(previous: LevelDocumentV2, next: LevelDocumentV2, offset: GridPoint = { x: 0, y: 0 }): void {
  if (!next.entities.some(entity => isSpike(entity.kind))) return
  const oldSolids = archSolids(previous), nextSolids = archSolids(next)
  const oldEntities = new Map(previous.entities.map(entity => [entity.id, entity]))
  for (const entity of next.entities) {
    if (!isSpike(entity.kind)) continue
    const old = oldEntities.get(entity.id)
    const edited = !old || old.kind !== entity.kind || old.x + offset.x !== entity.x || old.y + offset.y !== entity.y || old.width !== entity.width || old.height !== entity.height || old.rotation !== entity.rotation
    const supportedNow = attached(next, entity, nextSolids)
    if (edited && !supportedNow) throw new Error(spikeAttachmentReason(entity.kind))
    if (!edited && old) {
      const wasEmbedded = embeddedInSolid(previous, old)
      const hadBacking = wasEmbedded || attached(previous, old, oldSolids)
      const keepsBacking = supportedNow || (wasEmbedded && embeddedInSolid(next, entity))
      if (hadBacking && !keepsBacking) throw new Error('Move or delete the attached spike before changing its supporting surface.')
    }
  }
}
