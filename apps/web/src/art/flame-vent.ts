import type { LevelEntity } from '@journalocracy/contracts'

export interface FlameVentBounds { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
/** Paper's folded hearth remains native to its pack. */
export function drawFlameVentBase(ctx: CanvasRenderingContext2D, bounds: FlameVentBounds) {
  const x = bounds.left - 4, y = bounds.bottom, width = bounds.right - bounds.left + 8
  ctx.fillStyle = '#b9cdcb'; ctx.strokeStyle = '#223c42'; ctx.lineWidth = 1.3
  ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + 5, y - 6); ctx.lineTo(x + width - 5, y - 6); ctx.lineTo(x + width, y + 8); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x + 6, y - 2); ctx.lineTo(x + width - 6, y - 2); ctx.stroke()
  ctx.fillStyle = '#44343b'; ctx.fillRect(x + 5, y - 7, width - 10, 4)
}
/** Authoring shows the full timed hazard reach; it does not invent a live phase. */
export function drawFlameVentPreview(ctx: CanvasRenderingContext2D, entity: Pick<LevelEntity, 'x' | 'y' | 'width' | 'height'>) {
  const bounds = { left: entity.x * 32, top: entity.y * 32, right: (entity.x + entity.width) * 32, bottom: (entity.y + entity.height) * 32 }
  ctx.save(); drawFlameVentBase(ctx, bounds); ctx.strokeStyle = '#e7b170'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5])
  ctx.strokeRect(bounds.left + 3, bounds.top, bounds.right - bounds.left - 6, bounds.bottom - bounds.top); ctx.restore()
}
