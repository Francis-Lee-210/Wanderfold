import type { LevelEntity } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'
import { paperPack } from './paper-pack.generated'
import type { PaperTerrainView } from './paper-terrain'
import { slideDirections, slideStatus } from './themed-traversal'

const C = paperPack.palette, TILE = 32
const kinds = ['slideZone', 'fixedLamp', 'climbWall'] as const
type Point = readonly [number, number]
type Runtime = Pick<DesktopState, 'player' | 'cavern' | 'alpine'> & Partial<Pick<DesktopState, 'inputs'>>
interface Appearance { runtime?: Runtime; outline?: string; showReach?: boolean }

export function isPaperJourneyKind(kind: string): boolean {
  return (kinds as readonly string[]).includes(kind)
}

const bounds = (entity: LevelEntity): PaperTerrainView => ({ left: entity.x * TILE, top: entity.y * TILE, right: (entity.x + entity.width) * TILE, bottom: (entity.y + entity.height) * TILE })
const overlaps = (a: PaperTerrainView, b: PaperTerrainView) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
const lampGeometry = (entity: LevelEntity) => ({ x: (entity.x + .5) * TILE, y: entity.y * TILE - 12, radius: Number(entity.parameters.radius ?? 240) })

/** A lamp's visible light extends beyond its one-cell authoring anchor. */
export function paperJourneyVisible(entity: LevelEntity, view: PaperTerrainView): boolean {
  if (!isPaperJourneyKind(entity.kind)) return false
  if (entity.kind !== 'fixedLamp') return overlaps(bounds(entity), view)
  const { x, y, radius } = lampGeometry(entity)
  return overlaps({ left: x - radius, top: y - radius, right: x + radius, bottom: y + radius }, view)
}

function path(ctx: CanvasRenderingContext2D, points: readonly Point[], colour: string, width = 1.3, fill?: string) {
  ctx.beginPath(); ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke()
}

function clip(ctx: CanvasRenderingContext2D, b: PaperTerrainView) {
  ctx.beginPath(); ctx.rect(b.left, b.top, b.right - b.left, b.bottom - b.top); ctx.clip()
}

function regionFrame(ctx: CanvasRenderingContext2D, b: PaperTerrainView, outline?: string) {
  const { left: x, top: y, right, bottom } = b, w = right - x, h = bottom - y
  ctx.fillStyle = `${C.teal}0C`; ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = outline ?? `${C.tealShade}70`; ctx.lineWidth = 1; ctx.setLineDash([3, 8]); ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.setLineDash([])
  const arm = Math.min(10, w / 4, h / 4)
  for (const [cx, cy, dx, dy] of [[x + 1, y + 1, 1, 1], [right - 1, y + 1, -1, 1], [x + 1, bottom - 1, 1, -1], [right - 1, bottom - 1, -1, -1]]) {
    path(ctx, [[cx, cy + dy * arm], [cx, cy], [cx + dx * arm, cy]], outline ?? C.tealShade, outline ? 2 : 1.5)
  }
}

// Snapshot booleans are global, not per-region IDs. Colour only nearby motifs
// around the real player; never infer arming, dwell or a new activation state.
function playerNear(b: PaperTerrainView, runtime: Runtime | undefined): boolean {
  if (!runtime) return false
  const { x, y } = runtime.player
  const halfHeight = runtime.cavern?.sliding ? 8 : 14
  return x + 10 > b.left && x - 10 < b.right && y + halfHeight > b.top && y - halfHeight < b.bottom
}

function slideReach(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, appearance: Appearance) {
  const b = bounds(entity), { runtime, outline } = appearance
  const status = slideStatus(entity, runtime), directions = slideDirections(entity)
  ctx.save(); clip(ctx, b); regionFrame(ctx, b, outline)
  // Versioned arrows describe intent; only the runtime owner receives active ink.
  const x0 = b.left + 36 + Math.max(0, Math.floor((view.left - b.left - 36) / 72)) * 72
  const y0 = b.top + 40 + Math.max(0, Math.floor((view.top - b.top - 40) / 64)) * 64
  for (let y = y0; y < Math.min(b.bottom - 5, view.bottom + 10); y += 64) for (let x = x0; x < Math.min(b.right - 5, view.right + 20); x += 72) {
    for (const d of directions) {
      const near = status.owner && status.drive === d && Math.abs(runtime!.player.x - x) < 60 && Math.abs(runtime!.player.y - y) < 48
      const offset = directions.length === 2 ? d * 8 : 0
      path(ctx, [[x + offset - d * 8, y - 7], [x + offset + d * 2, y], [x + offset - d * 8, y + 7], [x + offset - d * 4, y]], near ? C.gold : `${C.tealShade}AC`, 1.2, `${C.paper}${near ? 'C0' : '50'}`)
      path(ctx, [[x + offset - d * 4, y], [x + offset + d * 2, y]], near ? C.gold : `${C.tealLight}A0`, 1)
    }
  }
  // A small tilted sheet links the region to tilt input without adding a sign
  // sprite or a physical object at the source cell.
  const x = b.left + 17, y = b.top + 16
  if (x + 28 >= view.left && x - 8 <= view.right && y + 11 >= view.top && y - 11 <= view.bottom) {
    path(ctx, [[x - 7, y - 6], [x + 2, y - 10], [x + 8, y + 7], [x - 1, y + 10], [x - 7, y - 6]], C.tealShade, 1.4)
    path(ctx, [[x - 3, y - 5], [x + 1, y - 7]], C.paper, 1)
    for (const d of directions) { const ax = x + 18 + (directions.length === 2 ? d * 5 : 0); path(ctx, [[ax - d * 3, y - 4], [ax + d * 3, y], [ax - d * 3, y + 4]], status.drive === d ? C.gold : C.tealShade, 1.6) }
    if (runtime) { ctx.beginPath(); ctx.arc(x + 2, y + 14, 3, 0, Math.PI * 2); ctx.strokeStyle = status.inputAvailable || status.owner ? C.gold : C.tealShade; ctx.stroke(); if (status.drive) { ctx.fillStyle = C.gold; ctx.fill() } }
  }
  ctx.restore()
}

