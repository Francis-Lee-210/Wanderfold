import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import { paperCompassPose } from '../desktop-playtest/paper-prefabs'
import { spikeHasSolidBacking } from './paper-atlas'
import { alpineInkSprite, alpineSprite } from './alpine-pack'
import { gouacheInkSprite, gouacheSprite } from './gouache-pack'
import { roundInkSprite, roundSprite } from './round-door-pack'

export const UNIVERSAL_TRAVERSAL_KINDS = ['flameVent', 'slideZone', 'compassBridge', 'fallZone', 'tiltElevator', 'spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight'] as const
export const isThemedTraversalKind = (kind: string) => (UNIVERSAL_TRAVERSAL_KINDS as readonly string[]).includes(kind)
export interface TraversalView { left: number; top: number; right: number; bottom: number }
interface Appearance { mechanism?: MechanismState; runtime?: DesktopState; view?: TraversalView; outline?: string; feedback?: boolean }
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const overlaps = (a: TraversalView, b: TraversalView) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
export const themeRolePrefix = (level: Pick<LevelDocumentV2, 'themeId'>) => level.themeId === 'alpine-rain' ? 'rain-' : level.themeId === 'round-door-volcanic' ? 'volcanic-' : ''

export function traversalMaterial(level: Pick<LevelDocumentV2, 'assetPackId' | 'themeId'>) {
  const alpine = level.assetPackId === 'alpine-gouache-v1', round = level.assetPackId === 'round-door-gouache-v1'
  const prefix = themeRolePrefix(level), sprite = alpine ? alpineSprite : round ? roundSprite : gouacheSprite
  return { sprite: (c: CanvasRenderingContext2D, role: string, x: number, y: number, w: number, h: number) => {
    const draw = role.startsWith('flame-') ? alpine ? alpineInkSprite : round ? roundInkSprite : gouacheInkSprite : sprite
    return draw(c, `${prefix}shared-${role}`, x, y, w, h)
  },
    ink: round ? prefix ? '#373641' : '#514838' : alpine ? '#354954' : '#244d50',
    muted: round ? prefix ? '#908994' : '#b19a77' : alpine ? '#b1c2bd' : '#83b6ab',
    light: round ? prefix ? '#c0e1d7' : '#f2d493' : alpine ? '#f4d494' : '#cbf3d8',
    gold: '#e4c58c', danger: '#dd8c70' }
}
function line(c: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], color: string, width = 1.5) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = color; c.lineWidth = width; c.stroke()
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill() }
function arc(c: CanvasRenderingContext2D, x: number, y: number, r: number, start: number, end: number, color: string, width = 2) {
  c.beginPath(); c.arc(x, y, r, start, end); c.strokeStyle = color; c.lineWidth = width; c.stroke()
}
function bounds(e: LevelEntity): TraversalView { return { left: e.x * 32, top: e.y * 32, right: (e.x + e.width) * 32, bottom: (e.y + e.height) * 32 } }

/** The direction is versioned; V1 retains its original rightward reach. */
export function slideDirections(e: Pick<LevelEntity, 'definitionVersion' | 'parameters'>): readonly number[] {
  return e.definitionVersion < 2 || e.parameters.direction === 'right' ? [1] : e.parameters.direction === 'left' ? [-1] : [-1, 1]
}
export function slideStatus(e: LevelEntity, runtime?: Pick<DesktopState, 'player' | 'cavern'> & Partial<Pick<DesktopState, 'inputs' | 'station' | 'paused' | 'phase'>>) {
  const owner = runtime?.cavern?.slideOwnerId === e.id
  const drive = owner ? runtime?.cavern?.slideDriveDirection ?? 0 : 0
  const input = runtime?.inputs?.find(v => v.source === 'tiltX' && v.enabled && Number.isFinite(v.value))
  const b = bounds(e), p = runtime?.player, half = runtime?.cavern?.sliding ? 8 : 14
  const inside = !!p && p.x + 10 > b.left && p.x - 10 < b.right && p.y + half > b.top && p.y - half < b.bottom
  const currentTarget = !runtime?.cavern?.slideOwnerId || owner
  const stationTarget = !runtime?.station || runtime.station.id === e.id
  return { owner, drive, inputAvailable: !!input && inside && currentTarget && stationTarget && !runtime?.paused && (!runtime?.phase || runtime.phase === 'playing') && !drive }
}

