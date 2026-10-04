import type { LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'

/** Reads the authoritative bridge pose while retaining definition-1 heading presentation. */
export function compassPose(entity: LevelEntity, view: MechanismState) {
  const headings: Record<string, number> = { north: 0, east: 250, south: 500, west: 750 }
  const target = headings[String(entity.parameters.direction)] ?? 0
  if (entity.definitionVersion >= 2) return {
    target, deck: view.bridgeAngle,
    needle: view.bridgeAngle + target * Math.PI / 500,
    showNeedle: true,
  }
  const error = view.inputValue == null ? null : ((view.inputValue - target + 1500) % 1000 - 500) * .36
  const accepted = error != null && Math.abs(error) <= Number(entity.parameters.toleranceDegrees)
  const deck = target === 0 && (view.locked || accepted) ? 0 : view.bridgeAngle
  return {
    target, deck,
    needle: target === 0 ? deck : (view.locked ? target : view.inputValue ?? target) * Math.PI / 500,
    showNeedle: target === 0 || view.inputValue != null || view.locked,
  }
}
