import { V2_LIMITS, type GridPoint } from '@journalocracy/contracts'

export interface Viewport { x: number; y: number; scale: number }
export interface SurfaceSize { width: number; height: number }
export const TILE = 32
// Derived from the largest supported axis at 1 logical pixel per viewport.
export const MIN_ZOOM = 1 / (TILE * Math.max(V2_LIMITS.maxWidth, V2_LIMITS.maxHeight))
export const OVERVIEW_ZOOM = 0.125
export function fitViewport(size: SurfaceSize, columns: number, rows: number): Viewport {
  const scale = Math.max(MIN_ZOOM, Math.min(1.8, Math.max(1, size.width - 64) / (columns * TILE), Math.max(1, size.height - 64) / (rows * TILE)))
  return { scale, x: (size.width - columns * TILE * scale) / 2, y: (size.height - rows * TILE * scale) / 2 }
}
export function zoomViewport(view: Viewport, factor: number, anchor: GridPoint): Viewport {
  const scale = Math.max(MIN_ZOOM, Math.min(3, view.scale * factor))
  return { scale, x: anchor.x - (anchor.x - view.x) * scale / view.scale, y: anchor.y - (anchor.y - view.y) * scale / view.scale }
}
export function gridPoint(screen: GridPoint, view: Viewport): GridPoint {
  return { x: Math.floor((screen.x - view.x) / view.scale / TILE), y: Math.floor((screen.y - view.y) / view.scale / TILE) }
}
