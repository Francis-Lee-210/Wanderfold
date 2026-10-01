import { V2_LIMITS } from '@journalocracy/contracts'
import type { GridPoint, GridRect } from '@journalocracy/contracts'

function point(value: GridPoint) {
  if (!Number.isSafeInteger(value.x) || !Number.isSafeInteger(value.y) || value.x < 0 || value.y < 0 || value.x >= V2_LIMITS.maxWidth || value.y >= V2_LIMITS.maxHeight) throw new Error('Choose a cell inside the supported grid.')
}

/** Inclusive Bresenham raster, bounded before iterating untrusted coordinates. */
export function gridLine(from: GridPoint, to: GridPoint): GridPoint[] {
  point(from); point(to)
  const cells: GridPoint[] = []
  let x = from.x; let y = from.y
  const dx = Math.abs(to.x - x); const dy = -Math.abs(to.y - y)
  const sx = x < to.x ? 1 : -1; const sy = y < to.y ? 1 : -1
  let error = dx + dy
  while (true) {
    cells.push({ x, y })
    if (x === to.x && y === to.y) break
    const twice = 2 * error
    if (twice >= dy) { error += dy; x += sx }
    if (twice <= dx) { error += dx; y += sy }
  }
  return cells
}

export function gridRectangle(from: GridPoint, to: GridPoint): GridRect {
  point(from); point(to)
  return { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), width: Math.abs(from.x - to.x) + 1, height: Math.abs(from.y - to.y) + 1 }
}

export function rectangleCells(bounds: GridRect): GridPoint[] {
  if (!Number.isSafeInteger(bounds.width) || !Number.isSafeInteger(bounds.height) || bounds.width <= 0 || bounds.height <= 0) throw new Error('Choose a positive integer rectangle.')
  if (bounds.width > Math.floor(V2_LIMITS.cells / bounds.height)) throw new Error('A rectangle can contain at most 16,384 cells.')
  point(bounds); point({ x: bounds.x + bounds.width - 1, y: bounds.y + bounds.height - 1 })
  return Array.from({ length: bounds.width * bounds.height }, (_, index) => ({ x: bounds.x + index % bounds.width, y: bounds.y + Math.floor(index / bounds.width) }))
}

export function contains(bounds: GridRect, cell: GridPoint): boolean {
  return cell.x >= bounds.x && cell.y >= bounds.y && cell.x < bounds.x + bounds.width && cell.y < bounds.y + bounds.height
}
