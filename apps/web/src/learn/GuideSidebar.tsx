import { PaperSelect } from '../ui/PaperSelect'
import { useEffect, useRef, useState } from 'react'
import { GuideContent } from './GuideContent'
import { Brand } from '../ui/Brand'
import { GUIDE_CATEGORIES, findTopic, searchTopics, topicHref } from './topics'
import type { GuideCategory } from './topics'
import './learn.css'

/** Complementary help, not a modal: editor DOM, camera and history stay mounted. */
export function GuideSidebar({ topicId, onTopic, onClose }: { topicId: string; onTopic: (id: string) => void; onClose: () => void }) {
  const topic = findTopic(topicId)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<GuideCategory | undefined>()
  const panel = useRef<HTMLElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel.current?.querySelector<HTMLButtonElement>('.guide-close')?.focus({ preventScroll: true })
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Safari can move focus to BODY after a chapter button is clicked.
      // Capture before native dialog/editor shortcuts even in that case.
      event.preventDefault()
      event.stopPropagation()
      close.current()
    }
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('keydown', escape, true)
      if (returnTo.current?.isConnected) returnTo.current.focus({ preventScroll: true })
    }
  }, [])
  const matches = searchTopics(query, category)
  return <aside ref={panel} className="guide-sidebar" aria-label="Contextual guide" onKeyDown={event => {
    // Let an enclosing modal handle its Tab boundary. Other shortcuts belong
    // to help, while Escape is captured above before reaching either surface.
    if (event.key !== 'Tab') event.stopPropagation()
  }}>
    <header><Brand compact /><strong>Learn</strong><button type="button" className="guide-close" onClick={onClose} aria-label="Close guide">×</button></header>
    <div className="guide-sidebar-scroll"><label className="guide-search"><span>Search guides</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Jump, checkpoint, prism…" /></label>
      <label className="guide-category"><span>Guide category</span><PaperSelect aria-label="Guide category" value={category ?? ''} onChange={event => setCategory(event.target.value ? event.target.value as GuideCategory : undefined)}><option value="">All guides</option>{GUIDE_CATEGORIES.map(item => <option key={item}>{item}</option>)}</PaperSelect></label>
      <nav aria-label="Guide chapters" className="guide-chapters">{matches.map(item => <button key={item.id} type="button" aria-current={topic.id === item.id ? 'page' : undefined} onClick={() => onTopic(item.id)}>{item.title}</button>)}</nav>{!matches.length && <p role="status">No chapters match. Try another word or category.</p>}
      <GuideContent topic={topic} />
      <a className="guide-full-link" href={topicHref(topic.id)} target="_blank" rel="noopener noreferrer">Open this chapter in Learn ↗</a><p className="guide-footnote">Opens a separate tab so your current stage stays here.</p>
    </div>
  </aside>
}
