import { isMovingMarkedShore } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import { alpineGateOpening, alpineSprite } from './alpine-pack'
import { gouacheGateOpening, gouacheSprite } from './gouache-pack'
import { roundSprite } from './round-door-pack'
import { drawThemedTraversal, drawThemedTraversalFeedback, UNIVERSAL_TRAVERSAL_KINDS, isThemedTraversalKind, themeRolePrefix } from './themed-traversal'
import type { DesktopState } from '../desktop-playtest/types'

// Each list describes an implemented painter, independently of authoring profiles.
export const THEMED_MECHANISM_KINDS = ['gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock'] as const
export const isThemedMechanismKind = (kind: string) => (THEMED_MECHANISM_KINDS as readonly string[]).includes(kind) || isThemedTraversalKind(kind)
export { UNIVERSAL_TRAVERSAL_KINDS, isThemedTraversalKind }
const themedPack = (level: Pick<LevelDocumentV2, 'assetPackId'>) => ['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'].includes(level.assetPackId)
/** Wind is procedural; Round Door gates keep their existing base-pack textures. */
export const usesSharedMechanismAtlas = (assetPackId: LevelDocumentV2['assetPackId'], kind: string) => themedPack({ assetPackId }) && isThemedMechanismKind(kind) && kind !== 'windField' && kind !== 'fallZone' && !(assetPackId === 'round-door-gouache-v1' && kind === 'gate')
export const needsSharedMechanismArt = (level: Pick<LevelDocumentV2, 'assetPackId' | 'entities'>) => level.entities.some(e => usesSharedMechanismAtlas(level.assetPackId, e.kind))
/** Select roles before decoding; six-only maps retain their existing texture set. */
export function sharedMechanismRoles(level: Pick<LevelDocumentV2, 'assetPackId' | 'themeId' | 'entities'>, runtime = false, extraKinds: readonly string[] = []): readonly string[] {
  if (!themedPack(level)) return []
  const prefix = themeRolePrefix(level), roles = new Set<string>()
  const add = (...names: string[]) => names.forEach(name => roles.add(`${prefix}shared-${name}`))
  for (const kind of [...level.entities.map(e => e.kind), ...extraKinds]) switch (kind) {
    case 'gate': if (level.assetPackId !== 'round-door-gouache-v1') add('gate-frame', 'gate-leaf'); break
    case 'railPlatform': case 'tiltElevator': add('deck', 'rail-fitting'); break
    case 'ferryPlatform': add('ferry-left', 'ferry-middle', 'ferry-right', 'ferry-dock'); break
    case 'stabilityBridge': add('deck'); break
    case 'resonanceSwitch': add('resonance'); break
    case 'rhythmLock': add('rhythm'); break
    case 'compassBridge': add('compass-ring', 'deck'); break
    case 'slideZone': if (runtime) add('slide-hero'); break
    case 'spikeUp': case 'spikeDown': case 'spikeLeft': case 'spikeRight': add('spike'); break
    case 'flameVent': add('vent'); if (runtime) for (let i = 0; i < 6; i++) add(`flame-${i}`); break
  }
  return [...roles]
}

export interface MechanismArtView { left: number; top: number; right: number; bottom: number }
interface Appearance { mechanism?: MechanismState; runtime?: DesktopState; elapsedSeconds?: number; view?: MechanismArtView; outline?: string; feedback?: boolean }
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const overlaps = (a: MechanismArtView, b: MechanismArtView) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
const mod = (value: number, size: number) => ((value % size) + size) % size

