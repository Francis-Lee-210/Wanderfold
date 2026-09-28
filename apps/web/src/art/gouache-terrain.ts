import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { gouacheSource, gouacheSprite, gouacheTerrainTheme } from './gouache-pack'
import { terrainLayout } from './terrain-layout'
const masks = new WeakMap<LevelDocumentV2, Path2D>()

export function drawGouacheTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, theme: 'pasture' | 'limestone', view: { left: number; top: number; right: number; bottom: number }) {
  const config = gouacheTerrainTheme(theme)
  if (!config) return
  const layout = terrainLayout(level)
  let mask = masks.get(level)
  if (!mask) {
    mask = new Path2D()
    for (const r of layout.blocks) mask.rect(r.x, r.y, r.width, r.height)
    for (const s of layout.slopes) { mask.moveTo(s.x, s.y); mask.lineTo(s.endX, s.endY); mask.lineTo(s.endX, Math.max(s.y, s.endY)); mask.lineTo(s.x, Math.max(s.y, s.endY)); mask.closePath() }
    masks.set(level, mask)
  }
  ctx.save(); ctx.clip(mask)
  ctx.fillStyle = config.baseColor; ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top)
  const { fillWidth: w, fillHeight: h } = config
  for (let row = Math.floor(view.top / h); row * h < view.bottom; row++) {
    for (let col = Math.floor(view.left / w); col * w < view.right; col++) {
      const flipX = Math.abs(col % 2) === 1, flipY = Math.abs(row % 2) === 1
      ctx.save(); ctx.translate(col * w + (flipX ? w : 0), row * h + (flipY ? h : 0)); ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
      gouacheSprite(ctx, config.fill, 0, 0, w + .5, h + .5); ctx.restore()
    }
  }
  ctx.restore()
  for (const e of layout.edges) {
    if (e.endX < view.left || e.x > view.right || Math.min(e.y, e.endY) > view.bottom + 8 || Math.max(e.y, e.endY) < view.top - 48) continue
    const gradient = (e.endY - e.y) / (e.endX - e.x), surface = config.surfaces[gradient < 0 ? 'up' : gradient > 0 ? 'down' : 'flat']
    const source = gouacheSource(surface.sprite)
    if (!source) continue
    const scale = config.ribbonScale, width = source[2] * scale, depth = e.ledge ? 12 : config.ribbonDepth
    ctx.save(); ctx.beginPath(); ctx.moveTo(e.x, e.y - 5); ctx.lineTo(e.endX, e.endY - 5); ctx.lineTo(e.endX, e.endY + depth); ctx.lineTo(e.x, e.y + depth); ctx.closePath(); ctx.clip()
    for (let tile = Math.floor(Math.max(view.left, e.x) / width); tile * width < Math.min(view.right, e.endX); tile++) {
      const x = tile * width
      ctx.save(); ctx.transform(scale, gradient * scale - (surface.baselineEnd - surface.baselineStart) / source[2] * scale, 0, scale, x, e.y + (x - e.x) * gradient - surface.baselineStart * scale)
      gouacheSprite(ctx, surface.sprite, 0, 0, source[2], source[3]); ctx.restore()
    }
    ctx.restore()
  }
}
