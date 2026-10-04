import { renderRoundDoorRuntime } from './round-door-renderer'
import { paintFlameVents } from './flame-renderer'
import { paintAlpineFallback } from './alpine-fallback'
import { renderAlpineRuntime } from './alpine-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { isMovingMarkedShore } from '@journalocracy/contracts'
import { paintMovingMarkedShores } from './moving-shore'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { drawPaperPlatform, drawPaperSpike, drawPaperSprite, spikeHasSolidBacking } from '../art/paper-atlas'
import { drawPaperTerrain } from '../art/paper-terrain'
import { drawPaperHazard, isPaperHazardKind } from '../art/paper-hazards'
import { drawPaperJourney, isPaperJourneyKind } from '../art/paper-journey'
import { drawPaperLightMaterial, drawPaperLightSwarms, isPaperLightMaterialKind } from '../art/paper-light-materials'
import { paperPack } from '../art/paper-pack.generated'
import { decorationVisibility } from '../art/decoration-visibility'
import type { DesktopState } from './types'
import { isPaperTransport, paintPaperPrefab, paintPaperTransportTrack } from './paper-prefabs'

type Mechanism = DesktopState['mechanisms'][number]
type Point = readonly [number, number]
interface Bounds { x: number; y: number; width: number; height: number }

const TILE = 32
const VIEW = { width: 768, height: 432 }
const PAPER = { ink: '#223c42', paper: '#f0e6d2', mist: '#b9cdcb', moss: '#5c8b7a', light: '#eab85f', danger: '#aa5250' }
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const parameter = (entity: LevelEntity, key: string) => Number(entity.parameters[key])
const overlaps = (a: Bounds, b: Bounds) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y

function line(ctx: CanvasRenderingContext2D, points: readonly Point[], colour: string, width = 1.7, close = false, fill?: string) {
  ctx.beginPath(); ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  if (close) ctx.closePath()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke()
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string, stroke?: string) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.7; ctx.stroke() }
}

function arc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, start: number, sweep: number, colour: string, width = 3) {
  if (sweep <= 0) return
  ctx.beginPath(); ctx.arc(x, y, radius, start, start + sweep); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke()
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, fill: string, stroke?: string) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius); ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.7; ctx.stroke() }
}

function mix(a: string, b: string, amount: number) {
  const rgb = [1, 3, 5].map(offset => {
    const from = parseInt(a.slice(offset, offset + 2), 16)
    return Math.round(from + (parseInt(b.slice(offset, offset + 2), 16) - from) * clamp(amount))
  })
  return `rgb(${rgb.join(',')})`
}

/** Presentation counterpart of mobile regionConstellation; no random state. */
function constellation(seed: number): Point[] {
  const combinations = (available: number, chosen: number) => {
    if (chosen > available) return 0
    let count = 1
    for (let index = 1; index <= chosen; index++) count = Math.floor(count * (available - index + 1) / index)
    return count
  }
  let rank = (seed * 37 + 734) % 4368; let remaining = 5
  const stars: Point[] = []
  for (let cell = 0; cell < 16 && remaining > 0; cell++) {
    const count = combinations(15 - cell, remaining - 1)
    if (rank < count) { stars.push([((cell % 4 + .5) / 4 - .5) * 39, ((Math.floor(cell / 4) + .5) / 4 - .5) * 39 - 2]); remaining-- }
    else rank -= count
  }
  return stars
}

