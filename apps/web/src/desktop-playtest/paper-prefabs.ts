import type { LevelEntity } from '@journalocracy/contracts'
import { drawPaperPlatform, drawPaperSprite } from '../art/paper-atlas'
import type { MechanismState } from './types'

type Point = readonly [number, number]
type Bounds = { x: number; y: number; width: number; height: number }
const P = { ink: '#223c42', paper: '#f0e6d2', mist: '#b9cdcb', moss: '#5c8b7a', light: '#eab85f', danger: '#aa5250' }
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
const param = (e: LevelEntity, key: string) => Number(e.parameters[key])

function path(ctx: CanvasRenderingContext2D, points: readonly Point[], stroke: string, width = 1.5, fill?: string) {
  ctx.beginPath(); ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke()
}
function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke?: string) {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h)
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h) }
}
function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke() }
}
function arc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, start: number, sweep: number, color: string, width: number) {
  if (sweep <= 0) return
  ctx.beginPath(); ctx.arc(x, y, r, start, start + sweep); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke()
}

/** Presentation pose shared with PaperCompassPose; heading validation stays in Dart. */
export function paperCompassPose(entity: LevelEntity, view: MechanismState) {
  const headings: Record<string, number> = { north: 0, east: 250, south: 500, west: 750 }
  const target = headings[String(entity.parameters.direction)] ?? 0
  if (entity.definitionVersion >= 2) return {
    target, deck: view.bridgeAngle,
    needle: view.bridgeAngle + target * Math.PI / 500,
    showNeedle: true,
  }
  const error = view.inputValue == null ? null : ((view.inputValue - target + 1500) % 1000 - 500) * .36
  const accepted = error != null && Math.abs(error) <= param(entity, 'toleranceDegrees')
  const deck = target === 0 && (view.locked || accepted) ? 0 : view.bridgeAngle
  return {
    target, deck,
    needle: target === 0 ? deck : (view.locked ? target : view.inputValue ?? target) * Math.PI / 500,
    showNeedle: target === 0 || view.inputValue != null || view.locked,
  }
}

/** Dovetail receiver plus a flush gold pressure plate. The deck does not bounce. */
function clampAt(ctx: CanvasRenderingContext2D, x: number, y: number, right: boolean, view: MechanismState, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(right ? scale : -scale, scale)
  path(ctx, [[0, 0], [22, 0], [22, 19], [0, 19], [0, 13], [8, 16], [8, 5], [0, 8]], P.ink, 1.2, P.moss)
  if (view.locked) path(ctx, [[-7, 8], [0, 8], [7, 5.5], [7, 15.5], [0, 13], [-7, 13]], P.ink, 1.2, P.paper)
  const t = clamp(view.lockedAgeMs / 240), fall = clamp(t / .65)
  const rebound = t > .65 ? Math.sin((t - .65) / .35 * Math.PI) * -1.5 : 0
  const plateY = view.locked ? -9 + 12 * fall * fall + rebound : -9
  path(ctx, [[15, -8], [15, 15]], `${P.ink}80`, 1.2)
  rect(ctx, -4, plateY, 24, 4, P.light, P.ink)
  path(ctx, [[-1, plateY + 1], [16, plateY + 1]], P.paper, .8)
  circle(ctx, 15, 14, 1.6, P.ink)
  ctx.restore()
}

