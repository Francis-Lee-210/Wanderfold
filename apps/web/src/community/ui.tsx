import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { CHANNELS } from '@journalocracy/contracts'
import type { ChannelSource, LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'
import { renderMap } from '../editor/view/map-renderer'
import { getWebAvailability } from '../editor/web-availability'
import type { Viewport } from '../editor/view/viewport'

export function Feedback({ error, notice }: { error: string; notice: string }) {
  return <>{error && <p role="alert" className="account-error">{error}</p>}{notice && <p role="status" className="account-notice">{notice}</p>}</>
}
export function Sources({ sources }: { sources: readonly ChannelSource[] }) {
  return <div className="community-sources" aria-label="Map input channels">{sources.length ? sources.map(source => <span key={source}>{CHANNELS[source].label}</span>) : <span>Movement only</span>}</div>
}
export function VersionIdentity({ id, contentHash, rulesVersion, assetPackId }: { id: string; contentHash: string; rulesVersion: string; assetPackId: string }) {
  return <details className="community-identity"><summary>Version identity</summary><p>Snapshot <code>{id}</code></p><p>SHA-256 <code>{contentHash}</code></p><p>{rulesVersion} · {assetPackId}</p></details>
}
export function Dialog({ title, onClose, busy, returnFocus, children }: { title: string; onClose: () => void; busy: boolean; returnFocus?: () => HTMLElement | null; children: ReactNode }) {
  const modal = useModalDialog(onClose, busy, true, returnFocus)
  return <div className="community-backdrop"><section role="dialog" aria-modal="true" aria-label={title} className="community-dialog" {...modal}><header><div><p className="eyebrow">Publication</p><h2>{title}</h2></div><button aria-label={`Close ${title}`} disabled={busy} onClick={onClose}>Close ×</button></header>{children}</section></div>
}
export function MapPreview({ document, title }: { document: LevelDocumentV1 | LevelDocumentV2; title: string }) {
  const availability = getWebAvailability(document)
  if (!availability.available) return <p role="status" className="community-warning">{availability.message}</p>
  return <AvailableMapPreview document={document as LevelDocumentV2} title={title} />
}
function AvailableMapPreview({ document: map, title }: { document: LevelDocumentV2; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null); const drag = useRef<{ x: number; y: number } | null>(null)
  const [size, setSize] = useState({ width: 800, height: 350 }); const [view, setView] = useState<Viewport | null>(null)
  const [links, setLinks] = useState(false)
  const fit = (width: number, height: number) => { const scale = Math.min(1.8, (width - 32) / (map.dimensions.width * 32), (height - 32) / (map.dimensions.height * 32)); return { scale, x: (width - map.dimensions.width * 32 * scale) / 2, y: (height - map.dimensions.height * 32 * scale) / 2 } }
  const fitted = view ?? fit(size.width, size.height)
  useEffect(() => {
    const node = canvas.current; if (!node) return
    const observer = new ResizeObserver(entries => { const rect = entries[0].contentRect; setSize({ width: rect.width, height: rect.height }); setView(null) })
    observer.observe(node); return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const node = canvas.current; if (!node) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2); node.width = Math.round(size.width * ratio); node.height = Math.round(size.height * ratio)
    const context = node.getContext('2d'); if (!context) return
    context.scale(ratio, ratio)
    renderMap(context, size, fitted, map, { selectedIds: [], grid: false, back: true, front: true, links })
  }, [size, fitted, map, links])
  function zoom(factor: number) {
    const scale = Math.min(3, Math.max(.02, fitted.scale * factor))
    setView({ scale, x: size.width / 2 - (size.width / 2 - fitted.x) * scale / fitted.scale, y: size.height / 2 - (size.height / 2 - fitted.y) * scale / fitted.scale })
  }
  return <figure className="community-map"><canvas ref={canvas} tabIndex={0} role="img" aria-label={`Fixed map preview: ${title}. Drag or use arrow keys to pan.`} onPointerDown={event => { event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY } }} onPointerMove={event => { if (!drag.current) return; const previous = drag.current; drag.current = { x: event.clientX, y: event.clientY }; const dx = event.clientX - previous.x; const dy = event.clientY - previous.y; setView(current => { const base = current ?? fitted; return { ...base, x: base.x + dx, y: base.y + dy } }) }} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }} onBlur={() => { drag.current = null }} onKeyDown={event => { const direction = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key]; if (direction) { event.preventDefault(); setView({ ...fitted, x: fitted.x + direction[0], y: fitted.y + direction[1] }) } }} /><figcaption><span>Fixed map · {map.dimensions.width} × {map.dimensions.height} tiles</span><div><button type="button" aria-label="Zoom out preview" onClick={() => zoom(1 / 1.4)}>−</button><button type="button" aria-label="Zoom in preview" onClick={() => zoom(1.4)}>＋</button><button type="button" onClick={() => setView(null)}>Fit map</button><label><input type="checkbox" checked={links} onChange={event => setLinks(event.target.checked)} />Signals</label></div></figcaption></figure>
}
