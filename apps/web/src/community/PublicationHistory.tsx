import { useState } from 'react'
import type { ManagedPublication, Submission } from '@journalocracy/contracts'
import type { CommunityApi, Inspection } from './api'
import { Feedback, MapPreview, Sources, VersionIdentity } from './ui'
import { date, downloadMap, stageUrl } from './presentation'
import { useLoadTask } from './async-state'
import { PublicPlayResults } from './PublicPlayResults'
import { getWebAvailability } from '../editor/web-availability'

export function InspectSubmission({ api, id }: { api: CommunityApi; id: string }) {
  const [value, setValue] = useState<Inspection | null>(null)
  const task = useLoadTask(() => api.inspect(id), setValue, api, id)
  if (value && !getWebAvailability(value.document).available) return <p role="status" className="community-warning">{getWebAvailability(value.document).message}</p>
  return <section className="community-inspection" aria-busy={task.busy}><Feedback {...task} />{!value && !task.error && <p role="status">Checking the fixed map…</p>}{task.error && <button onClick={() => { void task.run(() => api.inspect(id), setValue) }}>Retry map preview</button>}{value && <><p className="eyebrow">FIXED SUBMISSION · VERSION {value.submission.number}</p><h3>{value.submission.snapshot.title}</h3><MapPreview document={value.document} title={value.submission.snapshot.title} /><Sources sources={value.submission.sources} /><VersionIdentity {...value.submission.snapshot} /><button onClick={() => downloadMap(value.document, `wanderfold-version-${value.submission.number}.json`)}>Download fixed map JSON</button></>}</section>
}
export function PublicationHistory({ api, publicationId, onPendingChange }: { api: CommunityApi; publicationId: string; onPendingChange?: (pending: boolean) => void }) {
  const [publication, setPublication] = useState<ManagedPublication | null>(null)
  const [items, setItems] = useState<Submission[]>([]); const [cursor, setCursor] = useState<string | null>(null); const [selected, setSelected] = useState<string | null>(null)
  const [results, setResults] = useState<string | null>(null)
  const [mobileOnly, setMobileOnly] = useState(false)
  const accept = (value: Awaited<ReturnType<CommunityApi['history']>>) => { setPublication(value.publication); setItems(value.items); setCursor(value.nextCursor); setMobileOnly(value.mobileOnly === true); onPendingChange?.(value.items.some(item => item.status === 'pending')) }
  const task = useLoadTask(() => api.history(publicationId), accept, api, publicationId)
  function refresh() { void task.run(() => api.history(publicationId), accept) }
  async function hide() {
    if (!publication) return
    const hidden = publication.hiddenAt === null
    await task.run(() => api.visibility(publication, hidden), result => { setPublication(result); task.setNotice(hidden ? 'This stage is hidden from the community.' : 'This stage is available in the community.') })
  }
  if (mobileOnly) return <section className="publication-history"><h2>Version history</h2><p role="status" className="community-warning">This theme is available only on Mobile.</p></section>
  return <section className="publication-history" aria-busy={task.busy}><header><h2>Version history</h2><button disabled={task.busy} onClick={refresh}>Refresh versions</button></header><Feedback {...task} />{!publication && !task.error && <p role="status">Loading publication…</p>}{publication && <>
    <div className="publication-visibility"><p><strong>{publication.blockedAt ? 'Blocked by a moderator' : publication.hiddenAt ? 'Hidden by you' : publication.currentVersionId ? 'Approved Version available in the community' : 'Awaiting an Approved Version'}</strong>{publication.blockedReason && <span>{publication.blockedReason}</span>}{publication.hiddenAt && publication.blockedAt && <span>Your own hidden setting is also retained.</span>}{publication.currentVersionId && <span>Public content comes from a fixed Approved Version. Later Working Draft edits do not change it.</span>}</p><div>{!publication.hiddenAt && !publication.blockedAt && publication.currentVersionId && <a href={stageUrl(publication.id)} target="_blank" rel="noreferrer">Open public stage ↗</a>}<button disabled={task.busy || (publication.hiddenAt !== null && (publication.blockedAt !== null || !publication.currentVersionId))} onClick={() => { void hide() }}>{publication.hiddenAt ? 'Make available' : 'Hide from community'}</button></div></div>
    <div className="submission-list">{items.map(item => <article key={item.id}><div><p className="eyebrow">VERSION {item.number} · SAVED REVISION {item.snapshot.draftRevision}</p><h3>{item.snapshot.title}</h3><span className={`community-status is-${item.status}`}>{item.status}</span><p>{item.id === publication.currentVersionId ? 'Current Approved Version · fixed public content' : item.status === 'approved' ? 'Earlier Approved Version · fixed version link' : 'Fixed Submission · separate from the Working Draft'}</p><p>{item.description}</p><small>Submitted {date(item.createdAt)}</small>{item.reviewReason && <p className="review-note">Review: {item.reviewReason}</p>}</div><div className="submission-actions"><button disabled={task.busy} aria-pressed={selected === item.id} onClick={() => setSelected(selected === item.id ? null : item.id)}>Inspect fixed map</button>{item.status === 'pending' && <button disabled={task.busy} onClick={() => { void task.run(async () => { await api.withdraw(item.id); return api.history(publicationId) }, value => { accept(value); task.setNotice('Submission withdrawn. You can submit a new saved version.') }) }}>Withdraw submission</button>}{item.status === 'approved' && <button disabled={task.busy} aria-pressed={results === item.id} onClick={() => setResults(results === item.id ? null : item.id)}>Version {item.number} results</button>}{item.status === 'approved' && !publication.blockedAt && !publication.hiddenAt && <a href={stageUrl(publication.id, item.number)} target="_blank" rel="noreferrer">Version {item.number} link ↗</a>}</div>{selected === item.id && <InspectSubmission key={item.id} api={api} id={item.id} />}{results === item.id && item.status === 'approved' && <PublicPlayResults key={`results-${item.id}`} api={api} publicationId={publicationId} version={item} />}</article>)}</div>
    {cursor && <button disabled={task.busy} onClick={() => { void task.run(() => api.history(publicationId, cursor), value => { setPublication(value.publication); setItems(current => [...current, ...value.items.filter(item => !current.some(previous => previous.id === item.id))]); setCursor(value.nextCursor) }) }}>Older submissions</button>}
  </>}</section>
}
