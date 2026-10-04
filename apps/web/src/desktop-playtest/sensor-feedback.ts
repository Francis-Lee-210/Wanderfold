import { COMPONENTS, isMovingMarkedShore, isWindFieldControl } from '@journalocracy/contracts'
import type { ChannelSource, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'

export function sensorResponders(level: LevelDocumentV2, source: ChannelSource): readonly LevelEntity[] {
  const bindings = new Set(level.channels.filter(channel => channel.source === source).map(channel => channel.id))
  return level.entities.filter(entity => entity.binding && bindings.has(entity.binding))
}

const specializedReachKinds = new Set(['slideZone', 'headlamp', 'lightSwarm', 'piton', 'blizzard'])

/** Proximity is presentation only; the runtime still decides input acceptance. */
export function nearbySensor(entity: LevelEntity, state: DesktopState): boolean {
  if (state.station) return state.station.id === entity.id
  if (state.nearbyStations.includes(entity.id) || state.eligibleMovingIds?.includes(entity.id) ||
    state.eligibleWindIds?.includes(entity.id) || state.riddenMovingId === entity.id ||
    state.riddenTransport?.id === entity.id || state.controlledTransport?.id === entity.id ||
    state.controlledWindId === entity.id) return true
  if (receivingSensorInput(entity, state)) return true
  // These theme-specific reaches are not generic stationary previews. Keep
  // their nearby controls discoverable without claiming they accept input.
  if (!specializedReachKinds.has(entity.kind)) return false
  const area = entity.activation ?? entity
  const left = area.x * 32, top = area.y * 32
  const dx = Math.max(left - state.player.x, 0, state.player.x - (left + area.width * 32))
  const dy = Math.max(top - state.player.y, 0, state.player.y - (top + area.height * 32))
  return dx * dx + dy * dy <= 64 * 64
}

export function reportsSensorInput(entity: LevelEntity): boolean { return !specializedReachKinds.has(entity.kind) }

/** A materialized result can persist after input ends. Count samples, not results. */
export function receivingSensorInput(entity: LevelEntity, state: DesktopState): boolean {
  if (!reportsSensorInput(entity) || state.phase !== 'playing' || (state.paused && !state.station) ||
    (state.station && state.station.id !== entity.id) || state.needsFreshInputIds?.includes(entity.id)) return false
  if (isWindFieldControl(entity) && (state.controlledWindId !== entity.id || !state.eligibleWindIds?.includes(entity.id))) return false
  if (isMovingMarkedShore(entity) && !state.eligibleMovingIds?.includes(entity.id)) return false
  const mechanism = state.mechanisms.find(item => item.id === entity.id)
  return !!mechanism?.enabled && mechanism.inputValue != null && Number.isFinite(mechanism.inputValue)
}

export function requiredSensorAction(entity: LevelEntity, source?: ChannelSource): string {
  const p = entity.parameters
  const hold = Number(p.dwellMs ?? p.chargeMs ?? 0) / 1000
  if (entity.kind === 'compassBridge') return `Face ${p.direction}; stay within ±${p.toleranceDegrees}° for ${hold} s.`
  if (entity.kind === 'compassBeacon') return `Face ${Math.round(Number(p.target) * .36)}° (±${Math.round(Number(p.tolerance) * .36)}°) for ${hold} s.`
  if (entity.kind === 'foldingBridge') return `Tilt ${p.foldDirection} at least ${Number(p.target) - Number(p.tolerance)}; hold the lowered board for ${hold} s.`
  if (entity.kind === 'rhythmLock') return `Send ${p.beats} beats, ${Number(p.intervalMs) / 1000} s apart (±${Number(p.toleranceMs) / 1000} s).`
  if (entity.kind === 'resonanceSwitch') return 'Send one gentle motion pulse to toggle its linked response.'
  if (entity.kind === 'ferryPlatform') return isMovingMarkedShore(entity) ? 'Enter the moving Marked shore, keep neutral briefly, then tilt left or right. Jumping inside the area keeps control; reboard after docking.' : 'Board the ferry, keep neutral briefly, then hold left or right. Reboard after docking.'
  if (entity.kind === 'tiltElevator') return isMovingMarkedShore(entity) ? 'Enter the moving Marked shore, keep neutral at each stop, then tilt forward to rise or back to descend. Jumping inside the area keeps control.' : 'Board the elevator, keep neutral at each stop, then tilt forward to rise or back to descend.'
  if (entity.kind === 'railPlatform') return isMovingMarkedShore(entity) ? 'Tilt left or right inside the moving Marked shore. Jumping inside the area keeps control.' : 'Tilt left or right inside its Marked shore to move along the track.'
  if (entity.kind === 'windField') {
    const inputSource = source ?? (isWindFieldControl(entity) && p.axis === 'horizontal' ? 'tiltX' : 'tiltY')
    const action = inputSource === 'audioLevel' ? 'Sustain sound to increase the wind; sound drives rightward or upward wind.' : inputSource === 'tiltX' ? 'Tilt left or right; return to neutral to stop the wind.' : 'Tilt forward or back; return to neutral to stop the wind.'
    return `${action} ${isWindFieldControl(entity) ? 'Control this wind anywhere inside its entire field, including while jumping.' : 'Legacy wind accepts input only in its separate fixed Marked shore.'}`
  }
  if (entity.kind === 'stabilityBridge') return `Keep stability at least ${p.threshold} for ${hold} s; the bridge lasts ${Number(p.holdMs) / 1000} s.`
  if (entity.kind === 'quietCrystal') return `Keep the input at or below ${p.threshold} for ${hold} s.`
  if (entity.kind === 'proximityWard') return `Send an uncover pulse for ${Number(p.durationMs) / 1000} s of protection.`
  if (entity.kind === 'pressureLift') return `Change pressure around ballast ${p.ballast} to move the island.${isMovingMarkedShore(entity) ? ' Control continues while jumping inside its moving Marked shore.' : ''}`
  if (entity.kind === 'regionStar') return 'Choose a coarse region value to seed its constellation.'
  if (entity.kind === 'slideZone') {
    const direction = entity.definitionVersion < 2 ? 'right' : p.direction === 'both' ? 'left or right' : String(p.direction)
    return `Enter this reach, return tilt to Neutral, then hold Tilt ${direction} to slide. Keep holding that direction to continue; return to Neutral before reversing.`
  }
  if (entity.kind === 'headlamp') return 'Send a short sound pulse inside this reach to light the headlamp.'
  if (entity.kind === 'lightSwarm') return 'Send a short sound pulse near the colony to guide its lights.'
  if (entity.kind === 'piton') return 'Send a short sound while climbing within reach to set this safety piton.'
  if (entity.kind === 'blizzard') return `Sustain sound at least ${p.threshold} while grounded on a slope in the storm.`
  if ('target' in p) return `Match ${p.target} (±${p.tolerance ?? 0}) and hold for ${hold} s.`
  if ('threshold' in p) return `Keep the input at least ${p.threshold} for ${hold} s.`
  return `Use the input in the authored reach of ${COMPONENTS[entity.kind].label}.`
}

export interface SensorFeedback { text: string; progress?: number; progressLabel?: string }
const fraction = (value: number) => Math.min(1, Math.max(0, value))

/** Runtime observations only: linked enabled state never means calibrated. */
export function sensorFeedback(entity: LevelEntity, state: DesktopState): SensorFeedback {
  if (state.station && state.station.id !== entity.id) return { text: 'Paused outside this isolated preview' }
  const mechanism = state.mechanisms.find(item => item.id === entity.id)
  if (entity.kind === 'slideZone') {
    if (state.paused) return { text: 'Paused · slide input released' }
    const c = state.cavern
    if (c?.slideOwnerId === entity.id && c.slideDriveDirection) return { text: `Sliding ${c.slideDriveDirection < 0 ? 'left' : 'right'} · keep holding the direction` }
    const p = state.player, half = c?.sliding ? 8 : 14
    const inside = p.x + 10 > entity.x * 32 && p.x - 10 < (entity.x + entity.width) * 32 && p.y + half > entity.y * 32 && p.y - half < (entity.y + entity.height) * 32
    if (!inside) return { text: 'Move into this slide reach' }
    if (c?.sliding) return { text: 'Crouched under a low ceiling · slide drive released' }
    return { text: 'Return tilt to Neutral, then hold an allowed direction' }
  }
  const moving = isMovingMarkedShore(entity)
  if (isWindFieldControl(entity)) {
    if (mechanism && !mechanism.enabled) return { text: 'Disabled by a linked signal' }
    if (!state.eligibleWindIds?.includes(entity.id)) return { text: 'Move into this wind field to control it' }
    if (state.paused) return { text: 'Paused · wind input released' }
    if (state.controlledWindId !== entity.id) return { text: 'Choose this wind field to control it' }
    if (state.needsFreshInputIds?.includes(entity.id)) return { text: 'Ready here · use a control again to start this wind' }
    if (!mechanism || mechanism.inputValue == null || !Number.isFinite(mechanism.inputValue) || !Number.isFinite(mechanism.windStrength)) return { text: 'Missing or invalid input · use a control to start this wind' }
    return windFeedback(entity, mechanism.windStrength)
  }
  if (moving) {
    if (!state.eligibleMovingIds?.includes(entity.id)) return { text: 'Move into this platform’s moving Marked shore' }
    if (mechanism?.blocked) return { text: 'Blocked · move clear of the responding object' }
    if (mechanism && !mechanism.enabled) return { text: 'Disabled by a linked signal' }
    if (state.needsFreshInputIds?.includes(entity.id)) return { text: 'Ready here · use a control again to start this platform' }
  }
  const currentTransport = state.controlledTransport ?? state.riddenTransport
  const transport = currentTransport?.id === entity.id ? currentTransport : null
  if (transport) {
    if (transport.reboardRequired) return { text: 'Docked · step ashore and board again' }
    if (transport.docked && !transport.departureReady) return { text: 'Waiting for neutral · keep the boarding input centred' }
    return { text: transport.docked ? 'Ready to depart · hold a direction' : mechanism?.active ? 'Moving · release to return to neutral' : 'Stopped along the route · hold a direction to continue' }
  }
  if (entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator') return { text: moving ? mechanism?.active ? 'Moving · control continues inside the moving Marked shore' : 'Ready here · use Neutral, then a direction' : 'Board this vehicle to control it' }
  if (entity.kind === 'piton' && state.alpine?.confirmed.includes(entity.id)) return { text: 'Activated · piton confirmed' }
  // Cavern/alpine reaches have their own runtime and do not expose generic
  // mechanism activation or dwell. Do not invent a completion percentage.
  if (!entity.activation && !moving) return { text: 'Use this input inside its authored reach' }
  if (mechanism?.blocked) return { text: 'Blocked · move clear of the responding object' }
  if (mechanism && !mechanism.enabled) return { text: 'Disabled by a linked signal' }
  // Continuous active flags mean input/response, rather than completion.
  if (mechanism?.inputValue != null && (entity.kind === 'railPlatform' || entity.kind === 'pressureLift')) return { text: `Track position · ${Math.round(fraction(mechanism.progress) * 100)}%` }
  if (mechanism && entity.kind === 'windField' && mechanism.inputValue != null) return windFeedback(entity, mechanism.windStrength)
  if (['stabilityBridge', 'foldingBridge', 'prismBridge', 'compassBridge'].includes(entity.kind)) {
    if (mechanism?.materialized) return { text: 'Activated' }
    if (entity.kind === 'prismBridge' && mechanism?.locked) return { text: `Calibrated · unfolding ${Math.round(fraction(mechanism.foldProgress) * 100)}%` }
    if (entity.kind === 'stabilityBridge' && mechanism?.active) return { text: 'Charged · move clear so the bridge can appear' }
  } else if (!['railPlatform', 'pressureLift', 'windField'].includes(entity.kind) && mechanism?.active) return { text: 'Activated' }
  const nearby = state.station?.id === entity.id || state.nearbyStations.includes(entity.id) || (moving && state.eligibleMovingIds?.includes(entity.id)) || mechanism?.inputValue != null
  if (!nearby) return { text: 'Move into the Marked shore on solid ground' }
  if (entity.kind === 'rhythmLock') return { text: `Rhythm · ${mechanism?.beats ?? 0} / ${entity.parameters.beats} beats`, progress: fraction(mechanism?.progress ?? 0), progressLabel: 'Beats received' }
  if (entity.kind === 'resonanceSwitch') return { text: mechanism && mechanism.progress < 1 ? 'Cooling down · wait before the next pulse' : 'Ready for one motion pulse' }
  if (!mechanism || mechanism.inputValue == null) return { text: 'Ready here · use the controls to start input' }
  return progressFeedback(entity, mechanism)
}

export function windDirection(entity: LevelEntity, strength: number): 'left' | 'right' | 'up' | 'down' {
  return entity.parameters.axis === 'vertical' ? strength < 0 ? 'down' : 'up' : strength < 0 ? 'left' : 'right'
}
function windFeedback(entity: LevelEntity, strength: number): SensorFeedback {
  return { text: strength === 0 ? 'Receiving neutral input · wind strength 0%' : `Wind ${windDirection(entity, strength)} · intensity ${Math.round(fraction(Math.abs(strength)) * 100)}%` }
}

function progressFeedback(entity: LevelEntity, mechanism: MechanismState): SensorFeedback {
  if ('dwellMs' in entity.parameters || 'chargeMs' in entity.parameters) {
    const progress = fraction(mechanism.progress)
    return { text: progress > 0 ? `Hold steady · ${Math.round(progress * 100)}%` : 'Adjust toward the target, then hold steady', progress, progressLabel: 'Activation progress' }
  }
  return { text: 'Receiving live input' }
}

export function headingDirection(value: number): string {
  return ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][Math.round(value * 8 / 1000) % 8]
}
