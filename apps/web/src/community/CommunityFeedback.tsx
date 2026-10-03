import { useState } from 'react'
import { Link } from 'react-router'
import type { FormEvent } from 'react'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { PlayerReview } from './api'
import { date } from './presentation'
import { Feedback } from './ui'
import { useLoadTask, useTask } from './async-state'

type ReviewPage = Awaited<ReturnType<CommunityApi['playerReviews']>>

type MapVoteProps = { publicationId: string; publicApi: CommunityApi; accountApi: CommunityApi | null; account: Account | null | undefined; sessionValid: boolean }

export function MapVoteCardButton(props: MapVoteProps) {
  return <MapVoteCardContent key={`${props.publicationId}:${props.account?.id ?? 'guest'}`} {...props} />
}

function MapVoteCardContent({ publicationId, publicApi, accountApi, account, sessionValid }: MapVoteProps) {
  const api = accountApi ?? publicApi
  const [feedback, setFeedback] = useState<Awaited<ReturnType<CommunityApi['mapFeedback']>> | null>(null)
  const task = useLoadTask(() => api.mapFeedback(publicationId,Boolean(accountApi)),setFeedback,api,`${publicationId}:${account?.id ?? 'guest'}`)
  return <div className="community-card-vote">{feedback && <span>{feedback.voteCount} recommendations · {feedback.reviewCount ? `${feedback.averageRating?.toFixed(1)} / 5` : 'not rated'}</span>}{feedback?.canVote && accountApi && <button disabled={!sessionValid || task.busy} aria-pressed={feedback.voted} onClick={() => { void task.run(() => accountApi.voteForMap(publicationId,!feedback.voted),setFeedback) }}>{feedback.voted ? 'Withdraw vote' : 'Recommend'}</button>}{feedback?.canVote && !accountApi && account === null && <Link to="/">Sign in to recommend ↗</Link>}{feedback?.canVote && !accountApi && account !== null && <span>Checking account…</span>}{feedback && !feedback.canVote && <span>Your own map</span>}{task.error && <button disabled={task.busy} onClick={() => { void task.run(() => api.mapFeedback(publicationId,Boolean(accountApi)),setFeedback) }}>Check map feedback</button>}</div>
}

type MapFeedbackProps = { publicationId: string; versionNumber: number; account: Account | null | undefined; sessionValid: boolean; publicApi: CommunityApi; accountApi: CommunityApi | null }

export function MapFeedbackPanel(props: MapFeedbackProps) {
  return <MapFeedbackContent key={`${props.publicationId}:${props.versionNumber}:${props.account?.id ?? 'guest'}`} {...props} />
}