function compass(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState) {
  const width = e.width * 32, height = e.height * 32, y = v.y + height / 2
  const cx = v.x + width / 2, cy = y + 6, pose = paperCompassPose(e, v)
  if (!v.active) for (let x = v.x; x < v.x + width; x += 14) path(ctx, [[x, y], [x + 6, y]], `${P.paper}8c`, 1)
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(pose.deck)
  drawPaperSprite(ctx, 'compass-bridge-deck', -width / 2, -6, width, 12); ctx.restore()
  // The opaque cardinal badges preserve W/E whitespace over the rotating deck.
  drawPaperSprite(ctx, 'compass-bridge-ring', v.x, v.y, width, height)
  const tolerance = param(e, 'toleranceDegrees') * Math.PI / 180
  arc(ctx, cx, cy, 122, pose.target * Math.PI / 500 - Math.PI / 2 - tolerance, tolerance * 2, P.light, 5)
  arc(ctx, cx, cy, 96, -Math.PI / 2, clamp(v.progress) * Math.PI * 2, P.light, 4)
  if (pose.showNeedle) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(pose.needle)
    drawPaperSprite(ctx, 'compass-bridge-needle', -12, -86, 24, 128); ctx.restore()
  }
  drawPaperSprite(ctx, 'compass-bridge-hub', cx - 16, cy - 16, 32, 32)
  for (const left of [true, false]) {
    const edge = left ? v.x : v.x + width, shore = edge + (left ? -9 : 9)
    path(ctx, [[edge, y + 12], [shore, y + 14]], P.moss, 3)
    clampAt(ctx, shore, y + 14, !left, v, .75)
  }
}

function folding(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState) {
  const width = e.width * 32, left = e.parameters.foldDirection === 'right'
  const hinge = left ? v.x : v.x + width, shore = left ? v.x + width : v.x
  rect(ctx, hinge - (left ? 12 : 4), v.y + 3, 16, 12, P.moss)
  if (v.materialized) drawPaperPlatform(ctx, v.x, v.y, width)
  else {
    ctx.save(); ctx.translate(hinge, v.y)
    if (!left) ctx.scale(-1, 1)
    ctx.rotate(-Math.PI / 2 + clamp(v.foldProgress) * Math.PI / 2)
    for (let x = 0; x < width; x += 16) {
      rect(ctx, x + 1, 2, 14, 8, `${P.paper}b8`)
      path(ctx, [[x + 2, 3], [x + 8, 9], [x + 14, 3]], v.blocked ? P.danger : P.moss, 2)
    }
    ctx.restore()
  }
  clampAt(ctx, shore, v.y, left, v)
  circle(ctx, hinge, v.y, 4.5, v.locked ? P.light : P.ink); circle(ctx, hinge, v.y, 1.8, P.paper)
  for (let i = 0; i < 3; i++) circle(ctx, shore + (left ? 1 : -1) * (4 + i * 6), v.y + 24, 1.6, (i + .5) / 3 <= v.progress ? P.light : `${P.ink}4d`)
}

export const isPaperTransport = (e: LevelEntity) => e.kind === 'ferryPlatform' || e.kind === 'tiltElevator'

function floorNumber(ctx: CanvasRenderingContext2D, cx: number, cy: number, floor: number) {
  const masks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
  const segments: readonly (readonly Point[])[] = [[[0, 0], [4, 0]], [[4, 0], [4, 4]], [[4, 4], [4, 8]], [[4, 8], [0, 8]], [[0, 8], [0, 4]], [[0, 4], [0, 0]], [[0, 4], [4, 4]]]
  const digits = String(floor).split('').map(Number)
  ctx.save(); ctx.translate(cx - (digits.length * 5 - 1) / 2, cy - 4)
  for (let i = 0; i < digits.length; i++) {
    for (let segment = 0; segment < 7; segment++) if ((masks[digits[i]] & (1 << segment)) !== 0) path(ctx, segments[segment].map(([x, y]) => [x + i * 5, y]), P.ink, 1)
  }
  ctx.restore()
}

