import { isMovingMarkedShore } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import type { DesktopState } from './types'

/** Logical areas stay complete above the map; only their paint is clipped. */
export function paintMovingMarkedShores(ctx: CanvasRenderingContext2D, document: LevelDocumentV2, state: DesktopState) {
  const views = new Map(state.mechanisms.map(view => [view.id, view]))
  const moving = document.entities.filter(isMovingMarkedShore)
  if (!moving.length) return
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, document.dimensions.width * 32, document.dimensions.height * 32); ctx.clip()
  ctx.lineWidth = 1.5; ctx.setLineDash([5, 4])
  for (const entity of moving) {
    const area = views.get(entity.id)?.activationBounds
    if (!area) continue
    const eligible = state.eligibleMovingIds?.includes(entity.id)
    ctx.fillStyle = eligible ? '#f6c76e24' : '#f6c76e10'
    ctx.strokeStyle = eligible ? '#ad772f' : '#ad772f99'
    ctx.fillRect(area.x, area.y, area.width, area.height)
    ctx.strokeRect(area.x, area.y, area.width, area.height)
  }
  ctx.restore()
}
