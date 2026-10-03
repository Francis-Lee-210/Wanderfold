import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]'

function isTabStop(node: HTMLElement) {
  if (node.tabIndex < 0 || node.closest('[inert], [hidden]') || node.matches(':disabled')) return false
  if (getComputedStyle(node).visibility !== 'visible') return false
  for (let ancestor: HTMLElement | null = node; ancestor; ancestor = ancestor.parentElement) {
    if (getComputedStyle(ancestor).display === 'none') return false
    if (ancestor instanceof HTMLDetailsElement && !ancestor.open && !ancestor.querySelector(':scope > summary')?.contains(node)) return false
  }
  return true
}

/** Keeps a mounted dialog modal without coupling focus to editor state. */
export function useModalDialog(onClose: () => void, busy = false, active = true, returnFocus?: () => HTMLElement | null, initialFocus?: () => HTMLElement | null) {
  const ref = useRef<HTMLElement>(null)
  const fallback = useRef(returnFocus)
  const initial = useRef(initialFocus)
  useEffect(() => { fallback.current = returnFocus }, [returnFocus])
  useEffect(() => { initial.current = initialFocus }, [initialFocus])
  useEffect(() => {
    if (!active) return
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    const siblings: { node: HTMLElement; inert: boolean }[] = []
    for (let child: HTMLElement = dialog; child.parentElement; child = child.parentElement) {
      for (const sibling of child.parentElement.children) {
        if (sibling !== child && sibling instanceof HTMLElement) {
          siblings.push({ node: sibling, inert: sibling.inert })
          sibling.inert = true
        }
      }
    }
    document.body.style.overflow = 'hidden'
    const first = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].find(isTabStop)
    const preferred = initial.current?.()
    const target = preferred && dialog.contains(preferred) && !preferred.closest('[inert], [hidden]') && !preferred.matches(':disabled') ? preferred : first ?? dialog
    target.focus({ preventScroll: true })
    return () => {
      for (const { node, inert } of siblings) node.inert = inert
      document.body.style.overflow = overflow
      const target = fallback.current?.() ?? (previous !== document.body ? previous : null)
      if (target?.isConnected && !target.closest('[inert]')) target.focus()
    }
  }, [active])
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    event.stopPropagation()
    // A nested native player portals to BODY but its React events still bubble
    // here. Leave its keyboard/default modal behavior to that actual DOM root.
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return
    if (event.key === 'Escape') {
      event.preventDefault()
      if (!busy) onClose()
      return
    }
    if (event.key !== 'Tab') return
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)]
      .filter(isTabStop)
    const first = controls[0]
    if (!first) { event.preventDefault(); event.currentTarget.focus(); return }
    // Safari's keyboard preferences can skip the remaining buttons and move
    // straight to BODY. Own each step, not only the first/last wrap boundary.
    const index = controls.findIndex(node => node === document.activeElement)
    const next = index < 0 ? event.shiftKey ? controls.length - 1 : 0
      : (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length
    event.preventDefault()
    controls[next].focus()
  }
  return { ref, onKeyDown, tabIndex: -1 as const }
}