function region(c: CanvasRenderingContext2D, e: LevelEntity, view: TraversalView, runtime: DesktopState | undefined, color: string, outline?: string) {
  const b = bounds(e), w = b.right - b.left, h = b.bottom - b.top
  c.save(); c.beginPath(); c.rect(b.left, b.top, w, h); c.clip()
  if (!runtime) { c.strokeStyle = outline ?? color; c.setLineDash([3, 8]); c.lineWidth = 1.2; c.strokeRect(b.left + 1, b.top + 1, w - 2, h - 2); c.setLineDash([]) }
  const x0 = b.left + 32 + Math.max(0, Math.floor((view.left - b.left - 32) / 80)) * 80
  const y0 = b.top + 28 + Math.max(0, Math.floor((view.top - b.top - 28) / 64)) * 64
  const material = traversalMaterial({ assetPackId: 'glowworm-gouache-v1' }), status = slideStatus(e, runtime)
  for (let y = y0; y < Math.min(b.bottom, view.bottom + 8); y += 64) for (let x = x0; x < Math.min(b.right, view.right + 12); x += 80) {
    if (e.kind === 'fallZone') {
      c.globalAlpha *= runtime ? .7 : .95
      line(c, [[x, y - 10], [x, y - 3]], color, 1)
      line(c, [[x - 6, y - 2], [x, y + 4], [x + 6, y - 2]], color, 1.4)
      c.globalAlpha /= runtime ? .7 : .95
    } else {
      const directions = slideDirections(e)
      for (const d of directions) {
        const offset = directions.length === 2 ? d * 9 : 0, active = status.owner && status.drive === d
        line(c, [[x + offset - d * 6, y - 5], [x + offset + d * 3, y], [x + offset - d * 6, y + 5]], active ? material.gold : color, active ? 2.5 : 1.4)
      }
    }
  }
  c.restore()
}

export function drawThemedSlideFeedback(c: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity, runtime: DesktopState, view?: TraversalView) {
  const b = bounds(e); if (view && !overlaps(b, view)) return
  const status = slideStatus(e, runtime), material = traversalMaterial(level), x = b.left + 12, y = b.top + 12
  c.save(); c.setLineDash([])
  // The hollow marker shows a valid available input; fill shows the observed drive owner.
  c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.strokeStyle = status.inputAvailable || status.owner ? material.light : material.muted; c.lineWidth = 1.5; c.stroke()
  if (status.drive) { c.fillStyle = material.gold; c.fill(); line(c, [[x + 9, y], [x + 9 + status.drive * 8, y]], material.gold, 2) }
  c.restore()
}

function spike(c: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity) {
  const material = traversalMaterial(level), x = e.x * 32, y = e.y * 32
  const solid = level.terrain[e.y * level.dimensions.width + e.x] === 'solid', full = e.definitionVersion >= 2
  const backed = spikeHasSolidBacking(level.terrain, level.dimensions.width, e.x, e.y, e.kind), extra = solid ? 10 : 0
  const depth = !solid && full ? 32 : 16 + extra, reverse = !solid && full ? 0 : 16
  let left = x + 5, top = y - extra, w = 22, h = depth, angle = 0
  if (e.kind === 'spikeDown') { top = y + reverse; angle = Math.PI }
  if (e.kind === 'spikeLeft') { left = x - extra; top = y + 5; w = depth; h = 22; angle = -Math.PI / 2 }
  if (e.kind === 'spikeRight') { left = x + reverse; top = y + 5; w = depth; h = 22; angle = Math.PI / 2 }
  const sideways = e.kind === 'spikeLeft' || e.kind === 'spikeRight', face = sideways ? h : w, reach = sideways ? w : h
  c.save(); c.translate(left + w / 2, top + h / 2); c.rotate(angle)
  if (!solid && backed && !full) { c.fillStyle = material.muted; c.fillRect(-face / 2, reach / 2, face, 16) }
  material.sprite(c, 'spike', -face / 2, -reach / 2, face, reach); c.restore()
}