function climbingPaper(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, appearance: Appearance) {
  const b = bounds(entity), { runtime, outline } = appearance
  const climbing = runtime?.alpine?.climbing === true && playerNear(b, runtime)
  ctx.save(); clip(ctx, b); regionFrame(ctx, b, outline)
  // Transparent folds and small staggered grips read as a climbable backing.
  // There is no opaque rock fill or solid cap: the region supplies no collision.
  const x0 = b.left + Math.max(0, Math.floor((view.left - b.left) / 64)) * 64
  const y0 = b.top + Math.max(0, Math.floor((view.top - b.top) / 32)) * 32
  for (let y = y0; y < Math.min(b.bottom, view.bottom); y += 32) for (let x = x0; x < Math.min(b.right, view.right); x += 64) {
    const span = Math.min(64, b.right - x), alternating = Math.round((y - b.top) / 32) % 2
    path(ctx, [[x + 2, y], [x + span - 2, y + 32], [x + 2, y + 32]], `${C.paperShade}30`, .5, `${C.paper}16`)
    const cx = x + span * (alternating ? .65 : .35), cy = y + 17
    const near = climbing && Math.abs(runtime!.player.x - cx) < 42 && Math.abs(runtime!.player.y - cy) < 38
    path(ctx, [[cx - 6, cy + 2], [cx - 3, cy - 4], [cx + 6, cy - 3], [cx + 4, cy + 3]], near ? C.gold : C.ink, 1, C.paper)
    path(ctx, [[cx - 6, cy + 2], [cx + 1, cy - 1], [cx + 4, cy + 3]], near ? C.gold : C.tealShade, .8, near ? C.gold : C.teal)
    path(ctx, [[cx - 3, cy - 3], [cx + 4, cy - 2]], C.paper, .7)
  }
  ctx.restore()
}

function lantern(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, appearance: Appearance) {
  // Match the existing cave light source, including its offset above the cell.
  // A soft reach has no shield edge; only authoring selection exposes the radius.
  const { x, y, radius } = lampGeometry(entity)
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, `${C.glow}38`); glow.addColorStop(.25, `${C.glow}20`); glow.addColorStop(1, `${C.glow}00`)
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()
  if (appearance.showReach) {
    ctx.strokeStyle = appearance.outline ?? `${C.tealLight}A0`; ctx.lineWidth = 1.2; ctx.setLineDash([3, 7]); ctx.stroke(); ctx.setLineDash([])
  }
  const body = { left: x - 15, top: y - 23, right: x + 15, bottom: entity.y * TILE + 32 }
  if (!overlaps(body, view)) return
  // The narrow stand is lamp furniture, never a ledge or a collision platform.
  path(ctx, [[x - 2, y + 13], [x - 2, entity.y * TILE + 28], [x + 2, entity.y * TILE + 28], [x + 2, y + 13]], C.tealShade, 1, C.teal)
  path(ctx, [[x - 9, entity.y * TILE + 31], [x - 4, entity.y * TILE + 26], [x + 4, entity.y * TILE + 26], [x + 9, entity.y * TILE + 31]], C.ink, 1, C.paperShade)
  ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y - 17, 5, Math.PI, Math.PI * 2); ctx.stroke()
  path(ctx, [[x - 11, y - 9], [x, y - 15], [x + 11, y - 9], [x + 8, y + 10], [x, y + 16], [x - 8, y + 10]], C.ink, 1.4, C.paper)
  path(ctx, [[x - 11, y - 9], [x - 2, y - 5], [x, y + 16], [x - 8, y + 10]], C.paperShade, .7, C.paperShade)
  path(ctx, [[x - 2, y - 5], [x + 11, y - 9], [x + 8, y + 10], [x, y + 16]], C.tealLight, .7, C.glow)
  path(ctx, [[x - 12, y - 9], [x, y - 16], [x + 12, y - 9], [x + 2, y - 5]], C.ink, 1, C.teal)
  path(ctx, [[x - 8, y + 10], [x, y + 16], [x + 8, y + 10]], C.tealShade, 2)
  path(ctx, [[x + 4, y - 3], [x + 3, y + 8]], '#FFFFFFB0', 1)
}

/** Shared editor, ghost and runtime artwork; no simulation, assets or text fallback. */
export function drawPaperJourney(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: PaperTerrainView, appearance: Appearance = {}): boolean {
  if (!isPaperJourneyKind(entity.kind)) return false
  if (!paperJourneyVisible(entity, view)) return true
  ctx.save(); clip(ctx, view); ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
  switch (entity.kind) {
    case 'slideZone': slideReach(ctx, entity, view, appearance); break
    case 'fixedLamp': lantern(ctx, entity, view, appearance); break
    case 'climbWall': climbingPaper(ctx, entity, view, appearance); break
  }
  ctx.restore()
  return true
}
