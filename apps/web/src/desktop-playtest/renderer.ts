import type { LevelDocumentV2 } from '@journalocracy/contracts'
import type { DesktopState } from './types'
import { renderAlpineRuntime } from './alpine-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { renderRoundDoorRuntime } from './round-door-renderer'
import { drawUnavailableAppearance, drawUnavailableEntity } from '../art/unavailable-art'

/** Presentation only; the shared Dart simulation remains the physics owner. */
export function renderDesktopPlaytest(ctx: CanvasRenderingContext2D, size: { width: number; height: number }, document: LevelDocumentV2, state: DesktopState): void {
  if (size.width <= 0 || size.height <= 0) return
  const unavailable = (entity: LevelDocumentV2['entities'][number], mechanism: DesktopState['mechanisms'][number] | undefined) =>
    drawUnavailableEntity(ctx, entity, 'Artwork unavailable', mechanism)
  switch (document.assetPackId) {
    case 'round-door-gouache-v1': renderRoundDoorRuntime(ctx, size, document, state, unavailable); break
    case 'alpine-gouache-v1': renderAlpineRuntime(ctx, size, document, state, unavailable); break
    case 'glowworm-gouache-v1': renderGouacheRuntime(ctx, size, document, state); break
    default: drawUnavailableAppearance(ctx, size)
  }
}
