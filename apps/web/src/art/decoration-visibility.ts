import type { DecorationKind, GridRect, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'

export type HiddenPlantReason = 'needs-ground' | 'keep-clear'
export const isGroundPlant = (kind: DecorationKind) => kind === 'grass' || kind === 'fan'

/** Match mobile paper_decorations.dart. Presentation never rewrites a snapshot. */
export class DecorationVisibility {
  private readonly reserved: Uint8Array
  private readonly document: LevelDocumentV2

  constructor(document: LevelDocumentV2) {
    this.document = document
    this.reserved = new Uint8Array(document.terrain.length)
    const reserve = (area: GridRect) => {
      const { width, height } = document.dimensions
      // Leave one completely empty tile between a plant and the subject. The
      // expanded bounds include goal artwork above/outside its collision cell.
      const left = Math.max(0, Math.floor(area.x - 1)), right = Math.min(width, Math.ceil(area.x + area.width + 1))
      const top = Math.max(0, Math.floor(area.y - 1)), bottom = Math.min(height, Math.ceil(area.y + area.height + 1))
      for (let y = top; y < bottom; y++) this.reserved.fill(1, y * width + left, y * width + right)
    }
    for (const entity of document.entities) {
      reserve(artBounds(entity))
      if (entity.activation) reserve(entity.activation)
      const track = [{ x: entity.x, y: entity.y }, ...entity.track]
      for (let index = 1; index < track.length; index++) {
        const from = track[index - 1], to = track[index]
        const corridor = { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y),
          width: Math.abs(to.x - from.x) + entity.width, height: Math.abs(to.y - from.y) + entity.height }
        reserve(corridor)
        // Ferry/elevator marks translate with the deck. Reserve the complete
        // route once, so a plant never appears/disappears as the device moves.
        if (entity.activation && (entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator')) {
          const area = entity.activation
          reserve({ x: corridor.x + area.x - entity.x, y: corridor.y + area.y - entity.y,
            width: corridor.width - entity.width + area.width, height: corridor.height - entity.height + area.height })
        }
      }
    }
  }

  hiddenReason(kind: DecorationKind, index: number): HiddenPlantReason | null {
    if (!isGroundPlant(kind)) return null
    const { terrain, dimensions: { width } } = this.document
    if (terrain[index] !== 'empty' || (terrain[index + width] !== 'solid' && terrain[index + width] !== 'oneWay')) return 'needs-ground'
    return this.reserved[index] ? 'keep-clear' : null
  }
}

function artBounds(entity: LevelEntity): GridRect {
  if (entity.kind === 'goal') return { x: entity.x + entity.width / 2 - .75, y: entity.y + entity.height - 2, width: 1.5, height: 2 }
  if (entity.kind === 'foldingBridge') return { x: entity.x, y: entity.y - entity.width, width: entity.width, height: entity.width + entity.height }
  return entity
}

// Editor revisions and playtest snapshots are immutable. Keep preprocessing
// outside animation frames; a new revision receives a fresh visibility map.
const cache = new WeakMap<LevelDocumentV2, DecorationVisibility>()
export function decorationVisibility(document: LevelDocumentV2): DecorationVisibility {
  let value = cache.get(document)
  if (!value) { value = new DecorationVisibility(document); cache.set(document, value) }
  return value
}
