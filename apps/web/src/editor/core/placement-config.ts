import { COMPONENTS } from '@journalocracy/contracts'
import type { ComponentKind } from '@journalocracy/contracts'

export interface PlacementSize { readonly width: number; readonly height: number }

export function defaultPlacementSize(kind: ComponentKind): PlacementSize {
  const definition = COMPONENTS[kind]
  return { width: definition.width[2], height: definition.height[2] }
}

/** Keep catalogue defaults intact; only an author's explicit size is clamped. */
export function normalizePlacementSize(kind: ComponentKind, size?: PlacementSize): PlacementSize {
  if (!size) return defaultPlacementSize(kind)
  const definition = COMPONENTS[kind]
  for (const axis of ['width', 'height'] as const) {
    if (!Number.isSafeInteger(size[axis])) throw new Error('Component width and height must be whole grid cells.')
  }
  return {
    width: Math.max(definition.width[0], Math.min(definition.width[1], size.width)),
    height: Math.max(definition.height[0], Math.min(definition.height[1], size.height)),
  }
}

/** Footprint size only. Pointer location, terrain, shore and track use previewPlacement. */
export function placementSizeFeedback(kind: ComponentKind, size: PlacementSize, map: PlacementSize): string {
  const chosen = normalizePlacementSize(kind, size)
  const dimensions = `${chosen.width} × ${chosen.height}`
  const fits = chosen.width <= map.width && chosen.height <= map.height
  return fits
    ? `${dimensions} cells fit within this ${map.width} × ${map.height} map's dimensions. The placement preview checks position, terrain, activation area and track.`
    : `${dimensions} cells exceed this ${map.width} × ${map.height} map's dimensions. Choose a smaller supported size or enlarge the map before placing.`
}