/** Instruments mirror paper_mechanism_shapes.dart and read simulation views only. */
function device(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: Mechanism) {
  const p = clamp(view.progress); const kind = entity.kind
  const ink = view.enabled ? PAPER.ink : `${PAPER.ink}59`
  const accent = view.blocked ? PAPER.danger : view.active ? PAPER.light : PAPER.moss
  const polygon = (points: readonly Point[], fill: string) => line(ctx, points, ink, 1.7, true, fill)
  const ring = (value: number, radius = 18) => arc(ctx, 0, 0, radius, -Math.PI / 2, clamp(value) * Math.PI * 2, accent)
  const targetArc = (angle: number, tolerance: number) => {
    arc(ctx, 0, 0, 18, angle - tolerance, tolerance * 2, PAPER.light, 4)
    circle(ctx, Math.cos(angle) * 18, Math.sin(angle) * 18, 2, ink)
  }
  ctx.save(); ctx.translate(view.x + entity.width * 16, view.y + entity.height * 32 - 16); ctx.lineCap = 'round'
  ctx.beginPath(); ctx.ellipse(0, 15, 15, 2, 0, 0, Math.PI * 2); ctx.fillStyle = `${PAPER.ink}1a`; ctx.fill()
  switch (kind) {
    case 'prismWheel': {
      const target = parameter(entity, 'target') / 1000 * Math.PI - Math.PI / 2
      const angle = (view.inputValue ?? (view.active ? parameter(entity, 'target') : 0)) / 1000 * Math.PI - Math.PI / 2
      targetArc(target, parameter(entity, 'tolerance') / 1000 * Math.PI)
      circle(ctx, 0, 0, 14, PAPER.paper, ink)
      ctx.save(); ctx.rotate(angle)
      for (let tooth = 0; tooth < 8; tooth++) { ctx.rotate(Math.PI / 4); line(ctx, [[11, 0], [16, 0]], ink) }
      polygon([[13, 0], [0, -9], [-9, 0], [0, 9]], mix(PAPER.paper, accent, .25 + p * .65))
      line(ctx, [[-8, 0], [12, 0]], ink); ctx.restore()
      circle(ctx, 0, 0, 3, ink); ring(p, 21)
      break
    }
    case 'compassBeacon': {
      circle(ctx, 0, 0, 15, PAPER.paper, ink)
      for (let i = 0; i < 8; i++) { const angle = i * Math.PI / 4; line(ctx, [[Math.cos(angle) * 11, Math.sin(angle) * 11], [Math.cos(angle) * 14, Math.sin(angle) * 14]], ink) }
      targetArc(parameter(entity, 'target') / 1000 * Math.PI * 2 - Math.PI / 2, parameter(entity, 'tolerance') / 1000 * Math.PI * 2)
      ctx.save(); ctx.rotate((view.inputValue ?? (view.active ? parameter(entity, 'target') : 0)) / 1000 * Math.PI * 2)
      polygon([[0, -13], [5, 3], [0, 0], [-5, 3]], accent); polygon([[0, 12], [4, 1], [-4, 1]], PAPER.mist); ctx.restore()
      circle(ctx, 0, 0, 2, ink); ring(p, 21)
      rounded(ctx, -9, -34, 18, 11, 2, PAPER.light)
      const target = parameter(entity, 'target') % 1000
      const letter: readonly Point[] = target === 0 ? [[-3, -25], [-3, -32], [3, -25], [3, -32]] : target === 250 ? [[3, -32], [-3, -32], [-3, -25], [3, -25]] : target === 500 ? [[3, -32], [-3, -32], [-3, -28.5], [3, -28.5], [3, -25], [-3, -25]] : target === 750 ? [[-4, -32], [-2, -25], [0, -29], [2, -25], [4, -32]] : [[0, -32], [3, -28.5], [0, -25], [-3, -28.5], [0, -32]]
      line(ctx, letter, ink, 1.2)
      if (target === 250) line(ctx, [[-3, -28.5], [2, -28.5]], ink, 1.2)
      break
    }
    case 'echoBellows': {
      const inflation = Math.max(p, clamp(view.inputValue ?? 0, 0, 1000) / 1000 * .8)
      const top = 6 - inflation * 23; const points: Point[] = [[-12, 12]]
      for (let i = 0; i <= 6; i++) points.push([i % 2 === 0 ? -15 : -10, 12 + (top - 12) * i / 6])
      points.push([12, top])
      for (let i = 6; i >= 0; i--) points.push([i % 2 === 0 ? 15 : 10, 12 + (top - 12) * i / 6])
      polygon(points, mix(PAPER.mist, accent, p))
      for (let i = 1; i < 6; i++) { const y = 12 + (top - 12) * i / 6; line(ctx, [[-11, y], [11, y]], ink, .9) }
      rounded(ctx, -9, top - 5, 18, 6, 2, ink)
      if (view.active) for (const dx of [-7, 0, 7]) line(ctx, [[dx, top - 9], [dx * 1.4, top - 15]], accent)
      break
    }
    case 'rhythmLock': {
      const needed = parameter(entity, 'beats'); const count = view.active ? needed : view.beats
      rounded(ctx, -17, -10, 34, 23, 4, PAPER.paper, ink)
      for (let i = 0; i < needed; i++) {
        const x = -14 + 28 * (i + .5) / needed; const height = i < count ? 19 : 7; const width = Math.min(7, 24 / needed)
        ctx.fillStyle = i < count ? accent : PAPER.mist; ctx.fillRect(x - width / 2, -8 - height / 2, width, height)
        circle(ctx, x, 8, 1.8, i < count ? ink : PAPER.mist)
      }
      ctx.beginPath(); ctx.ellipse(0, -13, 8, 11, 0, Math.PI, Math.PI * 2); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke()
      const interval = parameter(entity, 'intervalMs'); const tolerance = parameter(entity, 'toleranceMs') / interval
      const phase = view.active ? 1 : view.beats > 0 ? view.beatAgeMs / interval : 0
      line(ctx, [[-17, -29], [17, -29]], `${PAPER.ink}73`, 1)
      const width = clamp(68 * tolerance / 1.3, 3, 22)
      rounded(ctx, -17 + 34 / 1.3 - width / 2, -32.5, width, 7, 2, `${PAPER.light}99`)
      circle(ctx, -17 + clamp(phase, 0, 1.3) / 1.3 * 34, -29, 3, view.active ? PAPER.light : ink)
      break
    }
    case 'resonanceSwitch': {
      circle(ctx, 0, 0, 12, PAPER.paper, ink)
      const response = view.active ? 1 : view.inputValue != null || p > 0 ? 1 - p : 0
      circle(ctx, 0, 0, 5 + response * 4, mix(PAPER.mist, accent, response))
      if (response > .01) {
        ctx.save(); ctx.globalAlpha *= response
        for (const radius of [16, 21]) { arc(ctx, 0, 0, radius, -.8, 1.6, accent, 1.7); arc(ctx, 0, 0, radius, Math.PI - .8, 1.6, accent, 1.7) }
        ctx.restore()
      }
      break
    }
    case 'pitchBloom':
    case 'ambientBloom': {
      line(ctx, [[0, 14], [0, -3]], PAPER.moss, 2.5); polygon([[0, 7], [-11, 1], [-7, 10]], PAPER.moss)
      const petals = kind === 'pitchBloom' ? 5 : 8
      ctx.save(); ctx.translate(0, -6)
      for (let i = 0; i < petals; i++) {
        ctx.save(); ctx.rotate(i * Math.PI * 2 / petals)
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6 - p * 4, -7, 0, -8 - p * 12); ctx.quadraticCurveTo(6 + p * 4, -7, 0, 0); ctx.closePath()
        ctx.fillStyle = mix(PAPER.mist, accent, .2 + .8 * p); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.stroke(); ctx.restore()
      }
      circle(ctx, 0, 0, 4, view.active ? PAPER.light : PAPER.paper); ctx.restore()
      break
    }
    case 'quietCrystal': {
      const top = 7 - 27 * p
      polygon([[-13, 12], [-10, top + 11], [-4, top + 5], [1, 12]], PAPER.mist)
      polygon([[-6, 13], [-5, top + 4], [1, top - 4], [9, top + 4], [12, 13]], mix(PAPER.mist, accent, p))
      line(ctx, [[1, top - 3], [3, 12]], PAPER.paper)
      if (view.active) ring(1, 22)
      break
    }
    case 'proximityWard': {
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(15, -11); ctx.lineTo(12, 7); ctx.quadraticCurveTo(8, 13, 0, 18); ctx.quadraticCurveTo(-8, 13, -12, 7); ctx.lineTo(-15, -11); ctx.closePath()
      ctx.fillStyle = mix(PAPER.paper, PAPER.moss, view.active ? .7 : .1); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.7; ctx.stroke()
      line(ctx, [[-7, -1], [-1, 6], [9, -7]], view.active ? PAPER.paper : PAPER.mist, 3); ring(p, 23)
      break
    }
    case 'regionStar': {
      rounded(ctx, -19.5, -21.5, 39, 39, 4, view.active ? PAPER.ink : PAPER.mist)
      const stars = constellation(view.seed)
      line(ctx, stars, view.active ? `${PAPER.paper}99` : `${PAPER.ink}80`, 1)
      for (const [x, y] of stars) {
        circle(ctx, x, y, view.active ? 2.2 : 1.7, view.active ? PAPER.light : ink)
        if (view.active) { line(ctx, [[x - 3, y], [x + 3, y]], PAPER.light, 1); line(ctx, [[x, y - 3], [x, y + 3]], PAPER.light, 1) }
      }
      break
    }
    default:
      circle(ctx, 0, 0, 12, PAPER.paper, ink); ring(p)
  }
  if (!view.enabled) line(ctx, [[-13, 14], [13, -14]], `${PAPER.ink}73`, 2)
  ctx.restore()
}

