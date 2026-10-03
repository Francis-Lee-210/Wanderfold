import { Link, useLocation } from 'react-router'
import { useEffect, useRef, useState } from 'react'
import { SiteHeader } from '../ui/SiteHeader'
import { GuideContent } from './GuideContent'
import { GUIDE_CATEGORIES, searchTopics, topicFromHash, topicHref } from './topics'
import type { GuideCategory } from './topics'
import './learn.css'

export function LearnPage() {
  const location = useLocation()
  const topic = topicFromHash(location.hash)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<GuideCategory | undefined>()
  const [indexOpen, setIndexOpen] = useState(false)
  const [chapterNavigation, setChapterNavigation] = useState(0)
  const previousTopic = useRef(topic.id)
  const article = useRef<HTMLDivElement>(null)
  function chooseChapter() { setIndexOpen(false); setChapterNavigation(value => value + 1) }
  useEffect(() => {
    if (chapterNavigation === 0 && previousTopic.current === topic.id) return
    previousTopic.current = topic.id
    article.current?.focus({ preventScroll: true })
    article.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
  }, [topic.id, chapterNavigation])
  const matches = searchTopics(query, category)
  return <main className="learn-page"><SiteHeader active="learn" />
    <div className="learn-intro"><h1 data-page-focus tabIndex={-1}>Learn</h1><p>Build your first stage, find a gameplay answer, or explore a mechanism.</p></div>
    <button type="button" className="learn-index-toggle" aria-expanded={indexOpen} aria-controls="learn-chapter-index" onClick={() => setIndexOpen(value => !value)}>{indexOpen ? 'Hide chapters' : 'Browse chapters'}</button>
    <div className="learn-layout"><aside id="learn-chapter-index" className={`learn-index${indexOpen ? ' is-open' : ''}`} aria-label="Learning index"><label className="guide-search"><span>Search guides</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Jump, checkpoint, prism…" /></label>
      <label className="guide-category"><span>Guide category</span><select value={category ?? ''} onChange={event => setCategory(event.target.value ? event.target.value as GuideCategory : undefined)}><option value="">All guides</option>{GUIDE_CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></label>
      <p className="guide-footnote" role="status">{matches.length} chapter{matches.length === 1 ? '' : 's'}</p>
      {GUIDE_CATEGORIES.map(group => { const entries = matches.filter(item => item.category === group); return entries.length ? <section key={group}><h2>{group}</h2><nav aria-label={group}>{entries.map(item => <Link key={item.id} to={topicHref(item.id)} aria-current={topic.id === item.id ? 'page' : undefined} onClick={chooseChapter}>{item.title}</Link>)}</nav></section> : null })}
      {!matches.length && <p>No chapters match. Try another word or category.</p>}
    </aside><div ref={article} className="learn-article" tabIndex={-1} aria-label={topic.title}><GuideContent topic={topic} /></div></div>
  </main>
}
