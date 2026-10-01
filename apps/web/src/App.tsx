import './App.css'
import { clearPlaytestAccess, retainPlaytestOwner } from './playtests/access-vault'
import './account/account.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthGate } from './account/AuthGate'
import { AccountSettings } from './account/AccountSettings'
import { ProjectLibrary } from './projects/ProjectLibrary'
import { ProjectEditor } from './projects/ProjectEditor'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi } from './projects/api'
import type { Account, ServerDraft } from './projects/api'
import { CommunityApp } from './community/CommunityApp'
import { LearnPage } from './learn/LearnPage'

function WorkshopApp() {
  const accountRoute = location.pathname === '/account' || location.pathname === '/account/'
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [view, setView] = useState<{ type: 'library' | 'project'; record: ServerDraft | null; key: number }>({ type: 'library', record: null, key: 0 })
  const [error, setError] = useState(''); const [sessionValid, setSessionValid] = useState(true)
  const leaveGuardRef = useRef<(() => Promise<boolean>) | null>(null)
  const knownAccount = useRef<Account | null | undefined>(undefined); const generation = useRef(0)
  // Session confirmation is mirrored in a ref so a request that resolves after a session
  // change reads the latest confirmation instead of the render that started it.
  const sessionConfirmed = useRef(true)
  const markSession = useCallback((confirmed: boolean) => { sessionConfirmed.current = confirmed; setSessionValid(confirmed) }, [])
  const [entry, setEntry] = useState(() => {
    const params = new URLSearchParams(location.search)
    return { token: location.pathname === '/reset-password' ? params.get('token') : null, error: params.get('error'), verified: params.has('verified'), emailLinkReturned: params.get('accountEmail') === 'verified' }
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
        markSession(false)
        if (leaveGuardRef.current && !await leaveGuardRef.current()) { setError('The account session changed. Export the open map before leaving; browser recovery could not preserve the latest edits. Database saves are disabled.'); return }
        if (ticket !== generation.current) return
        setView(current => ({ type: 'library', record: null, key: current.key + 1 }))
      }
      knownAccount.current = next; setAccount(next); markSession(true); setError('')
    } catch (failure) { if (ticket === generation.current) { setError(errorMessage(failure)); markSession(false); setAccount(current => current === undefined ? null : current) } }
  }, [markSession])
  useEffect(() => {
    // State changes in refreshAccount follow the awaited session request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAccount()
    const invalidate = () => { generation.current++ }
    const refresh = () => { void refreshAccount() }
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('swaybound-session') : null
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    const accessChanged = () => { markSession(false); refresh() }
    window.addEventListener(ACCESS_CHANGED_EVENT, accessChanged)
    const interval = setInterval(refresh, 30000)
    return () => { invalidate(); window.removeEventListener('focus', refresh); window.removeEventListener(ACCESS_CHANGED_EVENT, accessChanged); clearInterval(interval); channel?.close() }
  }, [markSession, refreshAccount])
  function changed() { if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('swaybound-session'); channel.postMessage('changed'); channel.close() } }
  // Returns whether the private editor was opened. An unconfirmed session or a changed
  // account must not reveal account-private state, and callers keep their retry data when it refuses.
  const open = (record: ServerDraft) => {
    if (!sessionConfirmed.current || !account || account.id !== knownAccount.current?.id) return false
    setView(current => ({ type: 'project', record, key: current.key + 1 }))
    return true
  }
  async function signOut() { await localApi.auth('sign-out', {}); clearPlaytestAccess(); changed(); await refreshAccount() }
  async function identityChanged() { changed(); await refreshAccount() }
  return <>{view.type === 'library' && <nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav>}{error && <div className="session-error" role="alert">{error}<button onClick={() => { void refreshAccount() }}>Check connection / session</button></div>}{account === undefined ? <main className="opening-workshop" role="status">Opening your local workshop…</main> : view.type === 'project' && account && view.record ? <ProjectEditor key={view.key} account={account} record={view.record} leaveGuardRef={leaveGuardRef} sessionValid={sessionValid} onOpen={open} onBack={() => { setView(current => ({ type: 'library', record: null, key: current.key + 1 })); void refreshAccount() }} /> : account && !entry.token ? <>{accountRoute ? <AccountSettings key={account.id} account={account} accessAvailable={sessionValid} onChanged={identityChanged} onSignOut={signOut} emailLinkReturned={entry.emailLinkReturned} /> : <ProjectLibrary key={account.id} account={account} accessAvailable={sessionValid} onOpen={open} onSignOut={signOut} />}{!sessionValid && <p className="opening-workshop" role="status">Checking account access…</p>}</> : <>{entry.error && <p className="session-error" role="alert">{entry.error}. Request a new verification or recovery link below.</p>}{(entry.verified || entry.emailLinkReturned) && !entry.error && <p className="verification-banner" role="status">Verification link returned. Sign in to let the server confirm your email and session.</p>}<AuthGate resetToken={entry.token} onResetComplete={async () => { changed(); await refreshAccount(); setEntry(current => ({ ...current, token: null })) }} onAuthenticated={identityChanged} /></>}</>
}

export default function App() {
  if (location.pathname === '/learn' || location.pathname === '/learn/') return <LearnPage />
  return location.pathname === '/community' || location.pathname.startsWith('/community/') ? <><nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav><CommunityApp /></> : <WorkshopApp />
}
