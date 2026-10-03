import { useState } from 'react'
import { CHANNELS } from '@journalocracy/contracts'
import type { PublicPlayResult, Submission } from '@journalocracy/contracts'
import type { CommunityApi, Page } from './api'
import { useLoadTask } from './async-state'
import { communityLabel } from './labels'
import { date } from './presentation'
import { Feedback } from './ui'

export function PublicPlayResults({ api, publicationId, version }: { api: CommunityApi; publicationId: string; version: Submission }) {
  const key = `${publicationId}:${version.id}`
  const [received, setReceived] = useState<{ api: CommunityApi; key: string; page: Page<PublicPlayResult> } | null>(null)
  const page = received?.api === api && received.key === key ? received.page : null
  const accept = (value: Page<PublicPlayResult>) => setReceived({ api, key, page: value })
  const task = useLoadTask(() => api.playResults(publicationId, version), accept, api, key)
  return <section className="community-inspection publication-results" aria-label={`Received results for version ${version.number}`} aria-busy={task.busy}>
    <header className="community-toolbar"><div><h3>Received results · Version {version.number}</h3><p>Client-claimed completions for this fixed version. Reported input origins do not verify physical sensors.</p></div><button disabled={task.busy} onClick={() => { void task.run(() => api.playResults(publicationId, version), accept) }}>Refresh results</button></header>
    <Feedback {...task} />
    {task.busy && <p role="status">Loading received results…</p>}
    {page?.items.length === 0 && <p className="community-empty">No completion reports received for version {version.number}.</p>}
    {!!page?.items.length && <div className="publication-results-scroll"><table><caption className="sr-only">Received completion reports for version {version.number}</caption><thead><tr><th scope="col">Received</th><th scope="col">Attempts</th><th scope="col">Duration</th><th scope="col">Controls / world inputs</th><th scope="col">Evidence</th></tr></thead><tbody>{page.items.map(item => <tr key={item.id}>
      <td data-label="Received"><time dateTime={item.receivedAt}>{date(item.receivedAt)}</time></td><td data-label="Attempts">{item.completion.attempts}</td><td data-label="Duration">{(item.completion.durationMs / 1000).toFixed(1)} s</td>
      <td data-label="Controls / world inputs"><div>{item.completion.inputUsage.movement.map(mode => mode === 'replay' ? 'Run replay' : mode === 'tapHold' ? 'Tap to hold' : mode === 'touch' ? 'Touch' : 'Keyboard').join(', ') || 'No movement inputs'}{item.completion.inputUsage.world.map(input => <span key={input.source}>{CHANNELS[input.source].label}: {input.origins.map(communityLabel).join(', ')}</span>)}</div></td><td data-label="Evidence">Client-claimed pass</td>
    </tr>)}</tbody></table></div>}
    {page?.nextCursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.playResults(publicationId, version, page.nextCursor), next => accept({ items: [...page.items, ...next.items.filter(item => !page.items.some(previous => previous.id === item.id))], nextCursor: next.nextCursor })) }}>Older results</button>}
  </section>
}
