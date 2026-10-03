import type { LevelEntity } from '@journalocracy/contracts'
import { paintPaperPrism } from '../desktop-playtest/paper-prefabs'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import { paperPack } from './paper-pack.generated'
import type { PaperTerrainView } from './paper-terrain'

const C = paperPack.palette, TILE = 32
type Point = readonly [number, number]
type Swarm = NonNullable<DesktopState['cavern']>['swarms'][number]
type Runtime = Pick<DesktopState, 'cavern' | 'elapsedSeconds'>
interface Appearance { runtime?: Runtime; mechanism?: MechanismState; outline?: string }
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const overlaps = (a: PaperTerrainView, b: PaperTerrainView) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

export const isPaperLightMaterialKind = (kind: string) => kind === 'stabilityBridge' || kind === 'prismBridge' || kind === 'lightSwarm'

/** Visual extents include bank furniture and the colony's resting light. */
export function paperLightMaterialBounds(e: LevelEntity): PaperTerrainView {
  const x = e.x * TILE, y = e.y * TILE
  if (e.kind === 'lightSwarm') return { left: x + 16 - 50, top: y + 16 - 50, right: x + 16 + 50, bottom: y + 16 + 50 }
  // Inactive prism panels can hang 31px below the unchanged deck top.
  if (e.kind === 'prismBridge') return { left: x - 40, top: y, right: x + e.width * TILE + 40, bottom: y + (e.height - 1) * TILE + 34 }
  return { left: x, top: y - 2, right: x + e.width * TILE, bottom: y + 32 }
}

function path(ctx: CanvasRenderingContext2D, points: readonly Point[], stroke: string, width = 1.2, fill?: string) {
  ctx.beginPath(); ctx.moveTo(...points[0]); for (const point of points.slice(1)) ctx.lineTo(...point)
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke()
}
function clip(ctx: CanvasRenderingContext2D, view: PaperTerrainView) {
  ctx.beginPath(); ctx.rect(view.left, view.top, view.right - view.left, view.bottom - view.top); ctx.clip()
}

function steady(ctx: CanvasRenderingContext2D, e: LevelEntity, appearance: Appearance) {
  const v = appearance.mechanism, x = v?.x ?? e.x * TILE, y = v?.y ?? e.y * TILE, width = e.width * TILE
  const authoring = !appearance.runtime, materialized = v?.materialized === true
  const fraction = clamp(materialized ? (v?.remainingMs ?? 0) / Number(e.parameters.holdMs) : v?.progress ?? 0)
  const fading = materialized && fraction < .25, accent = appearance.outline ?? (fading ? C.coral : C.gold)
  const count = Math.ceil(width / 24), span = width / count
  // Only the real materialized state has a continuous support line at y. The
  // panels and loose light slivers never change the twelve-pixel collision band.
  if (materialized || authoring) {
    if (authoring) ctx.setLineDash([6, 5])
    path(ctx, [[x, y], [x + width, y]], authoring ? appearance.outline ?? C.tealLight : accent, 2)
    ctx.setLineDash([])
  }
  for (let i = 0; i < count; i++) {
    const left = x + i * span, cx = left + span / 2, right = left + span
    if (materialized || authoring) {
      ctx.save(); ctx.globalAlpha *= authoring ? .62 : .35 + Math.min(1, fraction * 4) * .55
      path(ctx, [[left + 2, y + 2], [right - 2, y + 2], [right - 5, y + 10], [cx, y + 7], [left + 4, y + 11]], accent, 1, C.paper)
      path(ctx, [[left + 4, y + 3], [cx, y + 7], [right - 5, y + 3]], C.tealLight, .8)
      ctx.restore()
    } else {
      path(ctx, [[left + 3, y + 5], [cx, y + 12], [right - 3, y + 5]], `${C.tealLight}99`, 1)
    }
    const lit = (i + .5) / count <= fraction
    path(ctx, [[cx - 4, y + 15], [cx + 4, y + 15]], materialized ? lit ? C.gold : `${C.ink}33` : lit ? C.tealLight : `${C.tealLight}66`, 2)
    if (i % 2 === 0 && (authoring || fading)) {
      // Dispersing scraps signify expiring light; no slab drops or new hazard.
      path(ctx, [[cx - 3, y + 21], [cx + 3, y + 23], [cx, y + 28]], `${accent}80`, .8, `${accent}35`)
    }
  }
}

