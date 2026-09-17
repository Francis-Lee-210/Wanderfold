import { paperPack } from './paper-pack.generated'

export interface PaperCommand { kind: 'rect' | 'ellipse' | 'polygon' | 'line'; color: string; p: readonly number[] }
export interface PaperSprite { width: number; height: number; anchor: readonly number[]; commands: readonly PaperCommand[] }
export interface PaperPack {
  id: string; revision: number; logicalTile: number
  palette: Readonly<Record<string, string>>
  animationFrames: Readonly<Record<string, number>>
  sprites: Readonly<Record<string, PaperSprite>>
}

/** Rasterize each shared vector once. No requests, fonts or per-map assets. */
const images = new Map<string, HTMLCanvasElement>()
function cached(id: string): HTMLCanvasElement {
  const previous = images.get(id)
  if (previous) return previous
  const sprite = paperPack.sprites[id]
  if (!sprite) throw new Error(`Unknown Paper Theatre sprite: ${id}`)
  const surface = document.createElement('canvas')
  const scale = id === 'backdrop' ? 2 : 4
  surface.width = sprite.width * scale; surface.height = sprite.height * scale
  const ctx = surface.getContext('2d')!
  ctx.scale(scale, scale)
  for (const { kind, color, p } of sprite.commands) {
    ctx.fillStyle = color; ctx.strokeStyle = color
    if (kind === 'rect') ctx.fillRect(p[0], p[1], p[2], p[3])
    else if (kind === 'ellipse') { ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, Math.PI * 2); ctx.fill() }
    else if (kind === 'line') { ctx.lineWidth = p[0]; ctx.beginPath(); ctx.moveTo(p[1], p[2]); ctx.lineTo(p[3], p[4]); ctx.stroke() }
    else { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill() }
  }
  images.set(id, surface)
  return surface
}
export function drawPaperSprite(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, width?: number, height?: number) {
  const sprite = paperPack.sprites[id]
  ctx.drawImage(cached(id), x, y, width ?? sprite.width, height ?? sprite.height)
}

export function solidArtMask(terrain: readonly string[], width: number, x: number, y: number): number {
  const i = y * width + x
  return (y > 0 && terrain[i - width] === 'solid' ? 1 : 0)
    | (x + 1 < width && terrain[i + 1] === 'solid' ? 2 : 0)
    | (terrain[i + width] === 'solid' ? 4 : 0)
    | (x > 0 && terrain[i - 1] === 'solid' ? 8 : 0)
}
export function ledgeArtMask(terrain: readonly string[], width: number, x: number, y: number): number {
  const i = y * width + x
  return (x > 0 && terrain[i - 1] === 'oneWay' ? 1 : 0) | (x + 1 < width && terrain[i + 1] === 'oneWay' ? 2 : 0)
}

export function drawPaperPlatform(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  const count = width / 32
  for (let cell = 0; cell < count; cell++) drawPaperSprite(ctx, `platform-${(cell > 0 ? 1 : 0) | (cell + 1 < count ? 2 : 0)}`, x + cell * 32, y)
}
export function spikeHasSolidBacking(terrain: readonly string[], columns: number, x: number, y: number, direction: string): boolean {
  const rows = terrain.length / columns
  if (x < 0 || x >= columns || y < 0 || y >= rows || terrain[y * columns + x] !== 'empty') return false
  const [dx, dy] = direction === 'spikeDown' ? [0, -1] : direction === 'spikeLeft' ? [1, 0] : direction === 'spikeRight' ? [-1, 0] : [0, 1]
  const bx = x + dx, by = y + dy
  return bx >= 0 && bx < columns && by >= 0 && by < rows && terrain[by * columns + bx] === 'solid'
}

export function drawPaperSpike(ctx: CanvasRenderingContext2D, direction: string, x: number, y: number, onSolid: boolean, backedBySolid = false, fullHeight = false) {
  // Version 1 retains its half-cell envelope and neutral fold. Version 2 fills
  // the free-standing cell; embedded spikes keep their existing protrusion.
  const extra = onSolid ? 10 : 0
  const depth = !onSolid && fullHeight ? 32 : 16 + extra
  const reverseOffset = !onSolid && fullHeight ? 0 : 16
  let left = x + 5, top = y - extra, width = 22, height = depth, angle = 0
  if (direction === 'spikeDown') { top = y + reverseOffset; angle = Math.PI }
  if (direction === 'spikeLeft') { left = x - extra; top = y + 5; width = depth; height = 22; angle = -Math.PI / 2 }
  if (direction === 'spikeRight') { left = x + reverseOffset; top = y + 5; width = depth; height = 22; angle = Math.PI / 2 }
  const sideways = direction === 'spikeLeft' || direction === 'spikeRight'
  ctx.save(); ctx.translate(left + width / 2, top + height / 2); ctx.rotate(angle)
  if (!onSolid && backedBySolid && !fullHeight) {
    // The same neutral paper fold as mobile; no red extends the danger box.
    const faceWidth = sideways ? height : width
    drawPaperSprite(ctx, 'spike-backing', -faceWidth / 2, (sideways ? width : height) / 2, faceWidth, 16)
  }
  drawPaperSprite(ctx, 'spike', -(sideways ? height : width) / 2, -(sideways ? width : height) / 2, sideways ? height : width, sideways ? width : height)
  ctx.restore()
}
