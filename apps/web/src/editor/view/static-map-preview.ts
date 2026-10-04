import { upgradeV1ToV2, type LevelDocumentV1, type LevelDocumentV2 } from '@journalocracy/contracts'
import { loadAlpinePack } from '../../art/alpine-pack'
import { loadGouachePack } from '../../art/gouache-pack'
import { loadRoundDoorPack } from '../../art/round-door-pack'
import { needsSharedMechanismArt } from '../../art/themed-mechanisms'
import { OVERVIEW_ZOOM, TILE, type SurfaceSize, type Viewport } from './viewport'

export function previewDocument(document: LevelDocumentV1 | LevelDocumentV2, title: string): LevelDocumentV2 {
  return document.schemaVersion === 2 ? document : upgradeV1ToV2(document, title)
}

/** Small previews fit the complete saved sheet without the editor's large margin. */
export function staticPreviewView(size: SurfaceSize, document: LevelDocumentV2): Viewport {
  const width = document.dimensions.width * TILE, height = document.dimensions.height * TILE
  const scale = Math.min(Math.max(1, size.width - 12) / width, Math.max(1, size.height - 12) / height)
  return { scale, x: (size.width - width * scale) / 2, y: (size.height - height * scale) / 2 }
}

export function previewIsOverview(size: SurfaceSize, document: LevelDocumentV2) {
  return staticPreviewView(size, document).scale < OVERVIEW_ZOOM
}

export function loadPreviewArtwork(document: LevelDocumentV2, overview = false): Promise<void> {
  if (overview) return Promise.resolve()
  const shared = needsSharedMechanismArt(document)
  switch (document.assetPackId) {
    case 'glowworm-gouache-v1': return loadGouachePack(shared)
    case 'alpine-gouache-v1': return loadAlpinePack(shared)
    case 'round-door-gouache-v1': return loadRoundDoorPack(shared)
    default: return Promise.resolve()
  }
}
