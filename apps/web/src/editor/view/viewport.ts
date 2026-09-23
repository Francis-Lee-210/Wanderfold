import type { GridPoint } from '@journalocracy/contracts'

export interface Viewport { x: number; y: number; scale: number }
export interface SurfaceSize { width: number; height: number }
export const TILE = 32
export function fitViewport(size: SurfaceSize, columns: number, rows: number): Viewport {
  const scale = Math.max(0.15, Math.min(1.8, (size.width - 64) / (columns * TILE), (size.height - 64) / (rows * TILE)))
  return { scale, x: (size.width - columns * TILE * scale) / 2, y: (size.height - rows * TILE * scale) / 2 }
}
export function zoomViewport(view: Viewport, factor: number, anchor: GridPoint): Viewport {
  const scale = Math.max(0.15, Math.min(3, view.scale * factor))
  return { scale, x: anchor.x - (anchor.x - view.x) * scale / view.scale, y: anchor.y - (anchor.y - view.y) * scale / view.scale }
}
export function gridPoint(screen: GridPoint, view: Viewport): GridPoint {
  return { x: Math.floor((screen.x - view.x) / view.scale / TILE), y: Math.floor((screen.y - view.y) / view.scale / TILE) }
}
