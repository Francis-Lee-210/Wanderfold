import { useEffect, useRef, useState } from 'react'
import { LEVEL_THEMES } from '@journalocracy/contracts'
import { packLabel } from '../editor/authoring-policy'
import { MapThumbnail } from '../editor/view/MapThumbnail'
import type { DraftSummary, ServerDraft } from './api'
import { SavedPreviewCache, savedPreviewKey } from './saved-preview-cache'
import { getWebAvailability } from '../editor/web-availability'

function savedSceneLabel(record: ServerDraft) {
  if (record.document.schemaVersion === 1) return 'Legacy map'
  const map = record.document
  return map.themeId ? LEVEL_THEMES[map.themeId].label : `${packLabel(map.assetPackId)} · Legacy appearance`
}

export function StageCard({ row, cache, enabled, busy, archived, activity, onRecord, onOpen, onArchive }: {
  row: DraftSummary; cache: SavedPreviewCache; enabled: boolean; busy: boolean; archived: boolean
  activity: { kind: string; id?: string } | null
  onRecord: (summary: DraftSummary, record: ServerDraft) => void; onOpen: () => void; onArchive: () => void
}) {
  const host = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined')
  const [loaded, setLoaded] = useState<{ key: string; record?: ServerDraft; failed?: boolean } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = savedPreviewKey(cache.owner, row)
  useEffect(() => {
    if (!enabled || !host.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      const inView = entries.some(entry => entry.isIntersecting)
      setVisible(inView)
      if (!inView) setLoaded(null)
    }, { rootMargin: '200px' })
    observer.observe(host.current); return () => observer.disconnect()
  }, [enabled])
  useEffect(() => {
    if (!enabled || !visible) return
    let alive = true
    void cache.load(row).then(record => {
      if (!alive) return
      onRecord(row, record); setLoaded({ key: savedPreviewKey(cache.owner, record), record })
    }).catch(error => { if (alive && !(error instanceof DOMException && error.name === 'AbortError')) setLoaded({ key, failed: true }) })
    return () => { alive = false }
  }, [cache, key, row, enabled, visible, attempt, onRecord])
  const current = enabled && visible && loaded?.key === key ? loaded : null
  const availability = current?.record ? getWebAvailability(current.record.document) : null
  if (row.schemaVersion === 1 || availability?.reason === 'mobile-only-theme') return null
  return <article ref={host} className="stage-card">
    {availability && !availability.available ? <div className="saved-preview-placeholder"><p>{availability.message}</p></div> : current?.record ? <MapThumbnail document={current.record.document} title={row.title || 'Untitled fold'} /> : <div className="saved-preview-placeholder" aria-busy={enabled && visible && !current?.failed}>{current?.failed ? <><span>Saved map preview unavailable.</span><button type="button" onClick={() => setAttempt(value => value + 1)}>Retry saved preview</button></> : <span>{visible ? 'Loading saved map preview…' : 'Saved map preview'}</span>}</div>}
    <div className="stage-card-content"><p className="stage-meta">{current?.record ? savedSceneLabel(current.record) : 'Saved stage'} · Revision {row.revision}</p><h2>{row.title || 'Untitled fold'}</h2><p>Saved <time dateTime={row.updatedAt}>{new Date(row.updatedAt).toLocaleString()}</time></p><div><button className="primary-button" disabled={busy || availability?.available === false} onClick={onOpen}>{activity?.kind === 'opening' && activity.id === row.id ? 'Opening…' : archived ? 'Open archived map' : 'Open stage'}</button><button disabled={busy} onClick={onArchive}>{activity?.id === row.id && activity.kind === 'archiving' ? 'Archiving…' : activity?.id === row.id && activity.kind === 'restoring' ? 'Restoring…' : archived ? 'Restore' : 'Archive'}</button></div></div>
  </article>
}