function platform(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: Mechanism) {
  const width = entity.width * TILE; const { x, y } = view
  if (entity.kind !== 'stabilityBridge' || view.materialized) drawPaperPlatform(ctx, x, y, width)
  else {
    for (let dx = 0; dx < width; dx += 16) line(ctx, [[x + dx + 2, y + 6], [x + dx + 8, y + 9 + (1 - clamp(view.progress)) * 16], [Math.min(x + dx + 14, x + width), y + 6]], `${PAPER.moss}8c`, 2)
  }
  if (entity.kind === 'stabilityBridge') {
    const p = clamp(view.materialized ? view.remainingMs / parameter(entity, 'holdMs') : view.progress)
    const count = Math.max(3, Math.round(width / 16))
    for (let i = 0; i < count; i++) {
      const dx = x + (i + .5) * width / count; const filled = (i + .5) / count <= p
      const colour = filled ? view.materialized ? PAPER.light : PAPER.moss : `${PAPER.ink}33`
      line(ctx, [[dx - 4, y + 16], [dx + 4, y + 16], [dx, y + 24]], colour, 1, true, filled ? colour : undefined)
    }
  } else {
    const direction = view.inputValue == null ? 0 : view.inputValue - (entity.kind === 'pressureLift' ? parameter(entity, 'ballast') : 0)
    const cx = x + width / 2; const cy = y + 24
    line(ctx, [[cx - 11, cy], [cx + 11, cy]], PAPER.ink, 2)
    if (direction !== 0 && !view.blocked) {
      ctx.save(); ctx.translate(cx, cy)
      if (entity.kind === 'pressureLift') ctx.rotate(-Math.PI / 2)
      if (direction < 0) ctx.rotate(Math.PI)
      line(ctx, [[-7, -5], [0, 0], [-7, 5]], PAPER.moss, 2.5); line(ctx, [[2, -5], [9, 0], [2, 5]], PAPER.moss, 2.5); ctx.restore()
    } else circle(ctx, cx, cy, 4, view.blocked ? PAPER.danger : PAPER.moss)
    if (entity.kind === 'pressureLift') drawPaperSprite(ctx, 'sign-pressureLift', x + 3, y + 14, 18, 18)
  }
  if (view.blocked) line(ctx, [[x, y], [x + width, y + 12]], PAPER.danger, 2)
}