/** Material colours belong to the scene; source pixels remain unchanged. */
function art(level: LevelDocumentV2) {
  const alpine = level.assetPackId === 'alpine-gouache-v1', round = level.assetPackId === 'round-door-gouache-v1'
  const rainy = alpine && level.themeId === 'alpine-rain', volcanic = round && level.themeId === 'round-door-volcanic'
  const prefix = rainy ? 'rain-' : volcanic ? 'volcanic-' : ''
  const sprite = alpine ? alpineSprite : round ? roundSprite : gouacheSprite
  return {
    sprite: (ctx: CanvasRenderingContext2D, role: string, x: number, y: number, width: number, height: number) => sprite(ctx, `${prefix}shared-${role}`, x, y, width, height),
    ink: round ? volcanic ? '#363441' : '#514838' : alpine ? '#354954' : '#244d50',
    muted: round ? volcanic ? '#898695' : '#9b8767' : alpine ? rainy ? '#849895' : '#a0afb4' : '#71a1a0',
    light: round ? volcanic ? '#a8e0d2' : '#f2d493' : alpine ? '#f4d494' : '#cbf3d8',
    gold: '#e4c58c', danger: '#cb755d',
  }
}

function geometry(e: LevelEntity, mechanism?: MechanismState) {
  const moving = e.kind === 'railPlatform' || e.kind === 'ferryPlatform' || e.kind === 'tiltElevator'
  return { x: moving ? mechanism?.x ?? e.x * 32 : e.x * 32,
    y: moving ? mechanism?.y ?? e.y * 32 : e.y * 32, width: e.width * 32, height: e.height * 32 }
}
function gateFrame(level: LevelDocumentV2, b: ReturnType<typeof geometry>) {
  if (level.assetPackId === 'round-door-gouache-v1') return { x: b.x + b.width / 2 - 48, y: b.y + b.height - 150, width: 96, height: 150 }
  // Fit the atlas aperture to the real gate footprint, leaving both uprights visible.
  const alpine = level.assetPackId === 'alpine-gouache-v1'
  const opening = alpine ? alpineGateOpening(level.themeId === 'alpine-rain') : gouacheGateOpening()
  // Before metadata loads there are no source pixels to draw; keep a bounded preview.
  const [offsetX, offsetY, fractionW, fractionH] = opening ?? (alpine ? [.32, .23, .36, .74] : [.31, .20, .394, .775])
  const width = b.width / fractionW, height = b.height / fractionH
  return { x: b.x - width * offsetX, y: b.y - height * offsetY, width, height }
}

/** Includes the current carriage and painted fixtures, rather than its authored start. */
export function themedMechanismBounds(level: LevelDocumentV2, e: LevelEntity, mechanism?: MechanismState): MechanismArtView {
  const b = geometry(e, mechanism)
  if (e.kind === 'ferryPlatform') return { left: b.x - 10, top: b.y - 4, right: b.x + b.width + 10, bottom: b.y + 28 }
  if (e.kind === 'tiltElevator') return { left: b.x - 18, top: b.y - 34, right: b.x + b.width + 18, bottom: b.y + 36 }
  if (e.kind === 'gate') { const frame = gateFrame(level, b); return { left: Math.min(b.x, frame.x), top: Math.min(b.y, frame.y), right: Math.max(b.x + b.width, frame.x + frame.width), bottom: Math.max(b.y + b.height + 8, frame.y + frame.height) } }
  return { left: b.x - 8, top: b.y - 12, right: b.x + b.width + 8, bottom: b.y + b.height + 32 }
}

function stroke(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], colour: string, width = 1.5) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke()
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = colour; ctx.fill()
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, progress: number, colour: string) {
  ctx.beginPath(); ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + clamp(progress) * Math.PI * 2); ctx.strokeStyle = colour; ctx.lineWidth = 2.5; ctx.stroke()
}

function railTrack(ctx: CanvasRenderingContext2D, e: LevelEntity, material: ReturnType<typeof art>) {
  if (!e.track.length) return
  const width = e.width * 32
  const points = e.track.map(p => [p.x * 32 + width / 2, p.y * 32 + 21] as const)
  stroke(ctx, points, material.ink, 3); stroke(ctx, points.map(([x, y]) => [x, y - 2] as const), material.muted)
  for (const p of [e.track[0], e.track.at(-1)!]) {
    material.sprite(ctx, 'rail-fitting', p.x * 32 + width / 2 - 9, p.y * 32 + 8, 18, 26)
    stroke(ctx, [[p.x * 32 + width / 2 - 6, p.y * 32 + 30], [p.x * 32 + width / 2 + 6, p.y * 32 + 30]], material.gold, 2)
  }
}

