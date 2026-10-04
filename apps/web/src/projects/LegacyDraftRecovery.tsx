import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DRAFT_STORAGE_PREFIX } from '../editor/view/browser-draft'
import { errorMessage, localApi } from './api'
import type { Account, ServerDraft } from './api'
import { importLegacyDraft, legacyExport, legacyImportReceipt, LEGACY_IMPORT_PREFIX, readLegacyDraft } from './legacy-draft'
import type { LegacyDraft, LegacyImportLock } from './legacy-draft'
import './legacy-draft.css'
import { getWebAvailability } from '../editor/web-availability'

function read(): LegacyDraft {
  try { return readLegacyDraft(window.localStorage) } catch { return { kind: 'unavailable' } }
}
export function LegacyDraftRecovery({ account, accessAvailable = false, onOpen }: { account?: Account; accessAvailable?: boolean; onOpen?: (record: ServerDraft) => boolean }) {
  const [source, setSource] = useState(read)
  const [expanded, setExpanded] = useState(false)
  const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [receipt, setReceipt] = useState<{ owner: string; fingerprint: string } | null>(null)
  const lifetime = useRef(0), inFlight = useRef(false)
  const allowed = useRef(!!account && accessAvailable)
  const currentOwner = useRef(account?.id)
  useLayoutEffect(() => {
    currentOwner.current = account?.id
    allowed.current = !!account && accessAvailable
  }, [account, accessAvailable])
  const imported = !!account && 'fingerprint' in source && receipt?.owner === account.id && receipt.fingerprint === source.fingerprint
  const availability = 'record' in source && source.record ? getWebAvailability(source.record.document) : null
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(DRAFT_STORAGE_PREFIX) || event.key.startsWith(LEGACY_IMPORT_PREFIX)) {
        setSource(read()); setConfirming(false)
      }
    }
    window.addEventListener('storage', changed)
    const invalidate = () => { lifetime.current++; window.removeEventListener('storage', changed) }
    return invalidate
  }, [])
  useEffect(() => {
    let current = true
    if (account && source.kind === 'ready' && source.record) {
      void Promise.resolve().then(() => legacyImportReceipt(window.localStorage, account.id, source.record!.document)).then(saved => { if (current) setReceipt(saved?.draftId ? { owner: account.id, fingerprint: source.fingerprint } : null) }).catch(failure => { if (current) setError(errorMessage(failure)) })
    }
    return () => { current = false }
  }, [account, source])
  if (source.kind === 'absent') return null
  function exportCopy() {
    if (source.kind !== 'ready' && source.kind !== 'damaged') return
    const current = read()
    if ((current.kind !== 'ready' && current.kind !== 'damaged') || current.fingerprint !== source.fingerprint) { setSource(current); setError('The browser recovery changed. Review the latest copy and export again.'); return }
    try {
      const { filename, text } = legacyExport(source)
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setError('')
    } catch { setError('The browser could not export this copy. The original recovery files are unchanged.') }
  }
  async function importCopy() {
    if (inFlight.current || !account || !onOpen || !allowed.current || source.kind !== 'ready' || !source.record) return
    inFlight.current = true; setBusy(true); setError('')
    const generation = lifetime.current
    const lock: LegacyImportLock | null = navigator.locks ? (key, action) => navigator.locks.request(key, action) : null
    try {
      await importLegacyDraft({ source: { ...source, record: source.record }, owner: account.id, storage: window.localStorage, lock, api: localApi.forAccount(account.id), canOpen: () => generation === lifetime.current && allowed.current && currentOwner.current === account.id, onOpen })
      if (generation === lifetime.current) { setReceipt({ owner: account.id, fingerprint: source.fingerprint }); setConfirming(false) }
    } catch (failure) { if (generation === lifetime.current) { setError(errorMessage(failure)); setSource(read()) } }
    finally { if (generation === lifetime.current) { inFlight.current = false; setBusy(false) } }
  }
  return <section className="legacy-draft-card" aria-label="Previous browser draft" aria-busy={busy}>
    <h2>Previous browser draft</h2>
    {source.kind === 'unavailable' ? <p>Browser recovery could not be checked. Allow browser storage to export any previous draft.</p> : <>
      {source.record ? <p>“{source.record.document.title || 'Untitled fold'}” is stored in this browser. {source.damagedSlots > 0 && 'A damaged copy was skipped; the newest valid copy is available. '}Its original recovery files will stay unchanged.</p> : <p>The previous recovery files are damaged. Export the raw copies for recovery; they cannot be imported as a stage.</p>}
      <button className="legacy-options-toggle" type="button" aria-expanded={expanded} aria-controls="legacy-recovery-options" onClick={() => setExpanded(value => !value)}>{expanded ? 'Hide recovery options' : 'Show recovery options'}</button>
      <div id="legacy-recovery-options" hidden={!expanded}><div className="legacy-draft-actions"><button disabled={busy} onClick={exportCopy}>{source.record ? 'Export previous draft JSON' : 'Export recovery files'}</button>
        {account && source.record && availability?.available && <button disabled={busy || !accessAvailable} onClick={() => { setConfirming(true); setError('') }}>{imported ? 'Open imported stage' : 'Import into this account'}</button>}
      </div>
      {availability && !availability.available && <p role="status">{availability.message} The original browser recovery is retained for export.</p>}
      {!account && source.record && availability?.available && <p>Sign in to import this copy into an owned stage.</p>}
      {imported && <p>This copy has already been imported into this account. Its browser original is retained for export.</p>}
      {confirming && account && availability?.available && <div className="legacy-import-confirmation" role="group" aria-label="Confirm browser draft import">
        <p>{imported ? 'Open the previously imported stage' : 'Save a separate stage'} for {account.name} ({account.username || account.email || 'your account'}). {imported ? 'No new stage will be created.' : 'No existing account stage will be replaced.'}</p>
        <button disabled={busy} onClick={() => setConfirming(false)}>Cancel import</button><button className="primary-button" disabled={busy || !accessAvailable} onClick={() => { void importCopy() }}>{busy ? 'Importing…' : imported ? 'Confirm open' : 'Confirm import'}</button>
      </div>}
      </div>
    </>}
    {error && <p className="account-error" role="alert">{error}</p>}
  </section>
}
