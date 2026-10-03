import { COMPONENTS } from '@journalocracy/contracts'
import type { GridPoint, LevelEntity } from '@journalocracy/contracts'
import type { EntityGeometryPatch } from './editor-model'
import type { BoundaryEdge } from './resize-analysis'

export const GEOMETRY_EDGES: readonly BoundaryEdge[] = ['top', 'left', 'right', 'bottom']
export function entityResizeEdges(entity: LevelEntity): readonly BoundaryEdge[] {
  const definition = COMPONENTS[entity.kind]
  const width = definition.width[0] !== definition.width[1], height = definition.height[0] !== definition.height[1]
  return GEOMETRY_EDGES.filter(edge => (width || (!edge.includes('left') && !edge.includes('right'))) && (height || (!edge.includes('top') && !edge.includes('bottom'))))
}
export function resizeEntity(entity: LevelEntity, edge: BoundaryEdge, dx: number, dy: number): EntityGeometryPatch {
  const definition = COMPONENTS[entity.kind], clamp = (value: number, range: readonly number[]) => Math.max(range[0], Math.min(range[1], value))
  const left = edge.includes('left'), right = edge.includes('right'), top = edge.includes('top'), bottom = edge.includes('bottom')
  const width = left || right ? clamp(entity.width + (right ? dx : -dx), definition.width) : entity.width
  const height = top || bottom ? clamp(entity.height + (bottom ? dy : -dy), definition.height) : entity.height
  return { x: entity.x + (left ? entity.width - width : 0), y: entity.y + (top ? entity.height - height : 0), width, height }
}
export function moveTrackPoint(entity: LevelEntity, index: number, dx: number, dy: number): EntityGeometryPatch {
  const axis = COMPONENTS[entity.kind].track
  const track = entity.track.map((point, i) => i === index ? { x: point.x + (axis === 'horizontal' ? dx : 0), y: point.y + (axis === 'vertical' ? dy : 0) } : { ...point })
  return { track }
}
export interface HandlePosition { readonly key: string; readonly anchor: GridPoint; readonly position: GridPoint }
/** Stable outward rings keep every 24px hit target separate, even at low zoom. */
export function spaceGeometryHandles(handles: readonly { key: string; anchor: GridPoint; direction: GridPoint }[]): readonly HandlePosition[] {
  const placed: HandlePosition[] = []
  for (const handle of handles) {
    const length = Math.hypot(handle.direction.x, handle.direction.y) || 1
    const direction = { x: handle.direction.x / length, y: handle.direction.y / length }
    let position = { ...handle.anchor }, step = 0
    while (placed.some(other => Math.hypot(position.x - other.position.x, position.y - other.position.y) < 32)) {
      step++; position = { x: handle.anchor.x + direction.x * step * 32, y: handle.anchor.y + direction.y * step * 32 }
    }
    placed.push({ key: handle.key, anchor: handle.anchor, position })
  }
  return placed
}
