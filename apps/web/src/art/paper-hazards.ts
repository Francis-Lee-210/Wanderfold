import type { LevelEntity } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'
import { lowArchSolidRects } from '../editor/core/spike-attachment'
import { drawPaperSprite } from './paper-atlas'
import { paperPack } from './paper-pack.generated'
import type { PaperTerrainView } from './paper-terrain'

const TILE = 32
const C = paperPack.palette
const kinds = ['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone'] as const
type Point = readonly [number, number]
type Runtime = Pick<DesktopState, 'elapsedSeconds' | 'cavern' | 'alpine'>
type Falling = NonNullable<DesktopState['alpine']>['hazards'][number]
interface Appearance { runtime?: Runtime; outline?: string }

export function isPaperHazardKind(kind: string): boolean {
  return (kinds as readonly string[]).includes(kind)
}

const overlaps = (a: PaperTerrainView, b: PaperTerrainView) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
const bounds = (entity: LevelEntity): PaperTerrainView => ({ left: entity.x * TILE, top: entity.y * TILE, right: (entity.x + entity.width) * TILE, bottom: (entity.y + entity.height) * TILE })
const clamp = (value: number) => Math.max(0, Math.min(1, value))

function path(ctx: CanvasRenderingContext2D, points: readonly Point[], colour: string, width = 1.5, fill?: string) {
  ctx.beginPath(); ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke()
}

function clip(ctx: CanvasRenderingContext2D, b: PaperTerrainView) {
  ctx.beginPath(); ctx.rect(b.left, b.top, b.right - b.left, b.bottom - b.top); ctx.clip()
}

function crumble(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, crack: number) {
  const b = { ...bounds(entity), bottom: entity.y * TILE + 8 }
  if (crack >= 1 || !overlaps(b, view)) return
  // Cavern landing support is exactly eight pixels, anchored at the authored
  // top. A fractured paper shelf must not suggest a full-height solid block.
  ctx.save(); clip(ctx, b)
  ctx.fillStyle = C.paper; ctx.fillRect(b.left, b.top, b.right - b.left, 8)
  const x0 = Math.floor(Math.max(b.left, view.left) / TILE), x1 = Math.ceil(Math.min(b.right, view.right) / TILE)
  for (let cell = x0; cell < x1; cell++) {
    const x = cell * TILE, y = b.top
    path(ctx, [[x, y + 8], [x + 13, y + 2], [x + 27, y + 8]], C.paperShade, .5, C.paperShade)
    const seam = [[x + 20, y], [x + 16, y + 3], [x + 20, y + 5], [x + 17, y + 8]] as const
    path(ctx, seam, C.coralShade, .9 + crack * 2.3)
    if (crack > .25) path(ctx, [[x + 17, y + 3], [x + 10, y + 4], [x + 7, y + 7]], C.coralShade, crack * 1.7)
  }
  path(ctx, [[b.left, b.top + .7], [b.right, b.top + .7]], C.teal, 1.4)
  path(ctx, [[b.left + .5, b.top + 1], [b.left + .5, b.bottom - .5], [b.right - .5, b.bottom - .5], [b.right - .5, b.top + 1]], C.ink, 1)
  ctx.restore()
}

