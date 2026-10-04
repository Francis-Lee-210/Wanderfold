import { PaperSelect } from '../ui/PaperSelect'
import { Link, useLocation } from 'react-router'
import { useEffect, useRef, useState } from 'react'
import { SiteHeader } from '../ui/SiteHeader'
import { ACCESS_CHANGED_EVENT, localApi } from '../projects/api'
import type { Account } from '../projects/api'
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
  const [account, setAccount] = useState<Account | null>(null)
  useEffect(() => {
    let controller: AbortController | undefined
    const refresh = () => {
      controller?.abort()
      const request = new AbortController()
      controller = request
      void localApi.me(request.signal).then(value => { if (!request.signal.aborted) setAccount(value) }).catch(() => { if (!request.signal.aborted) setAccount(null) })
    }
    refresh()
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('swaybound-session')
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    window.addEventListener(ACCESS_CHANGED_EVENT, refresh)
    return () => { channel?.close(); controller?.abort(); window.removeEventListener('focus', refresh); window.removeEventListener(ACCESS_CHANGED_EVENT, refresh) }
  }, [])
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
  return <main className="learn-page"><SiteHeader active="learn" account={account} />
    <div className="learn-intro"><div><p className="guide-eyebrow">THE WANDERFOLD FIELD GUIDE</p><h1 data-page-focus tabIndex={-1}>A little curiosity. <br/><em>A world to discover.</em></h1><p>Meet the traveller. Find your footing. Turn a blank page into a place worth exploring.</p></div><div className="learn-intro-note"><span aria-hidden="true">↗</span><p>From your first step<br/>to your next creation.</p><Link to="/projects">Open my stages <span aria-hidden="true">↗</span></Link></div></div>
    <button type="button" className="learn-index-toggle" aria-label={indexOpen ? 'Hide chapters' : 'Browse chapters'} aria-expanded={indexOpen} aria-controls="learn-chapter-index" onClick={() => setIndexOpen(value => !value)}>{indexOpen ? 'Hide chapters' : 'Browse chapters'}</button>
    <div className="learn-layout"><aside id="learn-chapter-index" className={`learn-index${indexOpen ? ' is-open' : ''}`} aria-label="Learning index"><label className="guide-search"><span>Search guides</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Jump, checkpoint, prism…" /></label>
      <label className="guide-category"><span>Guide category</span><PaperSelect aria-label="Guide category" value={category ?? ''} onChange={event => setCategory(event.target.value ? event.target.value as GuideCategory : undefined)}><option value="">All guides</option>{GUIDE_CATEGORIES.map(item => <option key={item}>{item}</option>)}</PaperSelect></label>
      <p className="guide-footnote" role="status">{matches.length} chapter{matches.length === 1 ? '' : 's'}</p>
      {GUIDE_CATEGORIES.map(group => { const entries = matches.filter(item => item.category === group); return entries.length ? <section key={group}><h2>{group}</h2><nav aria-label={group}>{entries.map(item => <Link key={item.id} to={topicHref(item.id)} aria-current={topic.id === item.id ? 'page' : undefined} onClick={chooseChapter}>{item.title}</Link>)}</nav></section> : null })}
      {!matches.length && <p>No chapters match. Try another word or category.</p>}
    </aside><div ref={article} className="learn-article" tabIndex={-1} aria-label={topic.title}><GuideContent topic={topic} /><footer className="learn-chapter-footer"><span>A little practice goes a long way.</span><Link to="/projects">Try it in the workshop <span aria-hidden="true">↗</span></Link></footer></div></div>
  </main>
}
