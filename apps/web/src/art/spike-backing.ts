/** Presentation attachment only; collision remains owned by the shared Dart runtime. */
export function spikeHasSolidBacking(terrain: readonly string[], columns: number, x: number, y: number, direction: string): boolean {
  const rows = terrain.length / columns
  if (x < 0 || x >= columns || y < 0 || y >= rows || terrain[y * columns + x] !== 'empty') return false
  const [dx, dy] = direction === 'spikeDown' ? [0, -1] : direction === 'spikeLeft' ? [1, 0] : direction === 'spikeRight' ? [-1, 0] : [0, 1]
  const bx = x + dx, by = y + dy
  return bx >= 0 && bx < columns && by >= 0 && by < rows && terrain[by * columns + bx] === 'solid'
}