/** Neutral data for the explicitly dashed, non-playing authoring preview. */
function previewMechanism(e: LevelEntity): MechanismState {
  return { id: e.id, x: e.x * TILE, y: e.y * TILE, active: false, enabled: true, progress: 0, blocked: false,
    seed: 0, windStrength: 0, inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false,
    foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null }
}

function colony(ctx: CanvasRenderingContext2D, swarm: Swarm, elapsed: number) {
  const { x, y } = swarm, lit = swarm.remaining > 0, radius = lit ? swarm.radius : 50
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, `${C.glow}${lit ? '38' : '25'}`); glow.addColorStop(.35, `${C.glow}14`); glow.addColorStop(1, `${C.glow}00`)
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()
  const offsets: Point[] = [[-15, -10], [8, -14], [20, 3], [-6, 10], [1, -1]]
  offsets.forEach(([dx, dy], i) => {
    const flap = .8 + Math.sin(elapsed * 7 + i * 1.7) * .2
    ctx.save(); ctx.translate(x + dx + Math.sin(elapsed * 1.4 + i) * 1.2, y + dy + Math.cos(elapsed * 1.1 + i) * 1.2)
    for (const side of [-1, 1]) {
      path(ctx, [[side, 0], [side * 7 * flap, -5], [side * 9 * flap, 1], [side * 2, 3]], C.tealShade, .8, C.paper)
      path(ctx, [[side, 0], [side * 9 * flap, 1], [side * 2, 3]], C.paperShade, .6, C.paperShade)
    }
    path(ctx, [[0, -3], [2.4, 1], [0, 5], [-2.4, 1]], C.tealShade, .8, lit ? C.gold : C.glow)
    ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(0, -4, 1.5, 0, Math.PI * 2); ctx.fill()
    path(ctx, [[0, -4], [-2, -6]], C.tealShade, .7)
    ctx.restore()
  })
}

/** Raw snapshots carry their own origin; no entity-order or flight inference. */
export function drawPaperLightSwarms(ctx: CanvasRenderingContext2D, swarms: readonly Swarm[], view: PaperTerrainView, elapsed: number) {
  for (const swarm of swarms) {
    const radius = swarm.remaining > 0 ? swarm.radius : 50
    if (!overlaps({ left: swarm.x - radius, top: swarm.y - radius, right: swarm.x + radius, bottom: swarm.y + radius }, view)) continue
    ctx.save(); clip(ctx, view); colony(ctx, swarm, elapsed); ctx.restore()
  }
}

/** Paper/Pixel only. Other themes retain their existing artwork and routing. */
export function drawPaperLightMaterial(ctx: CanvasRenderingContext2D, e: LevelEntity, view: PaperTerrainView, appearance: Appearance = {}): boolean {
  if (!isPaperLightMaterialKind(e.kind)) return false
  if (appearance.runtime && (e.kind === 'lightSwarm' || !appearance.mechanism)) return true
  const projectsBeam = e.kind === 'prismBridge' && e.definitionVersion >= 2 && !!appearance.runtime
  const position = appearance.mechanism ? { ...e, x: appearance.mechanism.x / TILE, y: appearance.mechanism.y / TILE } : e
  if (!projectsBeam && !overlaps(paperLightMaterialBounds(position), view)) return true
  ctx.save(); clip(ctx, view); ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
  if (e.kind === 'stabilityBridge') steady(ctx, e, appearance)
  else if (e.kind === 'prismBridge') paintPaperPrism(ctx, e, appearance.mechanism ?? previewMechanism(e), {
    x: view.left, y: view.top, width: view.right - view.left, height: view.bottom - view.top,
  }, { bankMounted: true, authoring: !appearance.runtime, outline: appearance.outline })
  else colony(ctx, { x: (e.x + .5) * TILE, y: (e.y + .5) * TILE, radius: Number(e.parameters.radius), remaining: 0 }, 0)
  if (appearance.outline) {
    const b = e.kind === 'lightSwarm' ? { left: e.x * TILE, top: e.y * TILE, right: (e.x + e.width) * TILE, bottom: (e.y + e.height) * TILE } : paperLightMaterialBounds(e)
    ctx.strokeStyle = appearance.outline; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]); ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top)
  }
  ctx.restore()
  return true
}