function mechanism(ctx: CanvasRenderingContext2D, entity: LevelEntity, view: Mechanism, visibleBounds: Bounds) {
  if (paintPaperPrefab(ctx, entity, view, visibleBounds)) return
  const { x, y } = view; const width = entity.width * TILE; const height = entity.height * TILE
  if (entity.kind === 'windField') {
    ctx.fillStyle = `${PAPER.paper}21`; ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = `${PAPER.ink}33`; ctx.lineWidth = 2; ctx.strokeRect(x, y, width, height)
    if (view.windStrength !== 0) for (let dy = 0; dy < height; dy += TILE) for (let dx = 0; dx < width; dx += TILE) {
      ctx.save(); ctx.globalAlpha *= .18 + .82 * Math.min(1, Math.abs(view.windStrength)); ctx.translate(x + dx + 16, y + dy + 16)
      if (view.windStrength < 0) ctx.rotate(Math.PI)
      drawPaperSprite(ctx, entity.parameters.axis === 'vertical' ? 'wind-up' : 'wind-right', -16, -16); ctx.restore()
    }
  } else if (entity.kind === 'railPlatform' || entity.kind === 'pressureLift' || entity.kind === 'stabilityBridge') platform(ctx, entity, view)
  else if (entity.kind === 'gate') {
    ctx.strokeStyle = view.active ? `${PAPER.ink}2e` : PAPER.ink; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, width - 4, height - 4)
    if (view.active) {
      for (let fold = 0; fold < 3; fold++) rounded(ctx, x + 2, y + fold * 3, width - 4, 5, 2, fold % 2 === 0 ? PAPER.light : PAPER.paper, PAPER.ink)
      for (const dx of [3, width - 3]) line(ctx, [[x + dx, y + 11], [x + dx, y + height - 3]], `${PAPER.moss}99`, 1)
    } else for (let dy = 0; dy < height; dy += TILE) for (let dx = 0; dx < width; dx += TILE) drawPaperSprite(ctx, 'gate', x + dx, y + dy)
  } else device(ctx, entity, view)
}