function hangingPaper(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, outline?: string) {
  const columns = lowArchSolidRects(entity)
  if (!columns.length) return
  const left = columns[0].left * TILE, right = columns.at(-1)!.right * TILE
  const bottom = Math.max(...columns.map(column => column.bottom)) * TILE
  if (!overlaps({ left, top: 0, right, bottom }, view)) return
  // The twelve physical columns, including their fractional bottoms, are the
  // only silhouette. The folded material has the same world phase as terrain.
  ctx.save(); ctx.beginPath()
  for (const column of columns) ctx.rect(column.left * TILE, 0, (column.right - column.left) * TILE, column.bottom * TILE)
  ctx.clip(); ctx.fillStyle = C.paper; ctx.fillRect(left, 0, right - left, bottom)
  const x0 = Math.floor(Math.max(left, view.left) / TILE), x1 = Math.ceil(Math.min(right, view.right) / TILE)
  const y0 = Math.max(0, Math.floor(view.top / TILE)), y1 = Math.ceil(Math.min(bottom, view.bottom) / TILE)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) drawPaperSprite(ctx, 'solid-15', x * TILE, y * TILE)
  ctx.fillStyle = C.tealShade; ctx.fillRect(left, 0, 3, bottom); ctx.fillRect(right - 3, 0, 3, bottom)
  for (const [index, column] of columns.entries()) {
    const x = column.left * TILE, end = column.right * TILE, y = column.bottom * TILE
    ctx.fillStyle = C.tealShade; ctx.fillRect(x, y - 5, end - x, 5)
    path(ctx, [[x, y - 5], [end, y - 5]], C.tealLight, 1)
    if (index % 3 === 1) path(ctx, [[x + 2, y - 10], [Math.min(end - 1, x + 6), y - 5], [Math.min(end - 1, x + 4), y]], C.coralShade, 1.7)
  }
  if (outline) { ctx.fillStyle = `${outline}16`; ctx.fillRect(left, 0, right - left, bottom) }
  ctx.restore()
  const contour: Point[] = [[left, 0], [left, columns[0].bottom * TILE]]
  for (const [index, column] of columns.entries()) {
    contour.push([column.right * TILE, column.bottom * TILE])
    const next = columns[index + 1]
    if (next) contour.push([column.right * TILE, next.bottom * TILE])
  }
  contour.push([right, 0])
  path(ctx, contour, outline ?? C.ink, outline ? 2.5 : 1.4)
}

/** Open coral brackets and faint ink describe a region, never a solid wall. */
function regionGuide(ctx: CanvasRenderingContext2D, b: PaperTerrainView, colour: string, strong: boolean) {
  const { left: x, top: y, right, bottom } = b, w = right - x, h = bottom - y
  ctx.fillStyle = `${C.coral}${strong ? '15' : '08'}`; ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = `${colour}75`; ctx.lineWidth = 1; ctx.setLineDash([2, 8]); ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.setLineDash([])
  const arm = Math.min(12, w / 4, h / 4)
  for (const [cx, cy, dx, dy] of [[x + 1, y + 1, 1, 1], [right - 1, y + 1, -1, 1], [x + 1, bottom - 1, 1, -1], [right - 1, bottom - 1, -1, -1]]) {
    path(ctx, [[cx, cy + dy * arm], [cx, cy], [cx + dx * arm, cy]], colour, strong ? 2.5 : 1.7)
  }
}

function downMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string) {
  path(ctx, [[x - size, y - size * .55], [x, y + size * .35], [x + size, y - size * .55]], colour, 1.5)
}

