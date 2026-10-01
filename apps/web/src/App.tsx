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
import { LearnPage } from './learn/LearnPage'
import { appPathForView, appViewFromPath } from './app-navigation'
import type { AppView } from './app-navigation'

function WorkshopApp() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [view, setView] = useState<AppView>(() => appViewFromPath(location.pathname))
  const viewRef = useRef(view)
  const historyIndex = useRef(typeof history.state?.swayboundIndex === 'number' ? history.state.swayboundIndex as number : 0)
  const [navigationBusy, setNavigationBusy] = useState(false)
  const [projectLoadAttempt, setProjectLoadAttempt] = useState(0)
  const [error, setError] = useState(''); const [sessionValid, setSessionValid] = useState(true)
  const leaveGuardRef = useRef<(() => Promise<boolean>) | null>(null)
  const knownAccount = useRef<Account | null | undefined>(undefined); const generation = useRef(0)
  const navigationGeneration = useRef(0)
  const sessionConfirmed = useRef(true)
  const markSession = useCallback((confirmed: boolean) => { sessionConfirmed.current = confirmed; setSessionValid(confirmed) }, [])
  const [entry, setEntry] = useState(() => {
    const params = new URLSearchParams(location.search)
    return { token: location.pathname === '/reset-password' ? params.get('token') : null, error: params.get('error'), verified: params.has('verified') }
  })
  const showView = useCallback((next: AppView) => { viewRef.current = next; setView(next) }, [])
  const navigate = useCallback((next: AppView, replace = false) => {
    const index = replace ? historyIndex.current : historyIndex.current + 1
    const state = { ...(history.state && typeof history.state === 'object' ? history.state : {}), swayboundApp: true, swayboundIndex: index }
    history[replace ? 'replaceState' : 'pushState'](state, '', appPathForView(next))
    historyIndex.current = index
    showView(next)
  }, [showView])
  useEffect(() => {
    if (!history.state?.swayboundApp) history.replaceState({ ...(history.state && typeof history.state === 'object' ? history.state : {}), swayboundApp: true, swayboundIndex: historyIndex.current }, '', location.href)
    if (location.search) history.replaceState(history.state, '', location.pathname)
  }, [])
  const refreshAccount = useCallback(async () => {
    const ticket = ++generation.current
    try {
      const next = await localApi.me()
      if (ticket !== generation.current) return
      if (knownAccount.current !== undefined && knownAccount.current?.id !== next?.id) clearPlaytestAccess()
      if (next === null) clearPlaytestAccess()
      else retainPlaytestOwner(next.id)
      const identityChanged = knownAccount.current !== undefined && knownAccount.current?.id !== next?.id
      if (identityChanged) {
        markSession(false)
        if (leaveGuardRef.current && !await leaveGuardRef.current()) { setError('The account session changed. Export the open map before leaving; browser recovery could not preserve the latest edits. Database saves are disabled.'); return }
        if (ticket !== generation.current) return
        const current = viewRef.current
        if (current.type === 'project' && current.record) navigate(appViewFromPath('/', current.key + 1), true)
        else if (!(current.type === 'project' && !current.record)) showView({ type: 'library', key: current.key + 1 })
      }
      knownAccount.current = next; setAccount(next); markSession(true); setError('')
    } catch (failure) { if (ticket === generation.current) { setError(errorMessage(failure)); markSession(false); setAccount(current => current === undefined ? null : current) } }
  }, [markSession, navigate, showView])
  useEffect(() => {
    // Session changes are confirmed by the API before private views are refreshed.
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
  useEffect(() => {
    let inFlight = false
    const pop = (event: PopStateEvent) => {
      const previous = viewRef.current
      const next = appViewFromPath(location.pathname, previous.key + 1)
      const same = previous.type === next.type && (previous.type !== 'project' || next.type === 'project' && previous.id === next.id)
      if (same) { historyIndex.current = typeof event.state?.swayboundIndex === 'number' ? event.state.swayboundIndex : historyIndex.current; return }
      if (inFlight) {
        const index = historyIndex.current + 1
        history.pushState({ swayboundApp: true, swayboundIndex: index }, '', appPathForView(previous))
        historyIndex.current = index
        return
      }
      inFlight = true; setNavigationBusy(true)
      const targetIndex = typeof event.state?.swayboundIndex === 'number' ? event.state.swayboundIndex : Math.max(0, historyIndex.current - 1)
      const ticket = ++navigationGeneration.current
      void (async () => {
        const canLeave = !leaveGuardRef.current || await leaveGuardRef.current()
        if (ticket !== navigationGeneration.current) { inFlight = false; setNavigationBusy(false); return }
        if (!canLeave) {
          setError('The latest changes could not be saved to browser recovery. Export JSON, then try navigation again.')
          const index = historyIndex.current + 1
          history.pushState({ swayboundApp: true, swayboundIndex: index }, '', appPathForView(previous))
          historyIndex.current = index
        } else {
          historyIndex.current = targetIndex
          showView(next)
          setError('')
        }
        inFlight = false; setNavigationBusy(false)
      })()
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [leaveGuardRef, showView])
  useEffect(() => {
    if (view.type !== 'project' || view.record || !account || !sessionValid) return
    let active = true
    const requested = view
    void localApi.forAccount(account.id).get(view.id).then(record => {
      if (!active || !sessionConfirmed.current || knownAccount.current?.id !== account.id || viewRef.current.key !== requested.key) return
      setError('')
      showView({ ...requested, record })
    }).catch(failure => {
      if (active && viewRef.current.key === requested.key) setError(errorMessage(failure))
    })
    return () => { active = false }
  }, [account, sessionValid, view, projectLoadAttempt, showView])
  function changed() { if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('swaybound-session'); channel.postMessage('changed'); channel.close() } }
  const open = (record: ServerDraft) => {
    if (!sessionConfirmed.current || !account || account.id !== knownAccount.current?.id) return false
    navigate({ type: 'project', id: record.id, record, key: viewRef.current.key + 1 })
    return true
  }
  const back = () => {
    if (history.state?.swayboundApp && historyIndex.current > 0) history.back()
    else navigate({ type: 'library', key: viewRef.current.key + 1 })
  }
  const checkConnection = () => {
    if (viewRef.current.type === 'project' && !viewRef.current.record) setProjectLoadAttempt(value => value + 1)
    else void refreshAccount()
  }
  const currentProjectId = view.type === 'project' ? view.id : null
  return <>{view.type === 'library' && <nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav>}{error && <div className="session-error" role="alert">{error}<button onClick={checkConnection}>Check connection / session</button></div>}{account === undefined ? <main className="opening-workshop" role="status">Opening your local workshop…</main> : currentProjectId && account && view.type === 'project' && view.record ? <ProjectEditor key={view.key} account={account} record={view.record} leaveGuardRef={leaveGuardRef} sessionValid={sessionValid} onOpen={open} onBack={back} /> : currentProjectId && account && view.type === 'project' ? <main className="opening-workshop" role="status">{navigationBusy ? 'Saving browser recovery before navigation…' : error ? <><p>This project link could not be opened in this account.</p><button onClick={back}>My stages</button></> : 'Opening this Working Draft…'}</main> : account && !entry.token ? <><ProjectLibrary key={`${account.id}-${view.key}`} account={account} accessAvailable={sessionValid} onOpen={open} onSignOut={async () => { await localApi.auth('sign-out', {}); clearPlaytestAccess(); changed(); await refreshAccount() }} />{!sessionValid && <p className="opening-workshop" role="status">Checking account access…</p>}</> : <>{entry.error && <p className="session-error" role="alert">{entry.error}. Request a new verification or recovery link below.</p>}{entry.verified && !entry.error && <p className="verification-banner" role="status">Verification link returned. Sign in to let the server confirm your email and session.</p>}<AuthGate resetToken={entry.token} onResetComplete={async () => { changed(); await refreshAccount(); setEntry(current => ({ ...current, token: null })) }} onAuthenticated={async () => { changed(); await refreshAccount() }} /></>}</>
}

export default function App() {
  if (location.pathname === '/learn' || location.pathname === '/learn/') return <LearnPage />
  return location.pathname === '/community' || location.pathname.startsWith('/community/') ? <><nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav><CommunityApp /></> : <WorkshopApp />
}
