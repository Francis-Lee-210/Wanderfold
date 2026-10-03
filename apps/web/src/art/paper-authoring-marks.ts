import type { ComponentKind, ParameterValue } from '@journalocracy/contracts'

const INK = '#223c42', LIGHT = '#eab85f', MIST = '#b9cdcb'
type Point = readonly [number, number]
function line(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke()
}

/** Five explicit paper signs for legacy alpine components offered by other themes.
 * These are semantic authoring marks, not hazard sprites or simulation geometry.
 * Other kinds keep their existing atlas lookup, including deferred avalanche.
 */
export function drawPaperAuthoringMark(ctx: CanvasRenderingContext2D, kind: ComponentKind, x: number, y: number, size = 26, parameters?: Readonly<Record<string, ParameterValue>>): boolean {
  if (kind !== 'rockfall' && kind !== 'blizzard' && kind !== 'climbWall' && kind !== 'piton' && kind !== 'fallZone') return false
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 26, size / 26)
  ctx.strokeStyle = INK; ctx.fillStyle = MIST; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  switch (kind) {
    case 'rockfall':
      ctx.beginPath(); ctx.moveTo(5, 4); ctx.lineTo(14, 2); ctx.lineTo(19, 8); ctx.lineTo(15, 14); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill(); ctx.stroke()
      line(ctx, [[12, 16], [12, 24], [8, 20]]); line(ctx, [[12, 24], [16, 20]])
      break
    case 'blizzard': {
      const left = parameters?.blowsLeft !== false
      line(ctx, [[left ? 23 : 3, 13], [left ? 3 : 23, 13], [left ? 7 : 19, 9]])
      line(ctx, [[left ? 3 : 23, 13], [left ? 7 : 19, 17]])
      for (const [cx, cy] of [[8, 5], [18, 22]]) { line(ctx, [[cx - 3, cy], [cx + 3, cy]]); line(ctx, [[cx, cy - 3], [cx, cy + 3]]) }
      break
    }
    case 'climbWall':
      ctx.fillRect(3, 1, 5, 24)
      line(ctx, [[8, 1], [8, 25]])
      for (const [cx, cy] of [[11, 5], [16, 11], [11, 17], [16, 23]]) line(ctx, [[cx, cy], [cx + 5, cy - 2]])
      break
    case 'piton':
      line(ctx, [[3, 5], [15, 12], [8, 17]])
      ctx.beginPath(); ctx.arc(18, 14, 5, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = LIGHT; line(ctx, [[18, 19], [18, 24], [24, 24]])
      break
    case 'fallZone':
      ctx.setLineDash([3, 3]); line(ctx, [[13, 2], [13, 19]]); ctx.setLineDash([])
      line(ctx, [[8, 14], [13, 20], [18, 14]])
      line(ctx, [[2, 24], [9, 24]]); line(ctx, [[17, 24], [24, 24]])
      break
  }
  ctx.restore()
  return true
}