function wind(ctx: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState | undefined, time: number, material: ReturnType<typeof art>) {
  const x = e.x * 32, y = e.y * 32, width = e.width * 32, height = e.height * 32
  ctx.strokeStyle = material.muted; ctx.lineWidth = 1; ctx.setLineDash([5, 7]); ctx.strokeRect(x + 1, y + 1, width - 2, height - 2); ctx.setLineDash([])
  // Legacy captures can retain applied force after their input sample closes.
  const strength = m?.enabled ? m.windStrength : 0
  if (m && strength === 0) return
  const vertical = e.parameters.axis === 'vertical', direction = strength < 0 ? -1 : 1
  const count = Math.min(32, Math.max(3, Math.ceil(width * height / 4096)))
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip()
  ctx.globalAlpha *= m ? .2 + Math.abs(strength) * .7 : .4
  for (let i = 0; i < count; i++) {
    const travelled = time * (24 + Math.abs(strength) * 80) * direction
    const px = x + mod(i * 73 + (vertical ? 0 : travelled), width), py = y + mod(i * 47 - (vertical ? travelled : 0), height)
    ctx.save(); ctx.translate(px, py); ctx.rotate(vertical ? direction > 0 ? -Math.PI / 2 : Math.PI / 2 : direction < 0 ? Math.PI : 0)
    ctx.beginPath(); ctx.moveTo(-12, 1); ctx.quadraticCurveTo(-4, -3, 8, 0); ctx.strokeStyle = material.light; ctx.lineWidth = 1.5; ctx.stroke()
    stroke(ctx, [[3, -3], [8, 0], [3, 3]], material.light); ctx.restore()
  }
  ctx.restore()
}

function stability(ctx: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState | undefined, material: ReturnType<typeof art>) {
  const x = e.x * 32, y = e.y * 32, width = e.width * 32
  const authoring = !m, materialized = m?.materialized === true
  const fraction = clamp(materialized ? m.remainingMs / Number(e.parameters.holdMs) : m?.progress ?? 0)
  if (authoring || materialized) {
    ctx.save(); ctx.globalAlpha *= authoring ? .35 : .35 + Math.min(1, fraction * 4) * .65
    material.sprite(ctx, 'deck', x, y, width, 24); ctx.restore()
    if (authoring) {
      ctx.setLineDash([5, 5]); stroke(ctx, [[x, y], [x + width, y]], material.light, 2); ctx.setLineDash([])
      stabilityFeedback(ctx, e, undefined, material)
    }
  }
}

function stabilityFeedback(ctx: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState | undefined, material: ReturnType<typeof art>) {
  const x = e.x * 32, y = e.y * 32, width = e.width * 32, materialized = m?.materialized === true
  const fraction = clamp(materialized ? m.remainingMs / Number(e.parameters.holdMs) : m?.progress ?? 0)
  if (materialized) stroke(ctx, [[x, y], [x + width, y]], fraction < .25 ? material.danger : material.light, 2)
  const segments = Math.max(3, Math.ceil(width / 24))
  for (let i = 0; i < segments; i++) {
    const cx = x + (i + .5) * width / segments, lit = (i + .5) / segments <= fraction
    stroke(ctx, [[cx - 4, y + 28], [cx + 4, y + 28]], lit ? material.gold : material.muted, lit ? 3 : 1)
    if (materialized && fraction < .25 && i % 2 === 0) dot(ctx, cx, y + 34 + (1 - fraction * 4) * 7, 1.5, material.light)
  }
  if (m && !materialized) for (const end of [x + 3, x + width - 3]) dot(ctx, end, y + 3, m.active ? 3 : 1.5, m.active ? material.gold : material.muted)
}