/** Fixed rails and stops; their coordinates never follow the moving platform. */
export function paintPaperTransportTrack(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState, visible: Bounds) {
  if (e.track.length === 0) return
  const vertical = e.kind === 'tiltElevator', width = e.width * 32
  if (vertical) {
    const top = Math.min(...e.track.map(p => p.y * 32)) - 32, bottom = Math.max(...e.track.map(p => p.y * 32)) + 24
    for (const x of [e.track[0].x * 32 - 8, e.track[0].x * 32 + width + 8]) {
      path(ctx, [[x, top], [x, bottom]], `${P.moss}99`, 2)
      for (let y = top + Math.max(0, Math.ceil((visible.y - top) / 24)) * 24; y <= Math.min(bottom, visible.y + visible.height); y += 24) path(ctx, [[x - 3, y], [x + 3, y]], `${P.moss}99`, 2)
    }
  } else path(ctx, e.track.map(p => [p.x * 32 + width / 2, p.y * 32 + 30]), `${P.mist}80`, 2)
  const docks = vertical ? e.track : [e.track[0], e.track[e.track.length - 1]]
  docks.forEach((dock, index) => {
    const x = dock.x * 32, y = dock.y * 32
    const occupied = v.docked && Math.abs(v.x - x) < 2 && Math.abs(v.y - y) < 2
    const accent = occupied ? v.departureReady ? P.moss : P.light : P.paper
    for (const right of [false, true]) {
      const sideX = x + (right ? width + 7 : -7), sign = right ? 1 : -1
      rect(ctx, sideX - 3, y - 4, 6, 28, P.ink)
      rect(ctx, sideX - 4, y + 2, 8, 5, accent)
      path(ctx, [[sideX, y + 24], [sideX + sign * 12, y + 24], [sideX + sign * 12, y + 17]], P.moss, 3)
    }
    if (vertical) { rect(ctx, x - 29.5, y - 1, 13, 18, accent, P.ink); floorNumber(ctx, x - 23, y + 8, index + 1) }
  })
}

function departureMarker(ctx: CanvasRenderingContext2D, v: MechanismState, x: number, y: number) {
  const color = v.blocked ? P.danger : v.docked && !v.departureReady ? P.light : P.moss
  rect(ctx, x - 7, y - 4, 14, 8, color)
  path(ctx, v.departureReady ? [[x - 4, y], [x - 1, y + 2], [x + 4, y - 2]] : [[x, y - 2], [x, y + 2]], P.paper, 1.5)
}

function ferry(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState) {
  const width = e.width * 32, half = width / 2, input = clamp(v.inputValue ?? 0, -1000, 1000) / 1000
  ctx.save(); ctx.translate(v.x + half, v.y + 12); ctx.rotate(v.docked ? 0 : input * .045)
  path(ctx, [[-half + 1, 0], [half - 1, 0], [half - 17, 21], [-half + 16, 18]], P.ink, 1.5, P.paper)
  path(ctx, [[-half + 1, 0], [0, 7], [half - 1, 0], [half - 17, 21], [-half + 16, 18]], P.moss, 1, P.moss)
  path(ctx, [[0, 0], [half - 17, 21]], `${P.ink}80`, 1.5); path(ctx, [[0, 0], [-half + 16, 18]], `${P.ink}80`, 1.5); ctx.restore()
  drawPaperPlatform(ctx, v.x, v.y, width)
  ctx.save(); ctx.translate(v.x + 15, v.y + 4); ctx.rotate(input * .5)
  path(ctx, [[0, 5], [0, -17]], P.ink, 3); rect(ctx, -8, -19, 16, 5, P.light); ctx.restore()
  departureMarker(ctx, v, v.x + width - 14, v.y + 21)
  if (v.blocked) path(ctx, [[v.x + 5, v.y + 16], [v.x + 15, v.y + 25]], P.danger, 3)
}

