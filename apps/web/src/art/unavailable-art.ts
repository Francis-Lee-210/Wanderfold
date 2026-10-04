import { COMPONENTS, THEME_AUTHORING_COMPONENTS } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'

/** A legacy entity never inherits another theme's artwork. */
export function hasThemeArtwork(level: Pick<LevelDocumentV2, 'assetPackId'>, entity: Pick<LevelEntity, 'kind'>): boolean {
  const kinds = THEME_AUTHORING_COMPONENTS[level.assetPackId as keyof typeof THEME_AUTHORING_COMPONENTS]
  return !!kinds && (kinds as readonly string[]).includes(entity.kind)
}

/** Neutral authored footprint, without a substituted character, deck or hazard. */
export function drawUnavailableEntity(ctx: CanvasRenderingContext2D, entity: LevelEntity, message = 'Artwork unavailable', position?: { x: number; y: number }): void {
  const x = position?.x ?? entity.x * 32, y = position?.y ?? entity.y * 32
  const width = entity.width * 32, height = entity.height * 32
  ctx.save(); ctx.strokeStyle = '#526864'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4])
  ctx.strokeRect(x, y, width, height); ctx.setLineDash([])
  ctx.fillStyle = '#223c42'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
  ctx.fillText(`${message}: ${COMPONENTS[entity.kind].label}`, x + 4, y + 4, Math.max(24, width - 8))
  ctx.restore()
}

/** Unsupported appearances have no scenery or sprite fallback. */
export function drawUnavailableAppearance(ctx: CanvasRenderingContext2D, size: { width: number; height: number }, message = 'This appearance is available on Mobile only'): void {
  ctx.save(); ctx.clearRect(0, 0, size.width, size.height); ctx.fillStyle = '#e7e8e3'; ctx.fillRect(0, 0, size.width, size.height)
  ctx.fillStyle = '#223c42'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(message, size.width / 2, size.height / 2, Math.max(1, size.width - 24)); ctx.restore()
}