function staticMarkedShore(ctx: CanvasRenderingContext2D, e: LevelEntity, m: MechanismState, material: ReturnType<typeof art>, view?: MechanismArtView) {
  if (isMovingMarkedShore(e) || e.kind === 'windField' || e.kind === 'slideZone' || !m.activationBounds) return
  const a = m.activationBounds, top = a.y + a.height - 3
  if (view && !overlaps({ left: a.x, top, right: a.x + a.width, bottom: top + 3 }, view)) return
  ctx.save()
  if (!m.enabled) ctx.globalAlpha *= .65
  ctx.setLineDash([]); ctx.strokeStyle = m.active ? material.light : material.gold; ctx.lineWidth = 2
  ctx.strokeRect(a.x, top, a.width, 3); ctx.restore()
}

/** Functional overlays can stay legible above the Cave mask without adding light sources. */
export function drawThemedMechanismFeedback(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity, m: MechanismState, view?: MechanismArtView) {
  if (!themedPack(level) || !isThemedMechanismKind(e.kind)) return
  const material = art(level)
  // A stationary Marked shore can be detached from its device's painted bounds.
  staticMarkedShore(ctx, e, m, material, view)
  if (isThemedTraversalKind(e.kind)) { drawThemedTraversalFeedback(ctx, level, e, m, view); return }
  if (view && !overlaps(themedMechanismBounds(level, e, m), view)) return
  const b = geometry(e, m), cx = b.x + b.width / 2, cy = b.y + b.height / 2
  ctx.save(); ctx.setLineDash([])
  if (!m.enabled) { ctx.globalAlpha *= .65; stroke(ctx, [[b.x + b.width - 11, b.y + 3], [b.x + b.width - 3, b.y + 11]], material.ink, 2) }
  if (m.blocked) { ctx.strokeStyle = material.danger; ctx.lineWidth = 2; ctx.strokeRect(b.x - 2, b.y - 2, b.width + 4, Math.min(b.height + 4, 36)) }
  if (e.kind === 'resonanceSwitch') {
    const progress = clamp(m.progress), pulse = m.active ? 1 : m.inputValue !== null || progress > 0 ? 1 - progress : 0
    ring(ctx, cx, cy, 18, progress, material.gold)
    if (m.enabled && pulse > .01) { ctx.save(); ctx.globalAlpha *= pulse; for (const radius of [21, 25]) ring(ctx, cx, cy, radius, 1, material.light); ctx.restore() }
    dot(ctx, cx, cy, 3, m.enabled && (m.active || progress >= 1) ? material.light : material.muted)
  } else if (e.kind === 'rhythmLock') {
    const needed = Number(e.parameters.beats), beats = Math.min(needed, m.active ? needed : m.beats)
    for (let i = 0; i < needed; i++) dot(ctx, b.x + b.width * (i + .5) / needed, b.y + b.height - 10, 2, i < beats ? material.light : material.muted)
    if (!m.active && m.beats > 0) {
      const interval = Number(e.parameters.intervalMs), phase = Math.min(1.3, m.beatAgeMs / interval) / 1.3
      const tolerance = Number(e.parameters.toleranceMs) / interval / 1.3
      stroke(ctx, [[b.x, b.y - 8], [b.x + b.width, b.y - 8]], material.muted)
      stroke(ctx, [[b.x + b.width * (1 / 1.3 - tolerance), b.y - 8], [b.x + b.width * (1 / 1.3 + tolerance), b.y - 8]], material.gold, 4)
      dot(ctx, b.x + b.width * phase, b.y - 8, 2.5, material.light)
    }
  } else if (e.kind === 'railPlatform') {
    if (m.enabled && m.inputValue !== null && m.inputValue !== 0 && !m.blocked) {
      const direction = m.inputValue < 0 ? -1 : 1
      stroke(ctx, [[cx - direction * 4, b.y + 29 - 3], [cx + direction * 2, b.y + 29], [cx - direction * 4, b.y + 29 + 3]], material.light, 2)
    } else dot(ctx, cx, b.y + 29, 2, m.blocked ? material.danger : material.gold)
  } else if (e.kind === 'windField') {
    // Capture status is separate from the applied force, including V1 held wind.
    ctx.beginPath(); ctx.arc(b.x + 9, b.y + 9, 3, 0, Math.PI * 2); ctx.strokeStyle = material.light; ctx.lineWidth = 1.5; ctx.stroke()
    if (m.enabled && m.inputValue !== null) { ctx.fillStyle = material.light; ctx.fill() }
    if (m.enabled && m.windStrength !== 0) {
      ctx.save(); ctx.translate(b.x + 24, b.y + 12)
      const vertical = e.parameters.axis === 'vertical', reverse = m.windStrength < 0
      ctx.rotate(vertical ? reverse ? Math.PI / 2 : -Math.PI / 2 : reverse ? Math.PI : 0)
      stroke(ctx, [[-5, 0], [5, 0]], material.light, 2)
      stroke(ctx, [[1, -4], [5, 0], [1, 4]], material.light, 2); ctx.restore()
    }
  } else if (e.kind === 'stabilityBridge') {
    stabilityFeedback(ctx, e, m, material)
  } else if (e.kind === 'gate') dot(ctx, cx, b.y + b.height + 5, 2.5, m.active ? material.light : material.muted)
  ctx.restore()
}