function elevatorTrack(c: CanvasRenderingContext2D, e: LevelEntity, view: TraversalView, material: ReturnType<typeof traversalMaterial>) {
  if (!e.track.length) return
  const x = e.track[0].x * 32, w = e.width * 32, top = Math.min(...e.track.map(p => p.y)) * 32, bottom = Math.max(...e.track.map(p => p.y)) * 32 + 20
  if (view.bottom < top - 16 || view.top > bottom) return
  for (const rail of [x - 8, x + w + 8]) {
    line(c, [[rail, Math.max(top - 16, view.top)], [rail, Math.min(bottom, view.bottom)]], material.ink, 3)
    for (let y = Math.max(top, Math.ceil(view.top / 32) * 32); y < Math.min(bottom, view.bottom); y += 32) line(c, [[rail - 3, y], [rail + 3, y]], material.muted)
  }
  for (const p of e.track) if (p.y * 32 + 28 >= view.top && p.y * 32 <= view.bottom) for (const side of [-8, w + 8]) material.sprite(c, 'rail-fitting', p.x * 32 + side - 7, p.y * 32 - 4, 14, 28)
}
function elevator(c: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState | undefined, material: ReturnType<typeof traversalMaterial>) {
  const x = m?.x ?? e.x * 32, y = m?.y ?? e.y * 32, w = e.width * 32
  for (const px of [x + 5, x + w - 5]) line(c, [[px, y - 28], [px, y + 8]], material.ink, 2)
  line(c, [[x + 3, y - 28], [x + w - 3, y - 28]], material.muted, 5)
  material.sprite(c, 'deck', x, y, w, 24)
  for (const px of [x - 8, x + w + 8]) material.sprite(c, 'rail-fitting', px - 7, y - 7, 14, 28)
}
function compass(c: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState | undefined, material: ReturnType<typeof traversalMaterial>) {
  const x = e.x * 32, y = e.y * 32, w = e.width * 32, h = e.height * 32, cx = x + w / 2, cy = y + h / 2 + 6
  c.save(); c.globalAlpha *= !m || !m.materialized ? .55 : 1; c.translate(cx, cy); c.rotate(m ? paperCompassPose(e, m).deck : -Math.PI / 3)
  material.sprite(c, 'deck', -w / 2, -6, w, 18); c.restore()
  material.sprite(c, 'compass-ring', x, y, w, h)
  if (!m) {
    const headings: Record<string, number> = { north: 0, east: 250, south: 500, west: 750 }, target = headings[String(e.parameters.direction)] ?? 0
    const tolerance = Number(e.parameters.toleranceDegrees ?? 30) * Math.PI / 180, angle = target * Math.PI / 500 - Math.PI / 2
    arc(c, cx, cy, Math.min(w, h) / 2 - 7, angle - tolerance, angle + tolerance, material.gold, 4)
  }
}

