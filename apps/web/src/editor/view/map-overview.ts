import { COMPONENTS, type GridRect, type LevelDocumentV2, type LevelEntity } from '@journalocracy/contracts'
import { lowArchSolidRects } from '../core/spike-attachment'

/** Shared neutral geometry for legacy detail views and one-pixel overviews. */
export function drawNeutralTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, scale = 1, bounds?: GridRect) {
  const { width, height } = level.dimensions
  const left = Math.max(0, bounds?.x ?? 0), top = Math.max(0, bounds?.y ?? 0)
  const right = Math.min(width, bounds ? bounds.x + bounds.width : width)
  const bottom = Math.min(height, bounds ? bounds.y + bounds.height : height)
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    const kind = level.terrain[y * width + x]
    if (kind !== 'empty') {
      ctx.fillStyle = kind === 'solid' ? '#223c42' : '#927e63'
      ctx.fillRect(x * scale, y * scale, scale, scale)
    }
  }
}

export function drawNeutralEntity(ctx: CanvasRenderingContext2D, entity: LevelEntity, scale = 1) {
  const x = entity.x * scale, y = entity.y * scale, width = entity.width * scale, height = entity.height * scale
  ctx.fillStyle = entity.kind === 'playerSpawn' ? '#14835e' : entity.kind === 'goal' ? '#cf821d' : entity.kind.startsWith('spike') ? '#aa5250' : '#5c8b7a'
  if (COMPONENTS[entity.kind].occupancy === 'region') {
    ctx.strokeStyle = '#5c8b7a'; ctx.lineWidth = scale === 1 ? .5 : 1.5; ctx.strokeRect(x, y, width, height)
  } else if (entity.kind === 'lowArch') {
    for (const column of lowArchSolidRects(entity)) ctx.fillRect(column.left * scale, column.top * scale, (column.right - column.left) * scale, (column.bottom - column.top) * scale)
  } else if (entity.kind === 'slope') {
    const bottom = y + height
    ctx.fillStyle = '#223c42'; ctx.beginPath()
    ctx.moveTo(x, entity.parameters.risesRight ? bottom : y)
    ctx.lineTo(x + width, entity.parameters.risesRight ? y : bottom)
    ctx.lineTo(x + width, bottom); ctx.lineTo(x, bottom); ctx.closePath(); ctx.fill()
  } else ctx.fillRect(x, y, width, height)
}

// One pixel per authored cell, rebuilt only for a new immutable document/layer
// choice. Panning and pointer feedback at overview scale draw one cached image.
const cache = new WeakMap<LevelDocumentV2, Map<string, HTMLCanvasElement>>()
export function mapOverview(level: LevelDocumentV2, back: boolean, front: boolean): HTMLCanvasElement | null {
  const key = `${back}:${front}`
  let variants = cache.get(level)
  if (variants?.has(key)) return variants.get(key)!
  const canvas = document.createElement('canvas')
  const { width, height } = level.dimensions
  canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  if (!level.alpineBackground) { ctx.fillStyle = '#f0e6d2'; ctx.fillRect(0, 0, width, height) }
  drawNeutralTerrain(ctx, level)
  for (const entity of level.entities) {
    drawNeutralEntity(ctx, entity)
    if (entity.track.length) {
      ctx.strokeStyle = '#5c8b7a'; ctx.lineWidth = .5; ctx.beginPath()
      entity.track.forEach((point, index) => index ? ctx.lineTo(point.x + .5, point.y + .5) : ctx.moveTo(point.x + .5, point.y + .5)); ctx.stroke()
    }
  }
  if (!variants) { variants = new Map(); cache.set(level, variants) }
  variants.set(key, canvas)
  return canvas
}
