import { useRef, useState } from 'react'
import { errorMessage, localApi } from '../projects/api'

type Mode = 'signin' | 'signup' | 'requestReset' | 'reset'
export function AuthGate({ onAuthenticated, onLocal, resetToken, onResetComplete }: { onAuthenticated: () => Promise<void>; onLocal: () => void; resetToken: string | null; onResetComplete?: () => Promise<void> }) {
  const [mode, setMode] = useState<Mode>(resetToken ? 'reset' : 'signin')
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState('')
  const [email, setEmail] = useState(''); const form = useRef<HTMLFormElement>(null)
  function switchMode(next: Mode) { setMode(next); setNotice(''); setError(''); form.current?.reset() }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return
    const data = new FormData(event.currentTarget); setBusy(true); setError(''); setNotice('')
    try {
      if (mode === 'signin') {
        await localApi.auth('sign-in/email', { email, password: data.get('password') }); await onAuthenticated()
      } else if (mode === 'signup') {
        await localApi.auth('sign-up/email', { name: data.get('name'), email, password: data.get('password'), callbackURL: `${location.origin}/?verified=1` })
        setNotice('Your account is ready for verification. Open the local inbox, follow the verification link, then sign in.'); setMode('signin'); form.current?.reset()
      } else if (mode === 'requestReset') {
        await localApi.auth('request-password-reset', { email, redirectTo: `${location.origin}/reset-password` })
        setNotice('If this address has an account, a password recovery link is in the local inbox. No external email is sent.')
      } else {
        const password = String(data.get('password'))
        if (password !== data.get('confirmPassword')) throw new Error('The two passwords do not match.')
        await localApi.auth('reset-password', { token: resetToken, newPassword: password })
        setMode('signin'); setNotice('Password updated. Sign in with your new password.'); form.current?.reset()
        await onResetComplete?.()
      }
    } catch (failure) { setError(errorMessage(failure)) }
    finally { setBusy(false) }
  }
  async function resend() {
    if (!email || busy) { setError('Enter your email address first.'); return }
    setBusy(true); setError('')
    try { await localApi.auth('send-verification-email', { email, callbackURL: `${location.origin}/?verified=1` }); setNotice('If verification is needed, the link is in the local inbox.') }
    catch (failure) { setError(errorMessage(failure)) } finally { setBusy(false) }
  }
  return <main className="account-page">
    <section className="account-story"><a className="account-wordmark" href="/">Swaybound <span>THE PAPER WORKSHOP</span></a><div className="paper-emblem" aria-hidden="true"><i/><b>✦</b><i/></div><p className="eyebrow">A SMALL STAGE. A WORLD IN MOTION.</p><h1>Make a world.<br/>Give it a little sway.</h1><p>Browse published stages or sketch locally without an account. Sign in with a verified account to save private drafts, see results, submit stages and report published work.</p><a href="/community">Browse published stages ↗</a><button onClick={onLocal} disabled={busy}>Open the browser-only sketchbook <span aria-hidden="true">↗</span></button></section>
    <section className="account-form-panel" aria-label="Account access"><p className="eyebrow">YOUR LOCAL WORKSHOP</p><h2>{({ signin: 'Welcome back.', signup: 'Take your place.', requestReset: 'Find your way back.', reset: 'A fresh beginning.' })[mode]}</h2><p>{mode === 'signup' ? 'Create an account, then verify it through the local inbox before signing in. New accounts are authors.' : mode === 'signin' ? 'Sign in to open your saved stages. Still unverified? Use Resend verification and the local inbox below.' : 'Recover access through the local mail viewer.'}</p>
      <form ref={form} onSubmit={event => { void submit(event) }}><fieldset disabled={busy}>
        {mode === 'signup' && <label>Your name<input name="name" autoComplete="name" maxLength={80} required /></label>}
        {mode !== 'reset' && <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} /></label>}
        {mode !== 'requestReset' && <label>{mode === 'reset' ? 'New password' : 'Password'}<input name="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={12} maxLength={128} required /><small>At least 12 characters.</small></label>}
        {mode === 'reset' && <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>}
        <button className="primary-button auth-submit" type="submit">{busy ? 'Working…' : ({ signin: 'Sign in', signup: 'Create account', requestReset: 'Send recovery link', reset: 'Update password' })[mode]} <span aria-hidden="true">→</span></button>
      </fieldset></form>
      {error && <p role="alert" className="account-error">{error}</p>}{notice && <p role="status" className="account-notice">{notice}</p>}
      <div className="auth-links">{mode !== 'signin' && <button disabled={busy} onClick={() => switchMode('signin')}>Back to sign in</button>}{mode === 'signin' && <><button disabled={busy} onClick={() => switchMode('signup')}>Create an account</button><button disabled={busy} onClick={() => switchMode('requestReset')}>Forgot password?</button><button disabled={busy} onClick={() => { void resend() }}>Resend verification</button></>}</div>
      <a className="mail-link" href="http://127.0.0.1:8025/" target="_blank" rel="noreferrer">Open local inbox ↗</a><p className="account-footnote">Local development · Email stays on this computer.<br/>Use a test address and a password unique to this workshop.</p>
    </section>
  </main>
}