/** The rock and snow symbols are flat warning diagrams, not waiting boulders. */
function fallingGuide(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, phase?: Falling['phase'], elapsed = 0) {
  const b = bounds(entity), w = b.right - b.left, h = b.bottom - b.top
  const snow = entity.kind === 'avalanche', warning = phase === 'warning'
  ctx.save(); clip(ctx, b)
  regionGuide(ctx, b, C.coralShade, warning)
  const cx = b.left + w / 2, cy = b.top + Math.min(24, h / 4)
  if (cy + 20 >= view.top && cy - 18 <= view.bottom) {
    if (snow) {
      for (let layer = 0; layer < 3; layer++) {
        const y = cy - 12 + layer * 9, span = 8 + layer * 5
        path(ctx, [[cx - span, y], [cx, y + 6], [cx + span, y]], C.paper, 4)
        path(ctx, [[cx - span, y + 2], [cx, y + 8], [cx + span, y + 2]], C.coralShade, 1.2)
      }
    } else {
      path(ctx, [[cx - 10, cy - 11], [cx + 3, cy - 14], [cx + 11, cy - 6], [cx + 7, cy + 4], [cx - 6, cy + 6], [cx - 10, cy - 11]], C.coralShade, 1.8)
      path(ctx, [[cx - 10, cy - 11], [cx, cy - 4], [cx + 11, cy - 6]], C.coralShade, 1)
      path(ctx, [[cx, cy - 4], [cx - 6, cy + 6]], C.coralShade, 1)
      downMark(ctx, cx, cy + 15, 6, C.coralShade)
    }
    if (warning) for (const side of [-1, 1]) {
      const pulse = 2 + (Math.sin(elapsed * 10) + 1) * 2
      path(ctx, [[cx + side * (16 + pulse), cy - 10], [cx + side * (20 + pulse), cy - 5], [cx + side * (17 + pulse), cy]], C.coral, 2)
    }
  }
  // World-anchored repeat: a tall lane never draws offscreen rows.
  const y0 = b.top + 68 + Math.max(0, Math.floor((view.top - b.top - 68) / 72)) * 72
  for (let y = y0; y < Math.min(b.bottom - 8, view.bottom + 10); y += 72) {
    if (snow) {
      downMark(ctx, cx, y, Math.min(18, w / 4), `${C.paper}99`)
      downMark(ctx, cx, y + 8, Math.min(18, w / 4), `${C.coralShade}80`)
    } else {
      path(ctx, [[cx, y - 15], [cx, y - 7]], `${C.coralShade}90`, 1)
      downMark(ctx, cx, y, 5, `${C.coralShade}90`)
    }
  }
  ctx.restore()
}

function fallingFront(ctx: CanvasRenderingContext2D, front: NonNullable<Falling['front']>, snow: boolean) {
  const { left: x, top: y, right, bottom } = front, w = right - x, h = bottom - y
  if (w <= 0 || h <= 0) return
  ctx.save(); clip(ctx, front)
  if (snow) {
    path(ctx, [[x, y + h * .3], [x + w * .2, y], [x + w * .42, y + h * .13], [x + w * .66, y], [right, y + h * .24], [right, bottom - 3], [x + w * .73, bottom], [x + w * .48, bottom - 4], [x + w * .2, bottom], [x, bottom - 3]], C.ink, 1.5, C.paper)
    path(ctx, [[x, y + h * .3], [x + w * .42, y + h * .13], [x + w * .27, bottom], [x, bottom - 3]], C.paperShade, .7, C.paperShade)
    path(ctx, [[x + w * .42, y + h * .13], [x + w * .66, y], [x + w * .73, bottom]], C.tealLight, 1.1)
    path(ctx, [[x, bottom - 4], [x + w * .2, bottom - 1], [x + w * .48, bottom - 5], [x + w * .73, bottom - 1], [right, bottom - 4]], C.coralShade, 3)
  } else {
    path(ctx, [[x + w * .16, y], [x + w * .67, y], [right, y + h * .25], [right - w * .05, bottom - h * .2], [x + w * .67, bottom], [x + w * .15, bottom - 1], [x, y + h * .4]], C.ink, 1.5, C.paperShade)
    path(ctx, [[x + w * .16, y], [x + w * .67, y], [x + w * .48, y + h * .5], [x, y + h * .4]], C.ink, .8, C.paper)
    path(ctx, [[x + w * .48, y + h * .5], [right, y + h * .25], [right - w * .05, bottom - h * .2], [x + w * .67, bottom]], C.coralShade, .8, C.coral)
    path(ctx, [[x + w * .48, y + h * .5], [x + w * .15, bottom - 1]], C.ink, 1.2)
  }
  ctx.restore()
}