function activation(ctx: CanvasRenderingContext2D, view: Mechanism, selected: boolean, nearby: boolean) {
  if (!view.activationBounds) return
  const { x, y, width, height } = view.activationBounds
  const left = x; const top = y; const right = x + width; const bottom = y + height
  if (selected) { ctx.fillStyle = `${PAPER.light}1f`; ctx.fillRect(left, top, right - left, bottom - top) }
  for (const [cx, cy] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
    line(ctx, [[cx + (cx === left ? 9 : -9), cy], [cx, cy], [cx, cy + (cy === top ? 9 : -9)]], selected ? PAPER.light : nearby ? PAPER.moss : `${PAPER.moss}8c`, selected ? 3 : 2)
  }
}

function signalThreads(ctx: CanvasRenderingContext2D, document: LevelDocumentV2, entities: ReadonlyMap<string, LevelEntity>, views: ReadonlyMap<string, Mechanism>) {
  for (const link of document.links) {
    const source = views.get(link.from); const target = views.get(link.to)
    const fromEntity = entities.get(link.from); const toEntity = entities.get(link.to)
    if (!source || !target || !fromEntity || !toEntity || (toEntity.kind !== 'gate' && link.input !== 'enabled')) continue
    const from: Point = [source.x + fromEntity.width * 16, source.y + 10]
    const to: Point = [target.x + toEntity.width * 16, target.y + 5]; const bend = Math.min(from[1], to[1]) - 16
    const active = fromEntity.kind === 'stabilityBridge' || fromEntity.kind === 'foldingBridge' ? source.materialized : source.active
    const colour = active ? `${PAPER.moss}cc` : `${PAPER.ink}2e`
    line(ctx, [from, [from[0], bend], [to[0], bend], to], colour, active ? 2 : 1)
    line(ctx, [[to[0] - 4, to[1] - 5], to, [to[0] + 4, to[1] - 5]], colour, active ? 2 : 1)
    if (active) circle(ctx, to[0], bend, 3, PAPER.light)
  }
}