function elevator(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState) {
  const width = e.width * 32
  for (const x of [v.x + 5, v.x + width - 5]) path(ctx, [[x, v.y - 27], [x, v.y + 8]], P.ink, 2)
  rect(ctx, v.x + 3, v.y - 29, width - 6, 5, P.paper)
  path(ctx, [[v.x + 7, v.y - 12], [v.x + width - 7, v.y - 12]], `${P.moss}b3`, 2)
  drawPaperPlatform(ctx, v.x, v.y, width)
  for (const x of [v.x - 5, v.x + width + 5]) { circle(ctx, x, v.y + 6, 5, P.ink); circle(ctx, x, v.y + 6, 2.5, v.docked ? P.light : P.mist) }
  const input = v.inputValue ?? 0, cx = v.x + width / 2, cy = v.y + 22
  if (!v.docked && input !== 0 && !v.blocked) {
    const sign = input > 0 ? -1 : 1
    path(ctx, [[cx - 5, cy - sign * 3], [cx, cy + sign * 3], [cx + 5, cy - sign * 3]], P.light, 2.5)
  } else departureMarker(ctx, v, cx, cy)
}

/** Same single-reflection geometry as mobile PaperPrismBeam. */
export function paperPrismBeam(e: LevelEntity, v: MechanismState, visibleBounds?: Bounds, bankMounted = false) {
  const target = param(e, 'target'), input = v.inputValue
  const fullCircle = e.definitionVersion >= 2, difference = (input ?? target - 450) - target
  const delta = fullCircle ? ((difference + 1000) % 2000 + 2000) % 2000 - 1000 : difference
  const aimed = v.locked || v.active || (input != null && Math.abs(delta) <= param(e, 'tolerance'))
  const angle = aimed ? 0 : fullCircle ? delta * Math.PI / 1000 : clamp(delta * Math.PI / 1000, -Math.PI * .38, Math.PI * .38)
  const mirror: Point = [v.x + (bankMounted ? -22 : 28), v.y + 34], receiver: Point = [v.x + e.width * 32 + (bankMounted ? 22 : -13), v.y + 34]
  const clip = { x: v.x + (bankMounted ? -40 : 5), y: v.y + 1, width: e.width * 32 + (bankMounted ? 80 : -12), height: (e.height - 1) * 32 - 4 }
  const end = aimed ? receiver : prismRayExit(mirror, [Math.cos(angle), Math.sin(angle)], fullCircle && visibleBounds ? visibleBounds : clip)
  return { aimed, mirror, receiver, source: [mirror[0], v.y + 12] as Point, end, rotation: Math.PI / 4 + angle / 2 }
}

function prismRayExit(origin: Point, direction: Point, bounds: Bounds): Point {
  if (bounds.width <= 0 || bounds.height <= 0) return origin
  let near = 0, far = Infinity
  for (const [position, delta, low, high] of [
    [origin[0], direction[0], bounds.x, bounds.x + bounds.width],
    [origin[1], direction[1], bounds.y, bounds.y + bounds.height],
  ]) {
    if (Math.abs(delta) < 1e-10) {
      if (position < low || position > high) return origin
      continue
    }
    const first = (low - position) / delta, last = (high - position) / delta
    near = Math.max(near, Math.min(first, last)); far = Math.min(far, Math.max(first, last))
    if (far < near) return origin
  }
  return [origin[0] + direction[0] * far, origin[1] + direction[1] * far]
}

