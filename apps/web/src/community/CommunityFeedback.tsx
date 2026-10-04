import { AvatarName } from '../ui/Avatar'
import { PaperSelect } from '../ui/PaperSelect'
import { useState } from 'react'
import { Link } from 'react-router'
import type { FormEvent } from 'react'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { OwnPlayerReview, PlayerReview, ReviewWriteReceipt } from './api'
import { date } from './presentation'
import { Feedback } from './ui'
import { useLoadTask, useTask } from './async-state'
import { useCommunityDirty, useCommunityLeave } from './leave-guard'
import { useCommunitySignIn } from './signin-return'

type ReviewPage = Awaited<ReturnType<CommunityApi['playerReviews']>>
type ReviewInput = { rating: number; body: string }
const changedReview = (draft: ReviewInput, baseline: ReviewInput) => draft.rating !== baseline.rating || draft.body !== baseline.body

type MapVoteProps = { publicationId: string; publicApi: CommunityApi; accountApi: CommunityApi | null; account: Account | null | undefined; sessionValid: boolean }

export function MapVoteCardButton(props: MapVoteProps) {
  return <MapVoteCardContent key={`${props.publicationId}:${props.account?.id ?? 'guest'}`} {...props} />
}

function MapVoteCardContent({ publicationId, publicApi, accountApi, account, sessionValid }: MapVoteProps) {
  const signIn = useCommunitySignIn()
  const api = accountApi ?? publicApi
  const [feedback, setFeedback] = useState<Awaited<ReturnType<CommunityApi['mapFeedback']>> | null>(null)
  const task = useLoadTask(() => api.mapFeedback(publicationId,Boolean(accountApi)),setFeedback,api,`${publicationId}:${account?.id ?? 'guest'}`)
  return <div className="community-card-vote">{feedback && <span>{feedback.voteCount} recommendations · {feedback.reviewCount ? `${feedback.averageRating?.toFixed(1)} / 5` : 'not rated'}</span>}{feedback?.canVote && accountApi && <button disabled={!sessionValid || task.busy} aria-pressed={feedback.voted} onClick={() => { void task.run(() => accountApi.voteForMap(publicationId,!feedback.voted),setFeedback) }}>{feedback.voted ? 'Withdraw vote' : 'Recommend'}</button>}{feedback?.canVote && !accountApi && account === null && <Link to={signIn}>Sign in to recommend ↗</Link>}{feedback?.canVote && !accountApi && account !== null && <span>Checking account…</span>}{feedback && !feedback.canVote && <span>Your own map</span>}{task.error && <button disabled={task.busy} onClick={() => { void task.run(() => api.mapFeedback(publicationId,Boolean(accountApi)),setFeedback) }}>Check map feedback</button>}</div>
}

type MapFeedbackProps = { publicationId: string; versionNumber: number; account: Account | null | undefined; sessionValid: boolean; publicApi: CommunityApi; accountApi: CommunityApi | null }

export function MapFeedbackPanel(props: MapFeedbackProps) {
  return <MapFeedbackContent key={`${props.publicationId}:${props.versionNumber}:${props.account?.id ?? 'guest'}`} {...props} />
}