function cameraFrame(document: LevelDocumentV2, state: DesktopState): Bounds {
  const mapWidth = document.dimensions.width * TILE; const mapHeight = document.dimensions.height * TILE
  const selected = document.entities.find(entity => entity.id === state.station?.id)
  if (!selected) return {
    x: mapWidth <= VIEW.width ? (mapWidth - VIEW.width) / 2 : clamp(state.player.x - VIEW.width / 2, 0, mapWidth - VIEW.width),
    y: mapHeight <= VIEW.height ? (mapHeight - VIEW.height) / 2 : clamp(state.player.y - VIEW.height / 2, 0, mapHeight - VIEW.height),
    ...VIEW,
  }
  // A station may have a remote activation area or a long moving track. Keep
  // both the waiting traveller and the entire preview in frame, as on mobile.
  const bounds = (entity: LevelEntity): Bounds => ({ x: entity.x * TILE, y: entity.y * TILE, width: entity.width * TILE, height: entity.height * TILE })
  const union = (a: Bounds, b: Bounds): Bounds => {
    const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y)
    return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y }
  }
  let focus = union(bounds(selected), { x: state.player.x - 20, y: state.player.y - 32, width: 40, height: 64 })
  const current = state.mechanisms.find(view => view.id === selected.id)
  if (current) focus = union(focus, { x: current.x, y: current.y, width: selected.width * TILE, height: selected.height * TILE })
  if (selected.kind === 'foldingBridge') focus = union(focus, { x: selected.x * TILE, y: (selected.y - selected.width) * TILE, width: selected.width * TILE, height: selected.width * TILE })
  if (selected.kind === 'compassBridge') focus = union(focus, { x: selected.x * TILE - 8, y: selected.y * TILE - 8, width: selected.width * TILE + 16, height: selected.height * TILE + 22 })
  for (const point of selected.track) focus = union(focus, { x: point.x * TILE, y: point.y * TILE, width: selected.width * TILE, height: TILE })
  for (const link of document.links.filter(link => link.from === selected.id)) {
    const target = document.entities.find(entity => entity.id === link.to)
    if (!target) continue
    const next = union(focus, bounds(target))
    if (next.width <= 720 && next.height <= 440) focus = next
  }
  const height = Math.max(280, focus.height + 80, (focus.width + 80) * VIEW.height / VIEW.width)
  const width = height * VIEW.width / VIEW.height
  // Retain 40px of scenery at the map edge without losing the fitted subject.
  const x = width >= mapWidth + 80 ? (mapWidth - width) / 2 : clamp(focus.x + focus.width / 2 - width / 2, -40, mapWidth + 40 - width)
  const y = height >= mapHeight + 80 ? (mapHeight - height) / 2 : clamp(focus.y + focus.height / 2 - height / 2, -40, mapHeight + 40 - height)
  return { x, y, width, height }
}

/**
 * Independent desktop presentation of the shared runtime snapshot. The camera
 * and artwork read state without advancing time, changing the document, or
 * deriving collision. Canvas resources come from the shared Paper Theatre pack.
 */
