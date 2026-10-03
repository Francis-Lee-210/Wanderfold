import { COMPONENTS, type LevelDocumentV2 } from '@journalocracy/contracts'
import { decorationVisibility } from '../../art/decoration-visibility'
import { lowArchSolidRects } from '../core/spike-attachment'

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
  const visibility = decorationVisibility(level)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x
    for (const layer of ['back', 'front'] as const) {
      const kind = level.decorations[layer][index]
      if ((layer === 'back' ? back : front) && kind !== 'none' && !visibility.hiddenReason(kind, index)) {
        ctx.fillStyle = layer === 'back' ? '#b9cdcb' : '#5c8b7a'; ctx.fillRect(x, y, 1, 1)
      }
    }
    if (level.terrain[index] !== 'empty') {
      ctx.fillStyle = level.terrain[index] === 'solid' ? '#223c42' : '#927e63'; ctx.fillRect(x, y, 1, 1)
    }
  }
  for (const entity of level.entities) {
    ctx.fillStyle = entity.kind === 'playerSpawn' ? '#14835e' : entity.kind === 'goal' ? '#cf821d' : entity.kind.startsWith('spike') ? '#aa5250' : '#5c8b7a'
    if (COMPONENTS[entity.kind].occupancy === 'region') {
      ctx.strokeStyle = '#5c8b7a'; ctx.lineWidth = .5; ctx.strokeRect(entity.x, entity.y, entity.width, entity.height)
    } else if (entity.kind === 'lowArch') {
      for (const column of lowArchSolidRects(entity)) ctx.fillRect(column.left, column.top, column.right - column.left, column.bottom - column.top)
    } else if (entity.kind === 'slope') {
      const bottom = entity.y + entity.height
      ctx.fillStyle = '#223c42'; ctx.beginPath()
      ctx.moveTo(entity.x, entity.parameters.risesRight ? bottom : entity.y)
      ctx.lineTo(entity.x + entity.width, entity.parameters.risesRight ? entity.y : bottom)
      ctx.lineTo(entity.x + entity.width, bottom); ctx.lineTo(entity.x, bottom); ctx.closePath(); ctx.fill()
    } else ctx.fillRect(entity.x, entity.y, entity.width, entity.height)
    if (entity.track.length) {
      ctx.strokeStyle = '#5c8b7a'; ctx.lineWidth = .5; ctx.beginPath()
      entity.track.forEach((point, index) => index ? ctx.lineTo(point.x + .5, point.y + .5) : ctx.moveTo(point.x + .5, point.y + .5)); ctx.stroke()
    }
  }
  if (!variants) { variants = new Map(); cache.set(level, variants) }
  variants.set(key, canvas)
  return canvas
}