function MapFeedbackContent({ publicationId, versionNumber, account, sessionValid, publicApi, accountApi }: MapFeedbackProps) {
  const signIn = useCommunitySignIn()
  const { confirmDiscard } = useCommunityLeave()
  const [feedback, setFeedback] = useState<Awaited<ReturnType<CommunityApi['mapFeedback']>> | null>(null)
  const [reviews, setReviews] = useState<PlayerReview[]>([]); const [reviewPage, setReviewPage] = useState<ReviewPage | null>(null); const [cursor, setCursor] = useState<string | null>(null)
  const [editor, setEditor] = useState<{ baseline: ReviewInput; draft: ReviewInput; ownReview: OwnPlayerReview | null; canReview: boolean }>(() => ({ baseline: { rating: 5, body: '' }, draft: { rating: 5, body: '' }, ownReview: null, canReview: false }))
  const { ownReview, canReview } = editor
  const { rating, body } = editor.draft
  const setRating = (value: number) => setEditor(current => ({ ...current, draft: { ...current.draft, rating: value } }))
  const setBody = (value: string) => setEditor(current => ({ ...current, draft: { ...current.draft, body: value } }))
  const api = accountApi ?? publicApi
  const load = async () => {
    const [nextFeedback,nextReviews] = await Promise.all([api.mapFeedback(publicationId,Boolean(accountApi)),api.playerReviews(publicationId,versionNumber,Boolean(accountApi))])
    return { nextFeedback,nextReviews }
  }
  const accept = (result: Awaited<ReturnType<typeof load>>) => {
    setFeedback(result.nextFeedback); setReviewPage(result.nextReviews); setReviews(result.nextReviews.items); setCursor(result.nextReviews.nextCursor)
    if ('myReview' in result.nextReviews) {
      const own = result.nextReviews.myReview
      const baseline = own ? { rating: own.rating, body: own.body } : { rating: 5, body: '' }
      const allowed = result.nextReviews.canReview
      setEditor(current => own && current.ownReview?.id === own.id && own.revision < current.ownReview.revision
        ? { ...current, canReview: allowed }
        : { baseline, draft: changedReview(current.draft, current.baseline) ? current.draft : baseline, ownReview: own, canReview: allowed })
    }
  }
  const task = useLoadTask(load,accept,api,`${publicationId}:${versionNumber}:${account?.id ?? 'guest'}:${account?.avatarId ?? 'app-icon'}`)
  const writeTask = useTask(accountApi, `${publicationId}:${versionNumber}:${account?.id ?? 'guest'}`)
  const voteTask = useTask(accountApi, `${publicationId}:${account?.id ?? 'guest'}`)
  const busy = task.busy || writeTask.busy || voteTask.busy
  useCommunityDirty(Boolean(account && !ownReview?.hidden && (changedReview(editor.draft, editor.baseline) || writeTask.busy)))
  function acceptReceipt(receipt: ReviewWriteReceipt, submitted: ReviewInput, removed = false) {
    const baseline = { rating: receipt.myReview.rating, body: receipt.myReview.body }
    setEditor(current => ({ ...current, baseline, draft: removed || !changedReview(current.draft, submitted) ? baseline : current.draft, ownReview: receipt.myReview }))
    setReviewPage(current => current ? { ...current, averageRating: receipt.averageRating, reviewCount: receipt.reviewCount } : current)
    if (reviewPage?.current) setFeedback(current => current ? { ...current, averageRating: receipt.averageRating, reviewCount: receipt.reviewCount } : current)
    writeTask.setNotice(removed ? 'Your player review has been removed.' : 'Your player review has been saved.')
    void task.run(load, accept)
  }
  async function saveReview(event: FormEvent) {
    event.preventDefault(); if (!accountApi || !canReview || ownReview?.hidden || !sessionValid || busy) return
    const current = ownReview
    const submitted = { rating, body }
    await writeTask.run(() => accountApi.savePlayerReview(publicationId,versionNumber,current?.revision ?? 0,rating,body.trim()), result => acceptReceipt(result, submitted))
  }
  async function removeReview() {
    if (!accountApi || !ownReview || !sessionValid || busy) return
    await writeTask.run(() => accountApi.deletePlayerReview(publicationId,versionNumber,ownReview.revision), result => acceptReceipt(result, editor.draft, true))
  }
  function reloadSavedReview() {
    if (!accountApi || !sessionValid || busy) return
    void task.run(load, result => {
      accept(result); writeTask.setError('')
      task.setNotice('Saved player review reloaded. Your edit is retained.')
    })
  }
  async function changeVote() {
    if (!accountApi || !feedback || !feedback.canVote || !sessionValid || busy) return
    await voteTask.run(() => accountApi.voteForMap(publicationId,!feedback.voted), setFeedback)
  }
  return <section className="community-map-feedback" aria-labelledby="map-feedback-title"><header><p className="eyebrow">PLAYER FEEDBACK</p><h2 id="map-feedback-title">Recommend and review this version.</h2><p>Reviews belong to fixed Approved Version {versionNumber}. Map recommendations apply to the publication as a whole.</p></header><Feedback {...writeTask} /><Feedback {...voteTask} /><Feedback error={task.error && writeTask.notice ? `Your review change was confirmed, but player feedback could not be refreshed. ${task.error}` : task.error} notice={task.notice} />{task.error && <button disabled={busy} onClick={() => { void task.run(load, accept) }}>Refresh player feedback</button>}{writeTask.error && accountApi && sessionValid && <button disabled={busy} onClick={reloadSavedReview}>Reload saved review</button>}{feedback && <div className="community-vote-panel"><strong>{feedback.voteCount} {feedback.voteCount === 1 ? 'recommendation' : 'recommendations'}</strong>{feedback.canVote ? accountApi ? <button disabled={!sessionValid || busy} aria-pressed={feedback.voted} onClick={() => { void changeVote() }}>{feedback.voted ? 'Withdraw recommendation' : 'Recommend this map'}</button> : account === null ? <Link to={signIn}>Sign in to recommend this map ↗</Link> : <span>Checking account access…</span> : <span>Authors cannot recommend their own map.</span>}</div>}
    <section className="community-player-reviews"><h3>{reviewPage?.averageRating === null || reviewPage?.averageRating === undefined ? 'Not rated yet' : `${reviewPage.averageRating.toFixed(2)} / 5`} · {reviewPage?.reviewCount ?? 0} player reviews</h3>{reviewPage && 'current' in reviewPage && !reviewPage.current && <p className="community-warning">You are viewing version {versionNumber}. Its reviews stay with this fixed version.</p>}
      {sessionValid && accountApi && ownReview && !ownReview.hidden && <form onSubmit={event => { void saveReview(event) }} className="community-review-form"><h4>{ownReview.deleted ? 'Write a player review' : 'Your player review'}</h4><label>Rating<PaperSelect aria-label="Rating" value={rating} onChange={event => setRating(Number(event.target.value))} disabled={!sessionValid || busy}><option value={5}>5 stars · Excellent</option><option value={4}>4 stars · Good</option><option value={3}>3 stars · Fair</option><option value={2}>2 stars · Needs work</option><option value={1}>1 star · Poor</option></PaperSelect></label><label>Review<textarea required minLength={1} maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={!sessionValid || busy} /></label><div className="community-form-actions"><button className="primary-button" disabled={!sessionValid || busy || !body.trim()}>{ownReview.deleted ? 'Publish review' : 'Update review'}</button>{!ownReview.deleted && <button type="button" disabled={!sessionValid || busy} onClick={() => { if (changedReview(editor.draft, editor.baseline)) confirmDiscard(removeReview); else void removeReview() }}>Remove review</button>}</div></form>}
      {sessionValid && accountApi && account && canReview && !ownReview && <form onSubmit={event => { void saveReview(event) }} className="community-review-form"><h4>Write a player review</h4><label>Rating<PaperSelect aria-label="Rating" value={rating} onChange={event => setRating(Number(event.target.value))} disabled={!sessionValid || busy}><option value={5}>5 stars · Excellent</option><option value={4}>4 stars · Good</option><option value={3}>3 stars · Fair</option><option value={2}>2 stars · Needs work</option><option value={1}>1 star · Poor</option></PaperSelect></label><label>Review<textarea required minLength={1} maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={!sessionValid || busy} /></label><button className="primary-button" disabled={!sessionValid || busy || !body.trim()}>Publish review</button></form>}
      {account === null && <p><Link to={signIn}>Sign in to write a player review ↗</Link></p>}{sessionValid && accountApi && account && !canReview && !ownReview && <p>The author cannot review their own publication.</p>}{ownReview?.hidden && <p className="community-warning">A moderator hid your review. Contact the moderation team if you need help.</p>}
      <ol className="community-review-list">{reviews.filter(item => !item.mine).map(item => <li key={item.id}><header><strong>{item.rating} / 5 stars</strong><span><AvatarName name={item.author} avatarId={item.avatarId} /> · {date(item.createdAt)}</span></header><p>{item.body}</p>{accountApi && <ReviewReport api={accountApi} review={item} />}</li>)}</ol>{cursor && <button disabled={busy} onClick={() => { void task.run(async () => accountApi ? accountApi.playerReviews(publicationId,versionNumber,true,cursor) : publicApi.playerReviews(publicationId,versionNumber,false,cursor),result => { setReviews(previous => [...previous,...result.items.filter(item => !previous.some(old => old.id === item.id))]); setCursor(result.nextCursor); setReviewPage(result) }) }}>More reviews</button>}</section>
  </section>
}

function ReviewReport({ api, review }: { api: CommunityApi; review: PlayerReview }) {
  const [open,setOpen]=useState(false); const [details,setDetails]=useState(''); const task=useTask(api,review.id)
  return <div>{open ? <form onSubmit={event => { event.preventDefault(); void task.run(() => api.reportForumContent('review',review.id,'other',details.trim()),() => { task.setNotice('Your report was sent.'); setOpen(false) }) }}><label>Report details<textarea required minLength={5} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} /></label><button disabled={task.busy}>Send report</button><button type="button" onClick={() => setOpen(false)}>Cancel</button><Feedback {...task} /></form> : <button type="button" onClick={() => setOpen(true)}>Report review by {review.author}</button>}{task.notice && <span role="status">{task.notice}</span>}</div>
}
