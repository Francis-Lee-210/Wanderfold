import { useEffect, useState } from 'react'
import { GuideContent } from './GuideContent'
import { GUIDE_CATEGORIES, searchTopics, topicFromHash, topicHref } from './topics'
import type { GuideCategory } from './topics'
import './learn.css'

export function LearnPage() {
  const [topic, setTopic] = useState(() => topicFromHash(location.hash))
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<GuideCategory | undefined>()
  useEffect(() => { const changed = () => setTopic(topicFromHash(location.hash)); window.addEventListener('hashchange', changed); return () => window.removeEventListener('hashchange', changed) }, [])
  const matches = searchTopics(query, category)
  return <main className="learn-page"><header className="learn-header"><a href="/">Swaybound</a><nav aria-label="Public navigation"><a href="/">Workshop</a><a href="/community">Community</a><a href="/learn" aria-current="page">Learn</a></nav></header>
    <div className="learn-intro"><p className="guide-eyebrow">THE PAPER WORKSHOP FIELD GUIDE</p><h1>Make a route. Find your light.</h1><p>Learn the editor, meet the traveller, and understand what each implemented mechanism does.</p></div>
    <div className="learn-layout"><aside className="learn-index" aria-label="Learning index"><label className="guide-search"><span>Search guides</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Jump, checkpoint, prism…" /></label>
      <label className="guide-category"><span>Guide category</span><select value={category ?? ''} onChange={event => setCategory(event.target.value ? event.target.value as GuideCategory : undefined)}><option value="">All guides</option>{GUIDE_CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></label>
      <p className="guide-footnote" role="status">{matches.length} chapter{matches.length === 1 ? '' : 's'}</p>
      {GUIDE_CATEGORIES.map(group => { const entries = matches.filter(item => item.category === group); return entries.length ? <section key={group}><h2>{group}</h2><nav aria-label={group}>{entries.map(item => <a key={item.id} href={topicHref(item.id)} aria-current={topic.id === item.id ? 'page' : undefined} onClick={() => setTopic(item)}>{item.title}</a>)}</nav></section> : null })}
      {!matches.length && <p>No chapters match. Try another word or category.</p>}
    </aside><GuideContent topic={topic} /></div>
  </main>
}
