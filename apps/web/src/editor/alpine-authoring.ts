import type { ComponentKind } from '@journalocracy/contracts'

// Curated authoring choices. Legacy alpine snapshots remain valid/editable.
export const ALPINE_AUTHORING_COMPONENTS = [
  'playerSpawn', 'goal', 'checkpoint', 'slope', 'foldingBridge', 'prismBridge',
  'headlamp', 'crumblingLedge', 'fixedLamp',
] as const satisfies readonly ComponentKind[]
export const ALPINE_AUTHORING_THEMES = ['alpine-rain', 'alpine-snow'] as const
