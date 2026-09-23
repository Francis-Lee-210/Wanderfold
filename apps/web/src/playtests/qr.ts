import QRCode from 'qrcode'
import { parsePlaytestLink } from '@journalocracy/contracts'

/** Local matrix generation: no remote QR service ever receives the capability. */
export function playtestQr(url: string) {
  parsePlaytestLink(url)
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' })
  const margin = 4; const size = modules.size + margin * 2
  const cells: [number, number][] = []
  for (let y = 0; y < modules.size; y++) for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) cells.push([x + margin, y + margin])
  return { size, cells, path: cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('') }
}
