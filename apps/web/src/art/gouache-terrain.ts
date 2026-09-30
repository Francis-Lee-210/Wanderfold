import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { gouacheSource, gouacheSprite, gouacheTerrainTheme, type TerrainTheme } from './gouache-pack'
import { terrainLayout } from './terrain-layout'
const masks = new WeakMap<LevelDocumentV2, Path2D>()
const blendedTiles = new WeakMap<TerrainTheme, HTMLCanvasElement>()

export interface TerrainArt {
  source: typeof gouacheSource; sprite: typeof gouacheSprite; theme: typeof gouacheTerrainTheme
}
const defaultArt: TerrainArt = { source: name => gouacheSource(name), sprite: (...args) => gouacheSprite(...args), theme: name => gouacheTerrainTheme(name) }
function blendedTile(config: TerrainTheme, art: TerrainArt): HTMLCanvasElement | undefined {
  if (!config.fillBlend) return undefined
  let tile = blendedTiles.get(config)
  if (!tile) {
    tile = document.createElement('canvas')
    // Preserve source pixels; a world-sized cache blurred on high-DPI screens.
    const source = art.source(config.fill)
    if (!source) return undefined
    tile.width = source[2]; tile.height = source[3]
    const layer = tile.getContext('2d')!
    art.sprite(layer, config.fill, 0, 0, tile.width, tile.height)
    const fade = layer.createLinearGradient(0, 0, 0, config.fillBlend / config.fillHeight * tile.height)
    fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(.38, 'rgba(255,255,255,0)')
    fade.addColorStop(.62, '#fff'); fade.addColorStop(1, '#fff')
    layer.globalCompositeOperation = 'destination-in'; layer.fillStyle = fade
    layer.fillRect(0, 0, tile.width, tile.height)
    blendedTiles.set(config, tile)
  }
  return tile
}

export function drawGouacheTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, theme: string, view: { left: number; top: number; right: number; bottom: number }, art: TerrainArt = defaultArt) {
  const { source: gouacheSource, sprite: gouacheSprite } = art
  const config = art.theme(theme)
  if (!config) return
  const layout = terrainLayout(level)
  let mask = masks.get(level)
  if (!mask) {
    mask = new Path2D()
    for (const r of layout.blocks) mask.rect(r.x, r.y, r.width, r.height)
    for (const s of layout.slopes) { mask.moveTo(s.x, s.y); mask.lineTo(s.endX, s.endY); mask.lineTo(s.endX, Math.max(s.y, s.endY)); mask.lineTo(s.x, Math.max(s.y, s.endY)); mask.closePath() }
    masks.set(level, mask)
  }
  ctx.save(); ctx.clip(mask); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  drawGouacheFill(ctx, config, view, art)
  ctx.restore()
  for (const e of layout.edges) {
    if (e.endX < view.left || e.x > view.right || Math.min(e.y, e.endY) > view.bottom + 8 || Math.max(e.y, e.endY) < view.top - 48) continue
    if (e.ledge && config.ledgeSprite) { gouacheSprite(ctx, config.ledgeSprite, e.x, e.y - 4, e.endX - e.x, 14); continue }
    const gradient = (e.endY - e.y) / (e.endX - e.x), surface = config.surfaces[gradient < 0 ? 'up' : gradient > 0 ? 'down' : 'flat']
    const source = gouacheSource(surface.sprite)
    if (!source) continue
    const scale = surface.scale ?? config.ribbonScale, width = source[2] * scale, depth = surface.depth ?? (e.ledge ? 12 : config.ribbonDepth)
    const rise = config.ribbonRise ?? 5
    ctx.save(); ctx.beginPath(); ctx.moveTo(e.x, e.y - rise); ctx.lineTo(e.endX, e.endY - rise); ctx.lineTo(e.endX, e.endY + depth); ctx.lineTo(e.x, e.y + depth); ctx.closePath(); ctx.clip()
    for (let tile = Math.floor(Math.max(view.left, e.x) / width); tile * width < Math.min(view.right, e.endX); tile++) {
      const x = tile * width
      ctx.save(); ctx.transform(scale, gradient * scale - (surface.baselineEnd - surface.baselineStart) / source[2] * scale, 0, scale, x, e.y + (x - e.x) * gradient - surface.baselineStart * scale)
      gouacheSprite(ctx, surface.sprite, 0, 0, source[2], source[3]); ctx.restore()
    }
    ctx.restore()
  }
}

/** World-phase fill for both collidable terrain and decorative mountain roots. */
export function drawGouacheFill(ctx:CanvasRenderingContext2D, config:TerrainTheme, view:{left:number;top:number;right:number;bottom:number}, art:TerrainArt) {
  const {sprite:gouacheSprite}=art
  ctx.fillStyle = config.baseColor; ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top)
  const { fillWidth: w, fillHeight: h } = config
  const staggered = config.fillPattern === 'staggered'
  const blend = config.fillBlend ?? 0, step = h - blend, tile = blendedTile(config, art)
  for (let row = Math.floor(view.top / step) - (blend > 0 ? 1 : 0); row * step < view.bottom; row++) {
    const shift = staggered && Math.abs(row % 2) === 1 ? -w / 2 : 0
    for (let col = Math.floor((view.left - shift) / w); col * w + shift < view.right; col++) {
      const flipX = Math.abs((col + (staggered ? row : 0)) % 2) === 1, flipY = !staggered && Math.abs(row % 2) === 1
      ctx.save(); ctx.translate(col * w + shift + (flipX ? w : 0), row * step + (flipY ? h : 0)); ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
      if (tile) ctx.drawImage(tile, 0, 0, w + .5, h + .5)
      else gouacheSprite(ctx, config.fill, 0, 0, w + .5, h + .5)
      ctx.restore()
    }
  }
}
