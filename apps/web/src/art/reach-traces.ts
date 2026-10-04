import type { LevelEntity } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'

export interface ReachView { left: number; top: number; right: number; bottom: number }
type ReachRuntime = Pick<DesktopState, 'player' | 'cavern'> & Partial<Pick<DesktopState, 'inputs' | 'station' | 'paused' | 'phase'>>
interface Appearance { runtime?: ReachRuntime; color: string; gold?: string; outline?: string; inPlay?: boolean }
const bounds = (e: LevelEntity): ReachView => ({ left: e.x * 32, top: e.y * 32, right: (e.x + e.width) * 32, bottom: (e.y + e.height) * 32 })

/** V1 keeps its original rightward instruction without rewriting the document. */
export function slideDirections(e: Pick<LevelEntity, 'definitionVersion' | 'parameters'>): readonly number[] {
  return e.definitionVersion < 2 || e.parameters.direction === 'right' ? [1] : e.parameters.direction === 'left' ? [-1] : [-1, 1]
}
export function slideStatus(e: LevelEntity, runtime?: ReachRuntime) {
  const owner = runtime?.cavern?.slideOwnerId === e.id
  const input = runtime?.inputs?.find(v => v.source === 'tiltX' && v.enabled && Number.isFinite(v.value))
  const b = bounds(e), p = runtime?.player, half = runtime?.cavern?.sliding ? 8 : 14
  const inside = !!p && p.x + 10 > b.left && p.x - 10 < b.right && p.y + half > b.top && p.y - half < b.bottom
  const eligible = inside && !runtime?.paused && (!runtime?.phase || runtime.phase === 'playing')
  const observed = owner ? runtime?.cavern?.slideDriveDirection ?? 0 : 0
  const drive = eligible && slideDirections(e).includes(observed) ? observed : 0
  const currentTarget = !runtime?.cavern?.slideOwnerId || owner
  const stationTarget = !runtime?.station || runtime.station.id === e.id
  return { owner, drive, inputAvailable: !!input && eligible && currentTarget && stationTarget && !drive }
}

function stroke(c: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], color: string, width: number) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = color; c.lineWidth = width; c.stroke()
}
/** A brush broadens gently at its tail and tapers at the travelling end. */
function flow(c: CanvasRenderingContext2D, x: number, y: number, direction: number, length: number, color: string, active: boolean) {
  const half = length / 2, thickness = active ? 2 : 1.15
  c.save(); c.translate(x, y); c.scale(direction, 1); c.fillStyle = color
  c.beginPath(); c.moveTo(-half, 1.5)
  c.quadraticCurveTo(-half * .1, -4 - thickness, half, 0)
  c.quadraticCurveTo(-half * .1, -2 + thickness, -half, 1.5 + thickness)
  c.closePath(); c.fill(); c.restore()
}

/** Shared non-solid reach art. All geometry stays inside the authored rectangle. */
export function drawReachTraces(c: CanvasRenderingContext2D, e: LevelEntity, view: ReachView, appearance: Appearance): boolean {
  if (e.kind !== 'slideZone' && e.kind !== 'fallZone') return false
  const b = bounds(e), w = b.right - b.left, h = b.bottom - b.top
  if (b.left >= view.right || b.right <= view.left || b.top >= view.bottom || b.bottom <= view.top) return true
  const { color, runtime, outline } = appearance, playing = !!runtime || appearance.inPlay, status = slideStatus(e, runtime), directions = slideDirections(e)
  c.save(); c.beginPath(); c.rect(b.left, b.top, w, h); c.clip(); c.setLineDash([]); c.lineCap = 'round'
  // Keep the entire exact boundary visible in play, including a minimum reach.
  c.save(); c.globalAlpha *= outline ? .75 : playing ? .36 : .48
  c.strokeStyle = outline ?? color; c.lineWidth = 1
  c.strokeRect(b.left + .5, b.top + .5, w - 1, h - 1); c.restore()
  const arm = Math.min(8, w / 4, h / 4)
  c.save(); c.globalAlpha *= outline ? .95 : .75
  for (const [x, y, dx, dy] of [[b.left + 1, b.top + 1, 1, 1], [b.right - 1, b.top + 1, -1, 1], [b.left + 1, b.bottom - 1, 1, -1], [b.right - 1, b.bottom - 1, -1, -1]]) {
    stroke(c, [[x + dx * arm, y], [x, y], [x, y + dy * arm]], outline ?? color, 1.35)
  }
  c.restore()
  // Origins are anchored to the reach, and only visible cells are visited.
  const sx = Math.min(e.kind === 'fallZone' ? 80 : 96, w), sy = Math.min(64, h)
  const startX = Math.max(0, Math.ceil((view.left - b.left - sx / 2 - 24) / sx))
  const startY = Math.max(0, Math.ceil((view.top - b.top - sy / 2 - 16) / sy))
  const endX = Math.min(Math.ceil(w / sx), Math.floor((view.right - b.left - sx / 2 + 24) / sx) + 1)
  const endY = Math.min(Math.ceil(h / sy), Math.floor((view.bottom - b.top - sy / 2 + 16) / sy) + 1)
  for (let row = startY; row < endY; row++) for (let col = startX; col < endX; col++) {
    const x = b.left + sx * (col + .5), y = b.top + sy * (row + .5), variant = (row * 7 + col * 11) % 3
    if (e.kind === 'fallZone') {
      c.save(); c.globalAlpha *= playing ? .66 : .8
      const length = Math.min(19, h - 9), bend = variant - 1
      c.strokeStyle = color; c.lineWidth = .85; c.beginPath(); c.moveTo(x - 3, y - length / 2)
      c.quadraticCurveTo(x - 3 + bend * 2, y, x - 2 + bend, y + length / 2); c.stroke()
      for (const [dx, dy, r] of [[5, -4, .8], [6 + bend, 4, 1.1], [1, 10, .65]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, Math.PI * 2); c.fillStyle = color; c.fill() }
      c.restore()
    } else for (const d of directions) {
      const active = status.drive === d, offset = directions.length === 2 ? d * Math.min(5, h / 6) : 0
      c.save(); c.globalAlpha *= active ? .95 : playing ? .54 : .72
      flow(c, x, y + offset + (variant - 1), d, Math.min(35, w - 14), active ? appearance.gold ?? '#e4c58c' : color, active); c.restore()
    }
  }
  c.restore(); return true
}
