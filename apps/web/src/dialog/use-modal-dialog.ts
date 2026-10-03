import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]'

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
    const first = dialog.querySelector<HTMLElement>(FOCUSABLE)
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
      .filter(node => !node.closest('[inert], [hidden]'))
    const first = controls[0]; const last = controls.at(-1)
    if (!first) { event.preventDefault(); event.currentTarget.focus(); return }
    const outsideControls = !controls.some(node => node === document.activeElement)
    if (event.shiftKey && (document.activeElement === first || outsideControls)) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && (document.activeElement === last || outsideControls)) { event.preventDefault(); first.focus() }
  }
  return { ref, onKeyDown, tabIndex: -1 as const }
}