function blizzard(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, runtime?: Runtime) {
  const b = bounds(entity), direction = entity.parameters.blowsLeft === false ? 1 : -1
  const resisting = runtime?.alpine?.storm === entity.id && runtime.alpine.resisting
  ctx.save(); clip(ctx, b); regionGuide(ctx, b, C.coralShade, runtime?.alpine?.storm === entity.id)
  const shift = ((runtime?.elapsedSeconds ?? 0) * 35 * direction) % 72
  const x0 = b.left + Math.floor((Math.max(b.left, view.left) - b.left - shift - 32) / 72) * 72 + shift
  const y0 = b.top + Math.floor((Math.max(b.top, view.top) - b.top) / 48) * 48
  for (let y = y0; y < Math.min(b.bottom, view.bottom); y += 48) for (let x = x0; x < Math.min(b.right, view.right) + 32; x += 72) {
    const cx = x + 34, cy = y + 24
    path(ctx, [[cx - direction * 22, cy - 3], [cx - direction * 6, cy - 3], [cx + direction * 2, cy + 3], [cx + direction * 21, cy + 3]], resisting ? `${C.paper}70` : `${C.paper}C0`, 3)
    path(ctx, [[cx + direction * 15, cy - 2], [cx + direction * 21, cy + 3], [cx + direction * 15, cy + 8]], `${C.coralShade}AA`, 1.5)
    const sx = cx - direction * 13, sy = cy + 14
    path(ctx, [[sx - 3, sy], [sx + 3, sy]], C.paper, 1)
    path(ctx, [[sx, sy - 3], [sx, sy + 3]], C.paper, 1)
  }
  ctx.restore()
}

function fallReach(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, runtime = false) {
  const b = bounds(entity), w = b.right - b.left, h = b.bottom - b.top
  ctx.save(); clip(ctx, b); if (!runtime) regionGuide(ctx, b, C.coralShade, false)
  // A warning wash and open chevrons: no floor and no invented death plane.
  for (let band = 0; !runtime && band < 4; band++) {
    ctx.fillStyle = `${C.coral}${['03', '07', '0C', '14'][band]}`
    ctx.fillRect(b.left, b.top + h * band / 4, w, h / 4)
  }
  const spacingX = Math.min(96, w), spacingY = Math.min(80, h)
  const x0 = b.left + spacingX / 2 + Math.max(0, Math.floor((view.left - b.left) / spacingX)) * spacingX
  const y0 = b.top + spacingY / 2 + Math.max(0, Math.floor((view.top - b.top) / spacingY)) * spacingY
  for (let y = y0; y < Math.min(b.bottom, view.bottom + 12); y += spacingY) for (let x = x0; x < Math.min(b.right, view.right + 12); x += spacingX) {
    path(ctx, [[x, y - 12], [x, y - 5]], `${C.coralShade}A0`, 1.2)
    downMark(ctx, x, y, 7, `${C.coralShade}B0`)
    downMark(ctx, x, y + 7, 5, `${C.coralShade}80`)
  }
  ctx.restore()
}

/** Native Paper/Pixel art. A runtime snapshot supplies motion; it is never advanced or changed here. */
export function drawPaperHazard(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, appearance: Appearance = {}): boolean {
  if (!isPaperHazardKind(entity.kind)) return false
  const { runtime, outline } = appearance, b = bounds(entity)
  const falling = runtime?.alpine?.hazards.find(hazard => hazard.id === entity.id)
  const front = falling?.phase === 'falling' ? falling.front : null
  if (entity.kind !== 'lowArch' && !overlaps(b, view) && (!front || !overlaps(front, view))) return true
  ctx.save(); clip(ctx, view); ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
  switch (entity.kind) {
    case 'lowArch': hangingPaper(ctx, entity, view, outline); break
    case 'crumblingLedge': crumble(ctx, entity, view, clamp(runtime?.cavern?.cracks[entity.id] ?? 0)); break
    case 'rockfall': case 'avalanche':
      if (overlaps(b, view)) fallingGuide(ctx, entity, view, falling?.phase, runtime?.elapsedSeconds)
      if (front && overlaps(front, view)) fallingFront(ctx, front, entity.kind === 'avalanche')
      break
    case 'blizzard': blizzard(ctx, entity, view, runtime); break
    case 'fallZone': fallReach(ctx, entity, view, !!runtime); break
  }
  ctx.restore()
  return true
}
