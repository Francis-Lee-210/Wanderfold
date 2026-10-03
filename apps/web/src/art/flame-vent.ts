import type { LevelEntity } from '@journalocracy/contracts'
import { roundSprite } from './round-door-pack'

export interface FlameVentBounds { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
/** Shared vent base: retain the existing runtime artwork and loading fallback. */
export function drawFlameVentBase(ctx: CanvasRenderingContext2D, bounds: FlameVentBounds) {
  const x = (bounds.left + bounds.right) / 2, y = bounds.bottom
  if (!roundSprite(ctx, 'vent', x - 29, y - 10, 58, 23)) {
    ctx.fillStyle = '#44343b'; ctx.fillRect(bounds.left - 4, y - 6, bounds.right - bounds.left + 8, 8)
  }
}
/** Authoring shows the full timed hazard reach; it does not invent a live phase. */
export function drawFlameVentPreview(ctx: CanvasRenderingContext2D, entity: Pick<LevelEntity, 'x' | 'y' | 'width' | 'height'>) {
  const bounds = { left: entity.x * 32, top: entity.y * 32, right: (entity.x + entity.width) * 32, bottom: (entity.y + entity.height) * 32 }
  ctx.save(); drawFlameVentBase(ctx, bounds); ctx.strokeStyle = '#e7b170'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5])
  ctx.strokeRect(bounds.left + 3, bounds.top, bounds.right - bounds.left - 6, bounds.bottom - bounds.top); ctx.restore()
}