export function drawThemedTraversalFeedback(c: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity, m: MechanismState, view?: TraversalView) {
  if (e.kind !== 'compassBridge' && e.kind !== 'tiltElevator') return
  const material = traversalMaterial(level), w = e.width * 32, h = e.height * 32
  const x = e.kind === 'tiltElevator' ? m.x : e.x * 32, y = e.kind === 'tiltElevator' ? m.y : e.y * 32
  if (view && !overlaps({ left: x - 20, top: y - 34, right: x + w + 20, bottom: y + h + 36 }, view)) return
  c.save(); c.setLineDash([]); if (!m.enabled) c.globalAlpha *= .55
  if (e.kind === 'compassBridge') {
    const cx = x + w / 2, cy = y + h / 2 + 6, radius = Math.min(w, h) / 2 - 7, pose = paperCompassPose(e, m)
    const tolerance = Number(e.parameters.toleranceDegrees ?? 30) * Math.PI / 180, target = pose.target * Math.PI / 500 - Math.PI / 2
    arc(c, cx, cy, radius, target - tolerance, target + tolerance, material.gold, 4)
    arc(c, cx, cy, radius * .72, -Math.PI / 2, -Math.PI / 2 + clamp(m.progress) * Math.PI * 2, material.light, 3)
    if (pose.showNeedle) { c.save(); c.translate(cx, cy); c.rotate(pose.needle); line(c, [[0, radius * .2], [0, -radius * .68]], material.gold, 2.5); line(c, [[-5, -radius * .58], [0, -radius * .68], [5, -radius * .58]], material.light, 2); c.restore() }
    dot(c, cx, cy, 5, m.materialized ? material.light : material.muted)
    for (const side of [-1, 1]) {
      const sx = cx + side * (w / 2 + 5), plate = cy + 11 + (m.locked ? Math.min(1, m.lockedAgeMs / 240) * 9 : 0)
      line(c, [[sx - 8, cy + 23], [sx - 8, cy + 12], [sx + 8, cy + 12], [sx + 8, cy + 23]], material.ink, 3)
      line(c, [[sx - 9, plate], [sx + 9, plate]], m.locked ? material.gold : material.muted, 4)
      if (m.locked) line(c, [[sx, cy + 16], [sx - side * 11, cy + 16]], material.light, 3)
    }
  } else {
    const cx = x + w / 2, cy = y + 28, input = m.inputValue ?? 0
    if (m.enabled && !m.docked && input !== 0 && !m.blocked) { const d = input > 0 ? -1 : 1; line(c, [[cx - 5, cy - d * 3], [cx, cy + d * 3], [cx + 5, cy - d * 3]], material.light, 2.5) }
    else { dot(c, cx, cy, 3, m.blocked ? material.danger : m.departureReady ? material.light : material.gold); if (m.reboardRequired) arc(c, cx, cy, 7, 0, Math.PI * 1.6, material.gold) }
  }
  if (m.blocked) { c.strokeStyle = material.danger; c.lineWidth = 2; c.strokeRect(x - 2, y - 2, w + 4, 28) }
  c.restore()
}

/** Ordinary theme drawing reads state and keeps region art separate from collision. */
export function drawThemedTraversal(c: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity, appearance: Appearance): boolean {
  if (!isThemedTraversalKind(e.kind)) return false
  const { mechanism: m, runtime, outline } = appearance, material = traversalMaterial(level), b = bounds(e)
  const view = appearance.view ?? b, live = e.kind === 'tiltElevator' ? { left: (m?.x ?? b.left) - 18, top: (m?.y ?? b.top) - 34, right: (m?.x ?? b.left) + e.width * 32 + 18, bottom: (m?.y ?? b.top) + 36 } : { ...b, left: b.left - 12, top: b.top - 12, right: b.right + 12, bottom: b.bottom + 30 }
  c.save(); if (appearance.view) { c.beginPath(); c.rect(view.left, view.top, view.right - view.left, view.bottom - view.top); c.clip() }
  if (e.kind === 'tiltElevator') elevatorTrack(c, e, view, material)
  if (overlaps(live, view)) {
    if (e.kind.startsWith('spike')) spike(c, level, e)
    else if (e.kind === 'slideZone' || e.kind === 'fallZone') region(c, e, view, runtime, e.kind === 'fallZone' ? material.danger : material.muted, outline)
    else if (e.kind === 'tiltElevator') elevator(c, e, m, material)
    else if (e.kind === 'compassBridge') compass(c, e, m, material)
    else if (e.kind === 'flameVent' && !runtime) {
      material.sprite(c, 'vent', b.left - 4, b.bottom - 10, b.right - b.left + 8, 22)
      c.strokeStyle = outline ?? '#e7b170'; c.lineWidth = 1.5; c.setLineDash([4, 5]); c.strokeRect(b.left + 3, b.top, b.right - b.left - 6, b.bottom - b.top); c.setLineDash([])
    }
    if (outline) { c.strokeStyle = outline; c.lineWidth = 2; c.strokeRect(b.left - 2, b.top - 2, b.right - b.left + 4, b.bottom - b.top + 4) }
  }
  c.restore()
  if (m && appearance.feedback !== false) drawThemedTraversalFeedback(c, level, e, m, appearance.view)
  if (runtime && e.kind === 'slideZone' && appearance.feedback !== false) drawThemedSlideFeedback(c, level, e, runtime, appearance.view)
  return true
}
