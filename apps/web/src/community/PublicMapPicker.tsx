import { useState } from 'react'
import type { PublicPublication } from '@journalocracy/contracts'
import { CommunityApi } from './api'
import { useLoadTask, useTask } from './async-state'
import { Feedback } from './ui'
import { PaperSelect } from '../ui/PaperSelect'

export interface PublicMapChoice { id: string; versionId: string; number: number; title: string }
const publicMapChoice = (item: PublicPublication): PublicMapChoice => ({ id: item.id, versionId: item.version.id, number: item.version.number, title: item.version.snapshot.title })
const key = (item: PublicMapChoice) => `${item.id}:${item.number}`

/** Selection keeps its approved version even when searches or later pages change. */
export function PublicMapPicker({ api, value, selectedPublicationId, onChange, disabled = false, label = 'Connect a public map (optional)', emptyLabel = 'No map attached' }: {
  api: CommunityApi; value: PublicMapChoice | null; selectedPublicationId?: string; onChange: (value: PublicMapChoice | null) => void; disabled?: boolean; label?: string; emptyLabel?: string
}) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [maps, setMaps] = useState<PublicMapChoice[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const load = (next?: string | null) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (next) params.set('cursor', next)
    return api.browse(params)
  }
  const accept = (result: Awaited<ReturnType<typeof load>>) => { setMaps(result.items.map(publicMapChoice)); setCursor(result.nextCursor) }
  const task = useLoadTask(() => load(), accept, api, query)
  const moreTask = useTask(api, query)
  const busy = task.busy || moreTask.busy
  const options = value && !maps.some(item => key(item) === key(value)) ? [value, ...maps] : maps
  const selected = value ?? maps.find(item => item.id === selectedPublicationId)
  const selection = selected ? key(selected) : selectedPublicationId ? `${selectedPublicationId}:selected` : ''
  function find() {
    const next = search.trim()
    moreTask.setError('')
    if (next === query) void task.run(() => load(), accept)
    else { setCursor(null); setQuery(next) }
  }
  function more() {
    void moreTask.run(() => load(cursor), result => {
      setMaps(previous => [...previous, ...result.items.map(publicMapChoice).filter(item => !previous.some(old => key(old) === key(item)))])
      setCursor(result.nextCursor)
    })
  }
  return <fieldset className="community-map-picker" disabled={disabled} aria-busy={busy}>
    <div className="community-map-search"><label>Search public maps<input type="search" maxLength={80} value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (!busy) find() } }} /></label><button type="button" disabled={busy} onClick={find}>Search maps</button></div>
    <label>{label}<PaperSelect aria-label={label} value={selection} disabled={disabled || busy} onChange={event => onChange(options.find(item => key(item) === event.target.value) ?? null)}>
      <option value="">{emptyLabel}</option>
      {!selected && selectedPublicationId && <option value={selection}>Selected map from this link</option>}
      {options.map(item => <option key={key(item)} value={key(item)}>{item.title} · version {item.number}</option>)}
    </PaperSelect></label>
    <Feedback {...task} />
    <Feedback {...moreTask} />
    {task.error && <button type="button" disabled={busy} onClick={() => { void task.run(() => load(), accept) }}>Retry loading maps</button>}
    {cursor && <button type="button" disabled={busy || Boolean(task.error)} onClick={more}>{moreTask.error ? 'Retry loading more maps' : 'Load more maps'}</button>}
    {!busy && !task.error && !maps.length && <p>No public maps match this search.</p>}
    {busy && <p role="status">Loading public maps…</p>}
  </fieldset>
}
