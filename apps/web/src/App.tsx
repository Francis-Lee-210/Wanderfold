import './App.css'
import { clearPlaytestAccess, retainPlaytestOwner } from './playtests/access-vault'
import './account/account.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthGate } from './account/AuthGate'
import { ProjectLibrary } from './projects/ProjectLibrary'
import { ProjectEditor } from './projects/ProjectEditor'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi } from './projects/api'
import type { Account, ServerDraft } from './projects/api'
import { CommunityApp } from './community/CommunityApp'

function WorkshopApp() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [view, setView] = useState<{ type: 'library' | 'local' | 'project'; record: ServerDraft | null; key: number }>({ type: 'library', record: null, key: 0 })
  const [error, setError] = useState(''); const [sessionValid, setSessionValid] = useState(true)
  const leaveGuardRef = useRef<(() => Promise<boolean>) | null>(null)
  const knownAccount = useRef<Account | null | undefined>(undefined); const generation = useRef(0)
  const [entry, setEntry] = useState(() => {
    const params = new URLSearchParams(location.search)
    return { token: location.pathname === '/reset-password' ? params.get('token') : null, error: params.get('error'), verified: params.has('verified') }
  })
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname) }, [])
  const refreshAccount = useCallback(async () => {
    const ticket = ++generation.current
    try {
      const next = await localApi.me()
      if (ticket !== generation.current) return
      if (knownAccount.current !== undefined && knownAccount.current?.id !== next?.id) clearPlaytestAccess()
      if (next === null) clearPlaytestAccess()
      else retainPlaytestOwner(next.id)
      if (knownAccount.current?.id !== next?.id) {
        setSessionValid(false)
        if (leaveGuardRef.current && !await leaveGuardRef.current()) { setError('The account session changed. Export the open map before leaving; browser recovery could not preserve the latest edits. Database saves are disabled.'); return }
        if (ticket !== generation.current) return
        setView(current => ({ type: 'library', record: null, key: current.key + 1 }))
      }
      knownAccount.current = next; setAccount(next); setSessionValid(true); setError('')
    } catch (failure) { if (ticket === generation.current) { setError(errorMessage(failure)); setSessionValid(false); setAccount(current => current === undefined ? null : current) } }
  }, [])
  useEffect(() => {
    // State changes in refreshAccount follow the awaited session request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAccount()
    const invalidate = () => { generation.current++ }
    const refresh = () => { void refreshAccount() }
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('swaybound-session') : null
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    const accessChanged = () => { setSessionValid(false); refresh() }
    window.addEventListener(ACCESS_CHANGED_EVENT, accessChanged)
    const interval = setInterval(refresh, 30000)
    return () => { invalidate(); window.removeEventListener('focus', refresh); window.removeEventListener(ACCESS_CHANGED_EVENT, accessChanged); clearInterval(interval); channel?.close() }
  }, [refreshAccount])
  function changed() { if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('swaybound-session'); channel.postMessage('changed'); channel.close() } }
  const open = (record: ServerDraft) => { if (account && account.id === knownAccount.current?.id) setView(current => ({ type: 'project', record, key: current.key + 1 })) }
  const local = () => setView(current => ({ type: 'local', record: null, key: current.key + 1 }))
  return <>{error && <div className="session-error" role="alert">{error}<button onClick={() => { void refreshAccount() }}>Check connection / session</button></div>}{account === undefined ? <main className="opening-workshop" role="status">Opening your local workshop…</main> : view.type !== 'library' ? <ProjectEditor key={view.key} account={account} record={view.record} leaveGuardRef={leaveGuardRef} sessionValid={sessionValid} onOpen={open} onBack={() => { setView(current => ({ type: 'library', record: null, key: current.key + 1 })); void refreshAccount() }} /> : account && !entry.token ? <><ProjectLibrary key={account.id} account={account} accessAvailable={sessionValid} onOpen={open} onLocal={local} onSignOut={async () => { await localApi.auth('sign-out', {}); clearPlaytestAccess(); changed(); await refreshAccount() }} />{!sessionValid && <p className="opening-workshop" role="status">Checking account access…</p>}</> : <>{entry.error && <p className="session-error" role="alert">{entry.error}. Request a new verification or recovery link below.</p>}{entry.verified && !entry.error && <p className="verification-banner" role="status">Verification link returned. Sign in to let the server confirm your email and session.</p>}<AuthGate resetToken={entry.token} onResetComplete={async () => { changed(); await refreshAccount(); setEntry(current => ({ ...current, token: null })) }} onLocal={local} onAuthenticated={async () => { changed(); await refreshAccount() }} /></>}</>
}

export default function App() { return location.pathname === '/community' || location.pathname.startsWith('/community/') ? <CommunityApp /> : <WorkshopApp /> }
