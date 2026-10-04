/* eslint-disable react-refresh/only-export-components -- This navigation boundary exposes its provider and form hooks together. */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useBlocker, useLocation } from 'react-router'
import { useModalDialog } from '../dialog/use-modal-dialog'

type LeaveAction = () => void | Promise<void>
type LeaveContext = {
  register: (id: string, dirty: boolean) => void
  confirmDiscard: (action: LeaveAction) => void
  confirmAccount: (id: string | null) => void
}
const Context = createContext<LeaveContext | null>(null)
const directLeave = { confirmDiscard: (action: LeaveAction) => { void action() } }
const noAccountChange = () => undefined

/** Register each form separately, including drafts hidden during session recovery. */
export function useCommunityDirty(dirty: boolean): void {
  const context = useContext(Context)
  const id = useId()
  const register = context?.register
  useLayoutEffect(() => {
    register?.(id, dirty)
    return () => { register?.(id, false) }
  }, [register, id, dirty])
}

/** Confirm before replacing/cancelling a local form. Route links are guarded automatically. */
export function useCommunityLeave(): Pick<LeaveContext, 'confirmDiscard'> {
  return useContext(Context) ?? directLeave
}

/** A confirmed identity change invalidates the previous account's registrations. */
export function useCommunityAccount(): LeaveContext['confirmAccount'] {
  return useContext(Context)?.confirmAccount ?? noAccountChange
}

function LeaveDialog({ cancel, discard }: { cancel: () => void; discard: () => void }) {
  const modal = useModalDialog(cancel)
  const title = useId()
  const description = useId()
  return <div className="community-backdrop"><section {...modal} role="dialog" aria-modal="true" aria-labelledby={title} aria-describedby={description} className="community-dialog community-leave-dialog">
    <header><h2 id={title}>Discard unsaved changes?</h2></header>
    <p id={description}>Your unsaved Community changes will be lost if you leave or replace this form.</p>
    <div className="community-form-actions"><button type="button" className="primary-button" onClick={cancel}>Keep editing</button><button type="button" className="danger-button" onClick={discard}>Discard changes and leave</button></div>
  </section></div>
}

/** One guard survives the keyed Community page while a router transition is blocked. */
export function CommunityLeaveGuard({ children }: { children: ReactNode }) {
  const location = useLocation()
  const dirtyForms = useRef(new Set<string>())
  const account = useRef<string | null | undefined>(undefined)
  const accountGeneration = useRef(0)
  const [pending, setPending] = useState<{ action: LeaveAction; visit: string; account: number } | null>(null)
  // History may revisit the same location key. A confirmation abandoned by
  // successful navigation must never become actionable again on Forward.
  if (pending && pending.visit !== location.key) setPending(null)
  const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }) => dirtyForms.current.size > 0
    && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search), []))
  const latestBlocker = useRef(blocker)
  useLayoutEffect(() => { latestBlocker.current = blocker }, [blocker])
  const register = useCallback((id: string, dirty: boolean) => {
    if (dirty) dirtyForms.current.add(id)
    else dirtyForms.current.delete(id)
  }, [])
  const cancel = useCallback(() => {
    setPending(null)
    const current = latestBlocker.current
    if (current.state === 'blocked') current.reset()
  }, [])
  const confirmAccount = useCallback((id: string | null) => {
    if (account.current !== undefined && account.current !== id) {
      dirtyForms.current.clear()
      accountGeneration.current++
      cancel()
    }
    account.current = id
  }, [cancel])
  const confirmDiscard = useCallback((action: LeaveAction) => {
    if (latestBlocker.current.state === 'blocked') return
    if (!dirtyForms.current.size) { void action(); return }
    setPending({ action, visit: location.key, account: accountGeneration.current })
  }, [location.key])
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyForms.current.size) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => { window.removeEventListener('beforeunload', beforeUnload) }
  }, [])
  const context = useMemo(() => ({ register, confirmDiscard, confirmAccount }), [register, confirmDiscard, confirmAccount])
  const localPending = pending?.visit === location.key ? pending : null
  const discard = () => {
    const current = latestBlocker.current
    setPending(null)
    if (current.state === 'blocked') { current.proceed(); return }
    if (localPending && localPending.account === accountGeneration.current) void localPending.action()
  }
  return <Context.Provider value={context}>{children}{(blocker.state === 'blocked' || localPending) && <LeaveDialog cancel={cancel} discard={discard} />}</Context.Provider>
}