export function paintPaperPrism(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState, visibleBounds?: Bounds, appearance: { bankMounted?: boolean; authoring?: boolean; outline?: string } = {}) {
  // Authoring uses a dashed alignment guide, never an activated runtime beam.
  const beam = paperPrismBeam(e, appearance.authoring ? { ...v, inputValue: param(e, 'target') } : v, visibleBounds, appearance.bankMounted), [mx, my] = beam.mirror, [rx, ry] = beam.receiver
  const width = e.width * 32, deckY = v.y + (e.height - 1) * 32
  if (appearance.bankMounted) for (const x of [mx, rx]) {
    path(ctx, [[x - 3, my + 12], [x - 3, deckY - 5], [x + 3, deckY - 5], [x + 3, my + 12]], appearance.outline ?? P.ink, 1.2, P.moss)
    path(ctx, [[x - 14, deckY], [x - 10, deckY - 6], [x + 10, deckY - 6], [x + 14, deckY]], appearance.outline ?? P.ink, 1.2, P.paper)
  }
  path(ctx, [[mx - 9, v.y + 2], [mx + 9, v.y + 2], [mx + 6, v.y + 12], [mx - 6, v.y + 12]], P.ink, 1.5, P.paper)
  path(ctx, [[mx - 4, v.y + 12], [mx + 4, v.y + 12]], P.light, 3)
  circle(ctx, mx, my, 13, P.mist, P.ink)
  for (const [from, to] of [[beam.source, beam.mirror], [beam.mirror, beam.end]]) {
    if (appearance.authoring) { ctx.setLineDash([4, 5]); path(ctx, [from, to], `${P.moss}99`, 1.3); ctx.setLineDash([]) }
    else { path(ctx, [from, to], `${P.light}2e`, 7); path(ctx, [from, to], P.light, 2.5); path(ctx, [from, to], P.paper, .8) }
  }
  path(ctx, [[rx, ry + 10], [rx, deckY + (appearance.bankMounted ? -3 : 6)], [v.x + width - 2, deckY + (appearance.bankMounted ? -3 : 6)]], beam.aimed && !appearance.authoring ? P.light : P.moss, 2)
  ctx.save(); ctx.translate(mx, my); ctx.rotate(beam.rotation)
  rect(ctx, -12, -3, 24, 6, P.ink)
  path(ctx, [[-10, -2], [10, -2]], P.paper, 2.5); path(ctx, [[-7, 2], [7, 2]], P.moss, 1); ctx.restore()
  circle(ctx, mx, my, 2, P.light)
  rect(ctx, rx - 8.5, ry - 12, 17, 24, P.ink)
  rect(ctx, rx - 9, ry - 6, 5, 12, beam.aimed && !appearance.authoring ? P.light : P.paper)
  circle(ctx, rx + 1, ry, 4, v.active ? P.light : P.moss)
  arc(ctx, rx + 1, ry, 8, -Math.PI / 2, clamp(v.progress) * Math.PI * 2, P.light, 2)
  if (appearance.authoring) {
    ctx.setLineDash([5, 4]); rect(ctx, v.x, deckY, width, 12, `${P.paper}44`, appearance.outline ?? P.moss); ctx.setLineDash([])
    for (let x = v.x + 16; x < v.x + width; x += 32) path(ctx, [[x - 5, deckY + 4], [x, deckY + 9], [x + 5, deckY + 4]], `${P.moss}88`, 1)
  } else if (v.active) {
    drawPaperPlatform(ctx, v.x, deckY, width)
    for (const x of [v.x + 5, v.x + width - 5]) rect(ctx, x - 3, deckY + 2, 6, 8, P.light)
  } else for (let i = 0; i < e.width; i++) {
    const x = v.x + i * 32, unfolded = clamp(v.foldProgress * e.width - i)
    ctx.save(); ctx.translate(x + 1, deckY + 2); ctx.rotate((1 - unfolded) * Math.PI / 2)
    path(ctx, [[0, 2], [29, 2], [24, 10], [6, 8]], v.blocked ? P.danger : P.moss, 1.3, `${P.paper}99`)
    path(ctx, [[2, 3], [24, 9]], P.paper, 1.3); ctx.restore()
    path(ctx, [[x + 10, deckY + 1], [x + 18, deckY + 1]], `${P.moss}66`, 1)
  }
}

/** Returns false for unchanged legacy instruments handled by renderer.ts. */
export function paintPaperPrefab(ctx: CanvasRenderingContext2D, e: LevelEntity, v: MechanismState, visibleBounds?: Bounds): boolean {
  const painter = e.kind === 'compassBridge' ? compass : e.kind === 'foldingBridge' ? folding : e.kind === 'ferryPlatform' ? ferry : e.kind === 'tiltElevator' ? elevator : e.kind === 'prismBridge' ? paintPaperPrism : null
  if (!painter) return false
  ctx.save(); painter(ctx, e, v, visibleBounds); ctx.restore()
  return true
}
