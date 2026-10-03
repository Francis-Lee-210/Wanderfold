import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { drawPaperSprite, ledgeArtMask, solidArtMask } from './paper-atlas'

const TILE = 32
const EPSILON = 1e-7
export interface PaperTerrainView { left: number; top: number; right: number; bottom: number }
type Slope = Pick<LevelEntity, 'x' | 'y' | 'width' | 'height' | 'parameters'>

function surface(slope: Slope, x: number): number {
  const fraction = (x / TILE - slope.x) / slope.width
  return (slope.y + slope.height * (slope.parameters.risesRight ? 1 - fraction : fraction)) * TILE
}
function backsEdge(slopes: readonly Slope[], x: number, y: number, endX: number, endY: number): boolean {
  return slopes.some(slope => x >= slope.x * TILE - EPSILON && endX <= (slope.x + slope.width) * TILE + EPSILON
    && Math.min(y, endY) >= Math.max(surface(slope, x), surface(slope, endX)) - EPSILON
    && Math.max(y, endY) <= (slope.y + slope.height) * TILE + EPSILON)
}
function solidMask(level: LevelDocumentV2, slopes: readonly Slope[], x: number, y: number, extendBottom: boolean): number {
  const { width, height } = level.dimensions
  const sourceY = Math.min(y, height - 1)
  let mask = solidArtMask(level.terrain, width, x, sourceY) | (extendBottom && y >= height - 1 ? 4 : 0) | (y >= height ? 1 : 0)
  const left = x * TILE, top = y * TILE, right = left + TILE, bottom = top + TILE
  if (backsEdge(slopes, left, top, right, top)) mask |= 1
  if (backsEdge(slopes, right, top, right, bottom)) mask |= 2
  if (backsEdge(slopes, left, bottom, right, bottom)) mask |= 4
  if (backsEdge(slopes, left, top, left, bottom)) mask |= 8
  return mask
}

/** Existing folded-paper tiles, clipped to the authored triangle. No physics. */
export function drawPaperSlope(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, slope: Slope, view: PaperTerrainView): void {
  const left = slope.x * TILE, top = slope.y * TILE, right = (slope.x + slope.width) * TILE, bottom = (slope.y + slope.height) * TILE
  if (right <= view.left || left >= view.right || bottom <= view.top || top >= view.bottom) return
  const slopes = level.entities.filter(entity => entity.kind === 'slope')
  const otherSlopes = slopes.filter(other => other !== slope)
  const { width, height } = level.dimensions
  const terrain = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height && level.terrain[y * width + x] === 'solid'
  const backs = (x: number, y: number, endX: number, endY: number) => backsEdge(otherSlopes, x, y, endX, endY)
  const startY = surface(slope, left), endY = surface(slope, right)
  ctx.save(); ctx.beginPath(); ctx.moveTo(left, startY); ctx.lineTo(right, endY); ctx.lineTo(right, bottom); ctx.lineTo(left, bottom); ctx.closePath(); ctx.clip()
  // The base colour closes subpixel seams without extending the triangle.
  ctx.fillStyle = '#EEE6D9'; ctx.fillRect(left, top, right - left, bottom - top)
  const x0 = Math.max(slope.x, Math.floor(view.left / TILE)), x1 = Math.min(slope.x + slope.width, Math.ceil(view.right / TILE))
  const y0 = Math.max(slope.y, Math.floor(view.top / TILE)), y1 = Math.min(slope.y + slope.height, Math.ceil(view.bottom / TILE))
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if ((y + 1) * TILE <= Math.min(surface(slope, x * TILE), surface(slope, (x + 1) * TILE))) continue
    let mask = 15
    if (x === slope.x && !terrain(x - 1, y) && !backs(left, y * TILE, left, (y + 1) * TILE)) mask &= ~8
    if (x + 1 === slope.x + slope.width && !terrain(x + 1, y) && !backs(right, y * TILE, right, (y + 1) * TILE)) mask &= ~2
    if (y + 1 === slope.y + slope.height && !terrain(x, y + 1) && !backs(x * TILE, bottom, (x + 1) * TILE, bottom)) mask &= ~4
    drawPaperSprite(ctx, `solid-${mask}`, x * TILE, y * TILE)
  }
  // Shear the same exposed solid top strip along the physical surface. The
  // body keeps its world tile phase, so folds meet adjoining flat ground.
  const gradient = (endY - startY) / (right - left)
  ctx.save(); ctx.beginPath(); ctx.moveTo(left, startY); ctx.lineTo(right, endY); ctx.lineTo(right, endY + 10); ctx.lineTo(left, startY + 10); ctx.closePath(); ctx.clip()
  for (let x = x0; x < x1; x++) {
    const y = surface(slope, x * TILE), nextY = surface(slope, (x + 1) * TILE)
    if (Math.min(y, nextY) >= view.bottom || Math.max(y, nextY) + 10 <= view.top) continue
    ctx.save(); ctx.transform(1, gradient, 0, 1, x * TILE, y)
    drawPaperSprite(ctx, 'solid-14', 0, 0); ctx.restore()
  }
  ctx.restore(); ctx.restore()
}

/** Visits visible tiles only; slopes also close flat-ground material joins. */
export function drawPaperTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, view: PaperTerrainView, extendBottom = false): void {
  const { width, height } = level.dimensions
  const slopes = level.entities.filter(entity => entity.kind === 'slope')
  const x0 = Math.max(0, Math.floor(view.left / TILE)), x1 = Math.min(width, Math.ceil(view.right / TILE))
  const y0 = Math.max(0, Math.floor(view.top / TILE)), y1 = extendBottom ? Math.ceil(view.bottom / TILE) : Math.min(height, Math.ceil(view.bottom / TILE))
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const kind = level.terrain[Math.min(y, height - 1) * width + x]
    if (kind === 'solid') drawPaperSprite(ctx, `solid-${solidMask(level, slopes, x, y, extendBottom)}`, x * TILE, y * TILE)
    else if (kind === 'oneWay' && y < height) drawPaperSprite(ctx, `ledge-${ledgeArtMask(level.terrain, width, x, y)}`, x * TILE, y * TILE, TILE, 12)
  }
  for (const slope of slopes) drawPaperSlope(ctx, level, slope, view)
}