export function renderDesktopPlaytest(ctx: CanvasRenderingContext2D, size: { width: number; height: number }, document: LevelDocumentV2, state: DesktopState): void {
  if (size.width <= 0 || size.height <= 0) return
  if (document.assetPackId === 'round-door-gouache-v1') { renderRoundDoorRuntime(ctx,size,document,state,(e,m,v)=>mechanism(ctx,e,m,v)); return }
  if (document.assetPackId === 'alpine-gouache-v1') { renderAlpineRuntime(ctx, size, document, state, (e,m,visible) => {
    if(e.kind.startsWith('spike')) drawPaperSpike(ctx,e.kind,e.x*32,e.y*32,document.terrain[e.y*document.dimensions.width+e.x]==='solid',spikeHasSolidBacking(document.terrain,document.dimensions.width,e.x,e.y,e.kind),e.definitionVersion===2)
    else mechanism(ctx,e,m,visible)
  }); return }
  if (document.assetPackId === 'glowworm-gouache-v1') { renderGouacheRuntime(ctx, size, document, state); return }
  const mapHeight = document.dimensions.height * TILE
  const scale = Math.min(size.width / VIEW.width, size.height / VIEW.height)
  const camera = cameraFrame(document, state); const zoom = VIEW.width / camera.width
  const visible = { x: camera.x - 64, y: camera.y - 64, width: camera.width + 128, height: camera.height + 128 }
  ctx.save(); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
  ctx.clearRect(0, 0, size.width, size.height); ctx.fillStyle = '#827494'; ctx.fillRect(0, 0, size.width, size.height)
  ctx.translate((size.width - VIEW.width * scale) / 2, (size.height - VIEW.height * scale) / 2); ctx.scale(scale, scale)
  ctx.beginPath(); ctx.rect(0, 0, VIEW.width, VIEW.height); ctx.clip(); ctx.scale(zoom, zoom); ctx.translate(-camera.x, -camera.y)
  ctx.fillStyle = '#ac9dc5'; ctx.fillRect(camera.x, camera.y, camera.width, camera.height)
  for (let column = Math.floor(visible.x / 512); column <= Math.floor((visible.x + visible.width) / 512); column++) drawPaperSprite(ctx, 'backdrop', column * 512, mapHeight - 256, 512, 256)
  const columns = document.dimensions.width; const rows = document.dimensions.height
  const left = Math.max(0, Math.floor(visible.x / TILE)); const right = Math.min(columns - 1, Math.floor((visible.x + visible.width) / TILE))
  const top = Math.max(0, Math.floor(visible.y / TILE)); const bottom = Math.min(rows - 1, Math.floor((visible.y + visible.height) / TILE))
  const decorationPolicy = decorationVisibility(document)
  const decorations = (layer: 'back' | 'front') => {
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
      const index = y * columns + x, kind = document.decorations[layer][index]
      if (kind !== 'none' && !decorationPolicy.hiddenReason(kind, index)) drawPaperSprite(ctx, kind, x * TILE, y * TILE)
    }
  }
  decorations('back')
  // Mobile extends bottom-boundary solid artwork into scenery, with no new
  // collision tiles. Empty columns and one-way ledges remain visually open.
  drawPaperTerrain(ctx, document, { left: visible.x, top: visible.y, right: visible.x + visible.width, bottom: visible.y + visible.height }, true)
  decorations('front')
  const hazardView = { left: visible.x, top: visible.y, right: visible.x + visible.width, bottom: visible.y + visible.height }
  const entities = new Map(document.entities.map(entity => [entity.id, entity])); const views = new Map(state.mechanisms.map(view => [view.id, view]))
  for (const entity of document.entities) drawPaperJourney(ctx, entity, hazardView, { runtime: state })
  for (const entity of document.entities) drawPaperLightMaterial(ctx, entity, hazardView, { runtime: state, mechanism: views.get(entity.id) })
  drawPaperLightSwarms(ctx, state.cavern?.swarms ?? [], hazardView, state.elapsedSeconds)
  for (const entity of document.entities) drawPaperHazard(ctx, entity, hazardView, { runtime: state })
  paintAlpineFallback(ctx,document,state,{ hazards: false, climbWalls: false })
  signalThreads(ctx, document, entities, views)
  for (const view of state.mechanisms) {
    const entity = entities.get(view.id)
    if (!entity || entity.kind === 'playerSpawn' || entity.kind === 'goal' || entity.kind === 'checkpoint' || entity.kind === 'slope' || entity.kind === 'flameVent' || entity.kind.startsWith('spike') || isPaperHazardKind(entity.kind)) continue
    if (isPaperJourneyKind(entity.kind) || isPaperLightMaterialKind(entity.kind)) {
      if (entity.kind !== 'slideZone' && !isMovingMarkedShore(entity)) activation(ctx, view, state.station?.id === entity.id, state.nearbyStations.includes(entity.id))
      continue
    }
    if (isPaperTransport(entity)) paintPaperTransportTrack(ctx, entity, view, visible)
    else if (entity.track.length > 1) line(ctx, entity.track.map(point => [point.x * TILE + entity.width * 16, point.y * TILE + 6] as Point), `${PAPER.ink}40`, 2)
    if (entity.kind !== 'slideZone' && !isMovingMarkedShore(entity)) activation(ctx, view, state.station?.id === entity.id, state.nearbyStations.includes(entity.id))
    const width = entity.width * TILE; const height = entity.height * TILE
    const bounds = entity.kind === 'foldingBridge' ? { x: view.x - width, y: view.y - width, width: width * 3, height: height + width + 16 } : { x: view.x - 40, y: view.y - 40, width: width + 80, height: height + 80 }
    if (!overlaps(visible, bounds)) continue
    mechanism(ctx, entity, view, camera)
    if (state.station?.id === entity.id) {
      ctx.strokeStyle = PAPER.light; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(view.x - 5, view.y - 5, width + 10, height + 10); ctx.setLineDash([])
    }
  }
  paintMovingMarkedShores(ctx, document, state)
  let checkpoint = 0
  for (const entity of document.entities) {
    const x = entity.x * TILE; const y = entity.y * TILE
    if (entity.kind === 'checkpoint') {
      drawPaperSprite(ctx, state.checkpoints.includes(checkpoint++) ? 'checkpoint-lit' : 'checkpoint-unlit', x, y, entity.width * TILE, entity.height * TILE)
    } else if (entity.kind.startsWith('spike')) {
      drawPaperSpike(ctx, entity.kind, x, y, document.terrain[entity.y * columns + entity.x] === 'solid', spikeHasSolidBacking(document.terrain, columns, entity.x, entity.y, entity.kind), entity.definitionVersion === 2)
    } else if (entity.kind === 'goal') drawPaperSprite(ctx, 'goal', x + entity.width * 16 - 24, y + entity.height * TILE - 64, 48, 64)
  }
  const player = state.player
  const sliding = state.phase === 'playing' && state.cavern?.sliding === true
  const pose = state.phase === 'completed' ? 'finish' : state.phase === 'respawning' ? 'death' : sliding ? 'idle' : !player.grounded ? player.velocityY < 0 ? 'jump' : 'fall' : Math.abs(player.velocityX) > 10 ? 'run' : 'idle'
  const count = paperPack.animationFrames[pose]; const clock = state.tick * state.fixedStep
  const frame = pose === 'idle' || pose === 'run' ? Math.floor(clock * (pose === 'idle' ? 1.6 : 12)) % count : pose === 'finish' || pose === 'death' ? count - 1 : 0
  // The shared core lowers the sliding body to an 8px half-height. Compress
  // existing artwork around those real feet; normal poses keep the 14px anchor.
  const leftFacing = (state.cavern?.facing ?? (player.velocityX < -1 ? -1 : 1)) < 0
  ctx.save(); ctx.translate(player.x, player.y + (sliding ? 8 : 14))
  if (leftFacing) ctx.scale(-1, 1)
  const spriteHeight = sliding ? 24 : 40
  drawPaperSprite(ctx, `traveller-${pose}-${frame}`, -16, -38 * spriteHeight / 40, 40, spriteHeight); ctx.restore()
  paintFlameVents(ctx,state)
  ctx.restore()
}
