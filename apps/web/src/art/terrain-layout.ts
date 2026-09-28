import type { LevelDocumentV2 } from '@journalocracy/contracts'

export interface TerrainEdge { x: number; endX: number; y: number; endY: number; ledge: boolean }
export interface TerrainLayout { blocks: { x: number; y: number; width: number; height: number }[]; slopes: TerrainEdge[]; edges: TerrainEdge[] }
const cache = new WeakMap<LevelDocumentV2, TerrainLayout>()

/** Presentation only. The shared Dart simulation remains the collision owner. */
export function terrainLayout(level: LevelDocumentV2): TerrainLayout {
  const cached = cache.get(level)
  if (cached) return cached
  const { width, height } = level.dimensions
  const slopes = level.entities.filter(e => e.kind === 'slope')
  const layout: TerrainLayout = { blocks: [], slopes: [], edges: [] }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width;) {
      if (level.terrain[y * width + x] !== 'solid') { x++; continue }
      const start = x
      while (x < width && level.terrain[y * width + x] === 'solid') x++
      layout.blocks.push({ x: start * 32, y: y * 32, width: (x - start) * 32, height: 32 })
    }
    const exposed = (x: number) => {
      const kind = level.terrain[y * width + x]
      if (kind === 'empty') return false
      if (kind === 'oneWay') return true
      if (y > 0 && level.terrain[(y - 1) * width + x] !== 'empty') return false
      return !slopes.some(s => x >= s.x && x < s.x + s.width && y === s.y + s.height)
    }
    for (let x = 0; x < width;) {
      if (!exposed(x)) { x++; continue }
      const start = x, kind = level.terrain[y * width + x]
      while (x < width && level.terrain[y * width + x] === kind && exposed(x)) x++
      layout.edges.push({ x: start * 32, endX: x * 32, y: y * 32, endY: y * 32, ledge: kind === 'oneWay' })
    }
  }
  for (const s of slopes) {
    const top = s.y * 32, bottom = (s.y + s.height) * 32
    const edge = { x: s.x * 32, endX: (s.x + s.width) * 32, y: s.parameters.risesRight ? bottom : top, endY: s.parameters.risesRight ? top : bottom, ledge: false }
    layout.slopes.push(edge); layout.edges.push(edge)
  }
  cache.set(level, layout)
  return layout
}