function MapFeedbackContent({ publicationId, versionNumber, account, sessionValid, publicApi, accountApi }: MapFeedbackProps) {
  const [feedback, setFeedback] = useState<Awaited<ReturnType<CommunityApi['mapFeedback']>> | null>(null)
  const [reviews, setReviews] = useState<PlayerReview[]>([]); const [reviewPage, setReviewPage] = useState<ReviewPage | null>(null); const [cursor, setCursor] = useState<string | null>(null)
  const [rating, setRating] = useState(5); const [body, setBody] = useState('')
  const api = accountApi ?? publicApi
  const load = async () => {
    const [nextFeedback,nextReviews] = await Promise.all([api.mapFeedback(publicationId,Boolean(accountApi)),api.playerReviews(publicationId,versionNumber,Boolean(accountApi))])
    return { nextFeedback,nextReviews }
  }
  const accept = (result: Awaited<ReturnType<typeof load>>) => {
    setFeedback(result.nextFeedback); setReviewPage(result.nextReviews); setReviews(result.nextReviews.items); setCursor(result.nextReviews.nextCursor)
    if ('myReview' in result.nextReviews && result.nextReviews.myReview) { setRating(result.nextReviews.myReview.rating); setBody(result.nextReviews.myReview.body) }
    else { setRating(5); setBody('') }
  }
  const task = useLoadTask(load,accept,api,`${publicationId}:${versionNumber}:${account?.id ?? 'guest'}`)
  const ownReview = reviewPage && 'myReview' in reviewPage ? reviewPage.myReview : null
  async function saveReview(event: FormEvent) {
    event.preventDefault(); if (!accountApi || !reviewPage || !('canReview' in reviewPage) || !reviewPage.canReview || !sessionValid) return
    const current = ownReview
    await task.run(async () => { await accountApi.savePlayerReview(publicationId,versionNumber,current?.revision ?? 0,rating,body.trim()); return load() }, result => { accept(result); task.setNotice('Your player review has been saved.') })
  }
  async function removeReview() {
    if (!accountApi || !ownReview || !sessionValid) return
    await task.run(async () => { await accountApi.deletePlayerReview(publicationId,versionNumber,ownReview.revision); return load() }, result => { accept(result); task.setNotice('Your player review has been removed.') })
  }
  async function changeVote() {
    if (!accountApi || !feedback || !feedback.canVote || !sessionValid) return
    await task.run(() => accountApi.voteForMap(publicationId,!feedback.voted), setFeedback)
  }
  const canReview = reviewPage && 'canReview' in reviewPage ? reviewPage.canReview : false
  return <section className="community-map-feedback" aria-labelledby="map-feedback-title"><header><p className="eyebrow">PLAYER FEEDBACK</p><h2 id="map-feedback-title">Recommend and review this version.</h2><p>Reviews belong to fixed Approved Version {versionNumber}. Map recommendations apply to the publication as a whole.</p></header><Feedback {...task} />{feedback && <div className="community-vote-panel"><strong>{feedback.voteCount} {feedback.voteCount === 1 ? 'recommendation' : 'recommendations'}</strong>{feedback.canVote ? accountApi ? <button disabled={!sessionValid || task.busy} aria-pressed={feedback.voted} onClick={() => { void changeVote() }}>{feedback.voted ? 'Withdraw recommendation' : 'Recommend this map'}</button> : account === null ? <Link to="/">Sign in to recommend this map ↗</Link> : <span>Checking account access…</span> : <span>Authors cannot recommend their own map.</span>}</div>}
    <section className="community-player-reviews"><h3>{reviewPage?.averageRating === null || reviewPage?.averageRating === undefined ? 'Not rated yet' : `${reviewPage.averageRating.toFixed(2)} / 5`} · {reviewPage?.reviewCount ?? 0} player reviews</h3>{reviewPage && 'current' in reviewPage && !reviewPage.current && <p className="community-warning">You are viewing version {versionNumber}. Its reviews stay with this fixed version.</p>}
      {accountApi && ownReview && !ownReview.hidden && <form onSubmit={event => { void saveReview(event) }} className="community-review-form"><h4>{ownReview.deleted ? 'Write a player review' : 'Your player review'}</h4><label>Rating<select value={rating} onChange={event => setRating(Number(event.target.value))} disabled={!sessionValid || task.busy}><option value={5}>5 stars · Excellent</option><option value={4}>4 stars · Good</option><option value={3}>3 stars · Fair</option><option value={2}>2 stars · Needs work</option><option value={1}>1 star · Poor</option></select></label><label>Review<textarea required minLength={1} maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={!sessionValid || task.busy} /></label><div className="community-form-actions"><button className="primary-button" disabled={!sessionValid || task.busy || !body.trim()}>{ownReview.deleted ? 'Publish review' : 'Update review'}</button>{!ownReview.deleted && <button type="button" disabled={!sessionValid || task.busy} onClick={() => { void removeReview() }}>Remove review</button>}</div></form>}
      {account && canReview && !ownReview && <form onSubmit={event => { void saveReview(event) }} className="community-review-form"><h4>Write a player review</h4><label>Rating<select value={rating} onChange={event => setRating(Number(event.target.value))} disabled={!sessionValid || task.busy}><option value={5}>5 stars · Excellent</option><option value={4}>4 stars · Good</option><option value={3}>3 stars · Fair</option><option value={2}>2 stars · Needs work</option><option value={1}>1 star · Poor</option></select></label><label>Review<textarea required minLength={1} maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={!sessionValid || task.busy} /></label><button className="primary-button" disabled={!sessionValid || task.busy || !body.trim()}>Publish review</button></form>}
      {account === null && <p><Link to="/">Sign in to write a player review ↗</Link></p>}{account && !canReview && !ownReview && <p>The author cannot review their own publication.</p>}{ownReview?.hidden && <p className="community-warning">A moderator hid your review. Contact the moderation team if you need help.</p>}
      <ol className="community-review-list">{reviews.filter(item => !item.mine).map(item => <li key={item.id}><header><strong>{item.rating} / 5 stars</strong><span>{item.author} · {date(item.createdAt)}</span></header><p>{item.body}</p>{accountApi && <ReviewReport api={accountApi} review={item} />}</li>)}</ol>{cursor && <button disabled={task.busy} onClick={() => { void task.run(async () => accountApi ? accountApi.playerReviews(publicationId,versionNumber,true,cursor) : publicApi.playerReviews(publicationId,versionNumber,false,cursor),result => { setReviews(previous => [...previous,...result.items.filter(item => !previous.some(old => old.id === item.id))]); setCursor(result.nextCursor); setReviewPage(result) }) }}>More reviews</button>}</section>
  </section>
}

function ReviewReport({ api, review }: { api: CommunityApi; review: PlayerReview }) {
  const [open,setOpen]=useState(false); const [details,setDetails]=useState(''); const task=useTask(api,review.id)
  return <div>{open ? <form onSubmit={event => { event.preventDefault(); void task.run(() => api.reportForumContent('review',review.id,'other',details.trim()),() => { task.setNotice('Your report was sent.'); setOpen(false) }) }}><label>Report details<textarea required minLength={5} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} /></label><button disabled={task.busy}>Send report</button><button type="button" onClick={() => setOpen(false)}>Cancel</button><Feedback {...task} /></form> : <button type="button" onClick={() => setOpen(true)}>Report review by {review.author}</button>}{task.notice && <span role="status">{task.notice}</span>}</div>
}