/** Paint reads snapshots only. Source art and every support position are independent of collision. */
export function drawThemedMechanism(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, e: LevelEntity, appearance: Appearance = {}): boolean {
  if (!themedPack(level) || !isThemedMechanismKind(e.kind)) return false
  if (isThemedTraversalKind(e.kind)) return drawThemedTraversal(ctx, level, e, appearance)
  const m = appearance.mechanism, material = art(level), b = geometry(e, m), visible = !appearance.view || overlaps(themedMechanismBounds(level, e, m), appearance.view)
  ctx.save()
  if (appearance.view) { ctx.beginPath(); ctx.rect(appearance.view.left, appearance.view.top, appearance.view.right - appearance.view.left, appearance.view.bottom - appearance.view.top); ctx.clip() }
  if (m && !m.enabled) ctx.globalAlpha *= .45
  if (e.kind === 'railPlatform') railTrack(ctx, e, material)
  if (visible) {
    switch (e.kind) {
      case 'gate': {
        const open = m ? m.active : e.parameters.initiallyOpen === true
        const frame = gateFrame(level, b)
        if (level.assetPackId === 'round-door-gouache-v1') {
          roundSprite(ctx, 'gate-frame', frame.x, frame.y, frame.width, frame.height)
          if (!open) roundSprite(ctx, 'gate-leaf', b.x, b.y, b.width, b.height)
        } else {
          if (!open) material.sprite(ctx, 'gate-leaf', b.x, b.y, b.width, b.height)
          material.sprite(ctx, 'gate-frame', frame.x, frame.y, frame.width, frame.height)
        }
        break
      }
      case 'railPlatform': material.sprite(ctx, 'deck', b.x, b.y, b.width, 24); break
      case 'windField': wind(ctx, e, m, appearance.elapsedSeconds ?? 0, material); break
      case 'stabilityBridge': stability(ctx, e, m, material); break
      case 'resonanceSwitch': material.sprite(ctx, 'resonance', b.x + b.width / 2 - 18, b.y + b.height - 36, 36, 36); break
      case 'rhythmLock': material.sprite(ctx, 'rhythm', b.x + b.width / 2 - 18, b.y + b.height - 36, 36, 36); break
    }
    if (appearance.outline) { ctx.strokeStyle = appearance.outline; ctx.lineWidth = 2; ctx.strokeRect(b.x - 2, b.y - 2, b.width + 4, b.height + 4) }
  }
  ctx.restore()
  if (m && appearance.feedback !== false) drawThemedMechanismFeedback(ctx, level, e, m, appearance.view)
  return true
}
