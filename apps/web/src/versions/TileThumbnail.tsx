import type { LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'
import { getWebAvailability } from '../editor/web-availability'

/** Geometry from the fixed document, never a decoration or a current draft. */
export function TileThumbnail({ document, title }: { document: LevelDocumentV1 | LevelDocumentV2; title: string }) {
  if (!getWebAvailability(document).available) return null
  const { width, height } = document.dimensions
  const terrain = (kind: string) => document.terrain.map((cell, i) => cell === kind ? `M${i % width},${Math.floor(i / width)}h1v${kind === 'oneWay' ? '.3' : '1'}h-1z` : '').join('')
  const objects = document.schemaVersion === 1 ? document.objects : document.entities
  return <svg className="saved-version-thumbnail" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Tile thumbnail: ${title}`}>
    <rect width={width} height={height} fill="#f6edd8" /><path d={terrain('solid')} fill="#596c51" /><path d={terrain('oneWay')} fill="#9d7347" />
    {objects.map((entity, index) => <rect key={index} x={entity.x} y={entity.y} width={'width' in entity ? entity.width : 1} height={'height' in entity ? entity.height : 1} fill={entity.kind === 'playerSpawn' ? '#376cc6' : entity.kind === 'goal' ? '#d0a124' : entity.kind.startsWith('spike') ? '#a94c45' : '#786582'} />)}
  </svg>
}
