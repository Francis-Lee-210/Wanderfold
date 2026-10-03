import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { findTopic } from './topics'
import './learn.css'

export function HelpButton({ topic, onOpen, label }: { topic: string; onOpen: (topic: string) => void; label?: string }) {
  const hintId = useId(); const guide = findTopic(topic)
  const button = useRef<HTMLButtonElement>(null)
  const hint = useRef<HTMLSpanElement>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const visible = hovered || focused
  // Modal help must stay in its dialog's top layer. Ordinary hints leave the
  // scrolling palette/inspector entirely, so overflow cannot crop the text.
  const [host, setHost] = useState<HTMLElement>(document.body)
  const attachButton = useCallback((node: HTMLButtonElement | null) => {
    button.current = node
    if (node) setHost(node.closest('dialog') ?? document.body)
  }, [])
  useLayoutEffect(() => {
    if (!visible || !button.current || !hint.current) return
    const position = () => {
      const anchor = button.current; const tooltip = hint.current
      if (!anchor || !tooltip) return
      const viewport = window.visualViewport
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8
      const topEdge = (viewport?.offsetTop ?? 0) + 8
      const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth) - 16
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16
      tooltip.style.maxWidth = `${Math.max(0, rightEdge - leftEdge)}px`
      tooltip.style.maxHeight = `${Math.max(0, bottomEdge - topEdge)}px`
      const box = anchor.getBoundingClientRect()
      const { width, height } = tooltip.getBoundingClientRect()
      const below = box.bottom + 6
      const above = box.top - height - 6
      const top = below + height <= bottomEdge || above < topEdge ? below : above
      tooltip.style.left = `${Math.max(leftEdge, Math.min(box.right - width, rightEdge - width))}px`
      tooltip.style.top = `${Math.max(topEdge, Math.min(top, bottomEdge - height))}px`
      tooltip.dataset.placement = top === above ? 'above' : 'below'
    }
    position()
    // Scroll does not bubble from side panels; capture also covers modal and
    // nested guide scrolls. Zoomed visual viewports have their own events.
    window.addEventListener('scroll', position, true)
    window.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    window.visualViewport?.addEventListener('resize', position)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position)
    observer?.observe(button.current); observer?.observe(hint.current)
    return () => {
      window.removeEventListener('scroll', position, true)
      window.removeEventListener('resize', position)
      window.visualViewport?.removeEventListener('scroll', position)
      window.visualViewport?.removeEventListener('resize', position)
      observer?.disconnect()
    }
  }, [visible, guide.hint, host])
  return <span className="guide-help-anchor" onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}><button ref={attachButton} type="button" className="guide-help-button" aria-label={label ?? `Help: ${guide.title}`} aria-describedby={hintId} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onClick={event => {
    // Safari does not focus buttons on pointer clicks. Record a reliable
    // opener before the sidebar moves focus, so closing returns here.
    event.currentTarget.focus({ preventScroll: true })
    setHovered(false)
    onOpen(guide.id)
  }}>?</button>{createPortal(<span ref={hint} id={hintId} role="tooltip" className={`guide-short-hint${visible ? ' is-visible' : ''}`}>{guide.hint}</span>, host)}</span>
}
