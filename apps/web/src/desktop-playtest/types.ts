import type { ChannelSource, LevelDocumentV2 } from '@journalocracy/contracts'

export interface MovementIntent {
  horizontal: number
  jumpPressed: boolean
  jumpHeld: boolean
  jumpReleased: boolean
}
export interface MechanismState {
  id: string; x: number; y: number; active: boolean; enabled: boolean
  progress: number; blocked: boolean; seed: number; windStrength: number
  inputValue: number | null; remainingMs: number; beats: number; beatAgeMs: number
  materialized: boolean; foldProgress: number; locked: boolean; bridgeAngle: number; lockedAgeMs: number
  docked: boolean; departureReady: boolean; reboardRequired: boolean
  activationBounds: null | { x: number; y: number; width: number; height: number }
}
export interface RiddenTransport {
  id: string; kind: 'ferryPlatform' | 'tiltElevator'; source: 'tiltX' | 'tiltY'
  docked: boolean; departureReady: boolean; reboardRequired: boolean
  enabled: boolean; value: number
}
export interface DesktopState {
  flames?: { id:string; phase:'dormant'|'warning'|'active'|'cooling'; progress:number; bounds:{left:number;top:number;right:number;bottom:number} }[]
  alpine?: { climbing: boolean; resisting: boolean; ropeTaut: boolean; hammerSeconds: number;
    confirmed: string[]; anchor: { x: number; y: number } | null; storm: string | null;
    hazards: { id: string; phase: 'dormant' | 'warning' | 'falling' | 'clear'; front: { left: number; top: number; right: number; bottom: number } | null }[] } | null
  cavern?: { sliding: boolean; slideDriveDirection: -1 | 0 | 1; slideOwnerId: string | null; facing: number; lampSeconds: number; lampRadius: number;
    cracks: Record<string, number>; swarms: {x: number; y: number; radius: number; remaining: number}[] } | null
  phase: 'playing' | 'respawning' | 'completed'
  paused: boolean; tick: number; fixedStep: number; elapsedSeconds: number
  attempts: number; deaths: number
  player: { x: number; y: number; velocityX: number; velocityY: number; grounded: boolean }
  checkpoints: number[]
  mechanisms: MechanismState[]
  nearbyStations: string[]
  riddenTransport: RiddenTransport | null
  riddenMovingId?: string | null
  controlledTransport?: RiddenTransport | null
  eligibleMovingIds?: string[]
  eligibleWindIds?: string[]
  controlledWindId?: string | null
  needsFreshInputIds?: string[]
  station: null | { id: string; source: ChannelSource; tick: number; canConfirm: boolean; ready: boolean }
  inputs: { source: ChannelSource; enabled: boolean; value: number }[]
  hasEnabledInputs?: boolean
}
export type DesktopCommand =
  | { type: 'state' | 'restart' | 'confirm' | 'cancel' | 'dispose' }
  | { type: 'pause'; paused: boolean }
  | { type: 'station'; id: string }
  | { type: 'input'; source: ChannelSource; enabled?: boolean; value?: number; pulse?: boolean; fresh?: boolean; targetId?: string }
  | { type: 'selectWind'; id: string | null }
  | { type: 'transport'; id: string; value: number | null; fresh?: boolean }
  | { type: 'advance'; steps: number; movement: MovementIntent; climbIntent?: number }

export interface DesktopRuntime {
  invoke(command: DesktopCommand): DesktopState
}
export type RuntimeFactory = (document: LevelDocumentV2) => DesktopRuntime
