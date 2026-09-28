import { COMPONENTS, V2_LIMITS } from '@journalocracy/contracts'
import type { ComponentKind, GridRect, LevelDocumentV2 } from '@journalocracy/contracts'

export interface ResizeBlocker {
  readonly entityId: string
  readonly kind: ComponentKind
  readonly label: string
  readonly location: GridRect
  readonly reason: string
}

export interface ResizeAnalysis {
  readonly width: number
  readonly height: number
  readonly blockers: readonly ResizeBlocker[]
  readonly minimumWidth: number
  readonly minimumHeight: number
  readonly cropped: { readonly terrain: number; readonly back: number; readonly front: number }
}

/** Read-only analysis of the same top-left-anchored rectangles checked by V2 validation. */
export function analyzeResize(document: LevelDocumentV2, width: number, height: number): ResizeAnalysis {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < V2_LIMITS.minWidth || width > V2_LIMITS.maxWidth || height < V2_LIMITS.minHeight || height > V2_LIMITS.maxHeight) {
    throw new Error('Map dimensions must be 16–128 × 12–64 cells.')
  }
  const blockers: ResizeBlocker[] = []
  let minimumWidth: number = V2_LIMITS.minWidth
  let minimumHeight: number = V2_LIMITS.minHeight
  for (const entity of document.entities) {
    const add = (location: GridRect, reason: string) => {
      minimumWidth = Math.max(minimumWidth, location.x + location.width)
      minimumHeight = Math.max(minimumHeight, location.y + location.height)
      if (location.x + location.width > width || location.y + location.height > height) {
        blockers.push({ entityId: entity.id, kind: entity.kind, label: COMPONENTS[entity.kind].label, location, reason })
      }
    }
    add({ x: entity.x, y: entity.y, width: entity.width, height: entity.height }, 'Component exceeds proposed bounds')
    for (const point of entity.track) {
      add({ ...point, width: entity.width, height: entity.height }, 'Movement track footprint exceeds proposed bounds')
    }
    if (entity.activation) {
      add(entity.activation, 'Activation area exceeds proposed bounds')
      if (entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator') {
        for (const point of entity.track) {
          add({ ...entity.activation, x: entity.activation.x + point.x - entity.x, y: entity.activation.y + point.y - entity.y }, 'Travelling activation area exceeds proposed bounds')
        }
      }
    }
  }
  const cropped = { terrain: 0, back: 0, front: 0 }
  const oldWidth = document.dimensions.width
  for (let y = 0; y < document.dimensions.height; y++) for (let x = 0; x < oldWidth; x++) {
    if (x < width && y < height) continue
    const index = y * oldWidth + x
    if (document.terrain[index] !== 'empty') cropped.terrain++
    if (document.decorations.back[index] !== 'none') cropped.back++
    if (document.decorations.front[index] !== 'none') cropped.front++
  }
  return { width, height, blockers, minimumWidth, minimumHeight, cropped }
}
