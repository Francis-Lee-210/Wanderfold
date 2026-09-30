import { useId } from 'react'
import { findTopic } from './topics'
import './learn.css'

export function HelpButton({ topic, onOpen, label }: { topic: string; onOpen: (topic: string) => void; label?: string }) {
  const hintId = useId(); const guide = findTopic(topic)
  return <span className="guide-help-anchor"><button type="button" className="guide-help-button" aria-label={label ?? `Help: ${guide.title}`} aria-describedby={hintId} onClick={event => {
    // Safari does not focus buttons on pointer clicks. Record a reliable
    // opener before the sidebar moves focus, so closing returns here.
    event.currentTarget.focus({ preventScroll: true })
    onOpen(guide.id)
  }}>?</button><span id={hintId} role="tooltip" className="guide-short-hint">{guide.hint}</span></span>
}
