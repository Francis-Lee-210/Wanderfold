import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { findTopic } from './topics'
import './learn.css'

export function HelpButton({ topic, onOpen, label }: { topic: string; onOpen: (topic: string) => void; label?: string }) {
  const hintId = useId(); const guide = findTopic(topic)
  const button = useRef<HTMLButtonElement>(null), hint = useRef<HTMLSpanElement>(null)
  const [hovered, setHovered] = useState(false), [focused, setFocused] = useState(false)
  const [portalRoot, setPortalRoot] = useState<HTMLElement>(() => document.body)
  const visible = hovered || focused
  useLayoutEffect(() => {
    if (!visible) return
    const anchorElement = button.current, hintElement = hint.current
    if (!anchorElement || !hintElement) return
    let active = true, frame = 0
    const position = () => {
      if (!active) return
      const anchor = anchorElement.getBoundingClientRect()
      const viewport = window.visualViewport
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8
      const topEdge = (viewport?.offsetTop ?? 0) + 8
      const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth) - 16
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16
      hintElement.style.maxWidth = `${Math.max(0, rightEdge - leftEdge)}px`
      hintElement.style.maxHeight = `${Math.max(0, bottomEdge - topEdge)}px`
      const bounds = hintElement.getBoundingClientRect()
      const width = bounds.width || hintElement.offsetWidth, height = bounds.height || hintElement.offsetHeight
      const left = Math.max(leftEdge, Math.min(anchor.right - width, rightEdge - width))
      const below = anchor.bottom + 8
      const above = anchor.top - height - 8
      const top = Math.max(topEdge, Math.min(below + height <= bottomEdge || above < topEdge ? below : above, bottomEdge - height))
      hintElement.dataset.placement = top === above ? 'above' : 'below'
      if (hintElement.style.left !== `${left}px`) hintElement.style.left = `${left}px`
      if (hintElement.style.top !== `${top}px`) hintElement.style.top = `${top}px`
    }
    // A centred dialog can move its trigger after loading without resizing the
    // hint. Follow geometry while visible, without rendering React each frame.
    const followAnchor = () => {
      if (!active) return
      position()
      frame = requestAnimationFrame(followAnchor)
    }
    position()
    frame = requestAnimationFrame(followAnchor)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    window.visualViewport?.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position)
    observer?.observe(hintElement)
    observer?.observe(anchorElement)
    return () => {
      active = false
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      window.visualViewport?.removeEventListener('resize', position)
      window.visualViewport?.removeEventListener('scroll', position)
      observer?.disconnect()
    }
  }, [visible, portalRoot])
  // A native dialog is in the browser's top layer. Keep its hints in that layer;
  // other hints use body so an editor's scrolling panel cannot crop them.
  return <span className="guide-help-anchor" onPointerEnter={() => { setPortalRoot(button.current?.closest('dialog') ?? document.body); setHovered(true) }} onPointerLeave={() => { setHovered(false); if (!focused) setPortalRoot(document.body) }} onMouseEnter={() => { setPortalRoot(button.current?.closest('dialog') ?? document.body); setHovered(true) }} onMouseLeave={() => { setHovered(false); if (!focused) setPortalRoot(document.body) }}><button ref={button} type="button" className="guide-help-button" aria-label={label ?? `Help: ${guide.title}`} aria-describedby={hintId} onFocus={event => { setPortalRoot(event.currentTarget.closest('dialog') ?? document.body); setFocused(true) }} onBlur={() => { setFocused(false); if (!hovered) setPortalRoot(document.body) }} onClick={event => {
    event.currentTarget.focus({ preventScroll: true })
    setHovered(false)
    onOpen(guide.id)
  }}>?</button>{createPortal(<span ref={hint} id={hintId} role="tooltip" className={`guide-short-hint${visible ? ' is-visible' : ''}`}>{guide.hint}</span>, portalRoot)}</span>
}
