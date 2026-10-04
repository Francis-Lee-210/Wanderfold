import { useEffect, useMemo, useRef, useState } from 'react'
import type { LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'
import { renderPaperMap } from './paper-renderer'
import { loadPreviewArtwork, previewDocument, previewIsOverview, staticPreviewView } from './static-map-preview'
import { paintAlpinePreview } from './static-alpine-preview'
import './map-preview.css'

export function MapThumbnail({ document, title, scenePreview = false }: { document: LevelDocumentV1 | LevelDocumentV2; title: string; scenePreview?: boolean }) {
  const map = useMemo(() => previewDocument(document, title), [document, title])
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 288, height: 162 })
  const [failedMap, setFailedMap] = useState<LevelDocumentV2 | null>(null)
  const [renderedMap, setRenderedMap] = useState<LevelDocumentV2 | null>(null)
  const [attempt, setAttempt] = useState(0)
  const overview = !scenePreview && previewIsOverview(size, map)
  const failure = failedMap === map, loading = renderedMap !== map && !failure
  useEffect(() => {
    const node = canvas.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) setSize(previous => previous.width === width && previous.height === height ? previous : { width, height })
    })
    observer.observe(node); return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const node = canvas.current, context = node?.getContext('2d')
    if (!node) return
    let alive = true
    const paintAbort = new AbortController()
    if (!context) {
      queueMicrotask(() => { if (alive) setFailedMap(map) })
      return () => { alive = false }
    }
    const draw = () => {
      if (!alive) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      node.width = Math.round(size.width * ratio); node.height = Math.round(size.height * ratio)
      // Scene illustrations stay detailed when the compact creation form is
      // narrow. Draw the small display-only sheet at a logical artwork size;
      // saved maps continue to use the normal whole-map overview threshold.
      const renderSize = scenePreview && size.width < 240 ? { width: 240, height: size.height * 240 / size.width } : size
      context.scale(ratio * size.width / renderSize.width, ratio * size.height / renderSize.height)
      renderPaperMap(context, renderSize, staticPreviewView(renderSize, map), map, { selectedIds: [], grid: false, back: true, front: true, links: false, activation: false })
    }
    void loadPreviewArtwork(map, overview).then(async () => {
      if (!alive) return
      if (map.alpineBackground && !overview) await paintAlpinePreview(map, draw, paintAbort.signal)
      else draw()
      if (alive) { setFailedMap(null); setRenderedMap(map) }
    }).catch(() => { if (alive) setFailedMap(map) })
    return () => { alive = false; paintAbort.abort() }
  }, [map, size, overview, attempt, scenePreview])
  return <figure className={`static-map-preview${scenePreview ? ' is-scene-preview' : ''}`} aria-busy={loading}>
    <canvas ref={canvas} role="img" aria-label={`${scenePreview ? 'Scene artwork preview' : 'Saved map preview'}: ${title}`} hidden={failure || loading} />
    {loading && <div className="map-preview-failure">Loading artwork preview…</div>}
    {failure && <div className="map-preview-failure"><span>Artwork preview unavailable.</span><button type="button" aria-label="Retry artwork preview" onClick={() => setAttempt(value => value + 1)}>{scenePreview ? 'Retry artwork' : 'Retry artwork preview'}</button></div>}
    <figcaption>{scenePreview ? 'Scene appearance' : overview ? 'Whole map overview' : 'Saved map'}{!scenePreview && <span> · {map.dimensions.width} × {map.dimensions.height} tiles</span>}</figcaption>
  </figure>
}
