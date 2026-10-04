import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { checkPasswordRequirements, isCreationPasswordValid, PASSWORD_POLICY_ERROR } from '@journalocracy/contracts'
import { errorMessage, localApi, RequestError } from '../projects/api'
import type { Account } from '../projects/api'
import { SiteHeader } from '../ui/SiteHeader'
import { PasswordField } from './PasswordField'
import { PaperArch } from '../ui/PaperArch'
import { communityReturnTo } from '../community/signin-return'

type Mode = 'signin' | 'signup' | 'verifyPending' | 'requestReset' | 'reset'
type Action = 'signin' | 'signup' | 'resend' | 'requestReset' | 'reset'
type RegistrationMethod = 'username' | 'email' | 'both'
const inbox = import.meta.env.PROD ? 'your email inbox (including spam)' : 'the local inbox'
const deliveryNote = import.meta.env.PROD ? ' Delivery may take a few minutes. If nothing arrives, request a new link later.' : ' No external email is sent.'

function actionError(failure: unknown, action: Action): string {
  if (!(failure instanceof RequestError)) return errorMessage(failure)
  if (failure.status === 429) return failure.retryAt
    ? `Too many requests. Try again after ${new Date(failure.retryAt).toLocaleTimeString()}.`
    : 'Too many requests. Please try again later.'
  if (failure.code === 'INVALID_PASSWORD_POLICY') return PASSWORD_POLICY_ERROR
  if (action === 'reset' && [400, 401].includes(failure.status)) return 'This recovery link is invalid, expired, or already used. Request a new link.'
  if (action === 'signin' && failure.status === 403) return `Email verification is still pending. Open ${inbox} or request another verification message.`
  if (failure.status === 0) return `Connection lost. The request may have arrived; check ${inbox} before trying again.`
  if (failure.status >= 500) return 'The account service could not complete the request. Please try again later.'
  if (action === 'resend' || action === 'requestReset') return 'The request could not be accepted. Check the address and try again.'
  if (action === 'signup') return 'The account request could not be completed. If you registered earlier, try signing in or request another verification message.'
  return errorMessage(failure)
}

function accountCallback(path: string, returnTo: string | null) {
  const url = new URL(path, window.location.origin)
  const destination = communityReturnTo(returnTo)
  if (destination) url.searchParams.set('returnTo', destination)
  return url.href
}

export function AuthGate({ onAuthenticated, resetToken, onResetComplete, returnTo = null }: { onAuthenticated: (account: Account) => Promise<void>; resetToken: string | null; onResetComplete?: () => Promise<void>; returnTo?: string | null }) {
  const [mode, setMode] = useState<Mode>(resetToken ? 'reset' : 'signin')
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState('')
  const [email, setEmail] = useState(''); const form = useRef<HTMLFormElement>(null)
  const [username, setUsername] = useState(''); const [identifier, setIdentifier] = useState('')
  const [registrationMethod, setRegistrationMethod] = useState<RegistrationMethod>('email')
  const [registeredWithEmail, setRegisteredWithEmail] = useState(false)
  const [password, setPassword] = useState('')
  const requirementsId = useId()
  const specialCharactersId = useId()
  const errorId = useId()
  const usernameRequirementsId = useId()
  const creating = mode === 'signup' || mode === 'reset'
  const inFlight = useRef(false)
  const lifetime = useRef(0)
  useEffect(() => { const ticket = ++lifetime.current; return () => { lifetime.current = ticket + 1 } }, [])
  function switchMode(next: Mode) {
    if (inFlight.current) return
    if (next === 'signin' && mode === 'verifyPending') setIdentifier(registeredWithEmail ? email : username)
    if (next === 'requestReset' && identifier.includes('@')) setEmail(identifier.trim())
    setMode(next); setNotice(''); setError(''); setPassword(''); form.current?.reset()
  }
  function begin() { if (inFlight.current) return false; inFlight.current = true; setBusy(true); setError(''); setNotice(''); return true }
  function finish() { inFlight.current = false; setBusy(false) }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!begin()) return
    const ticket = lifetime.current
    const current = () => ticket === lifetime.current
    const action = mode as Action
    const data = new FormData(event.currentTarget)
    try {
      const submittedPassword = String(data.get('password') ?? '')
      if (creating) {
        setPassword(submittedPassword)
        if (submittedPassword !== data.get('confirmPassword')) throw new Error('Passwords do not match.')
        if (!isCreationPasswordValid(submittedPassword)) throw new Error(PASSWORD_POLICY_ERROR)
      }
      if (mode === 'signin') {
        await localApi.auth('sign-in/identity', { identifier: identifier.trim(), password: data.get('password') })
        if (!current()) return
        const account = await localApi.me()
        if (!current()) return
        if (!account) throw new Error('Sign-in was not confirmed by the server. Check your session and try again.')
        await onAuthenticated(account)
      } else if (mode === 'signup') {
        const withEmail = registrationMethod !== 'username'
        await localApi.auth('sign-up/identity', { name: data.get('name'), ...(registrationMethod !== 'email' ? { username: username.trim() } : {}), ...(withEmail ? { email: email.trim() } : {}), password: data.get('password'), callbackURL: accountCallback('/?verified=1', returnTo) })
        if (!current()) return
        setRegisteredWithEmail(withEmail)
        setMode('verifyPending')
        setPassword('')
        setNotice(withEmail ? `Request accepted. If a new account was created, check ${inbox} and verify your email before signing in. If you already have an account, sign in or request another verification message. No session has started.` : 'Request accepted. If a new account was created, sign in with your username and password. If you already have an account, use its existing login information. No session has started.')
      } else if (mode === 'requestReset') {
        await localApi.auth('request-password-reset', { email, redirectTo: accountCallback('/reset-password', returnTo) })
        if (!current()) return
        setNotice(`Request accepted. If this address has an account, check ${inbox} for a recovery link.${deliveryNote}`)
      } else if (mode === 'reset') {
        await localApi.auth('reset-password', { token: resetToken, newPassword: submittedPassword })
        if (!current()) return
        setMode('signin')
        setPassword('')
        setNotice('Password updated by the server. Existing sessions were revoked; sign in with your new password.')
        form.current?.reset()
        await onResetComplete?.()
      }
    } catch (failure) { if (current()) setError(actionError(failure, action)) }
    finally { if (current()) finish() }
  }
  async function resend() {
    if (inFlight.current) return
    const address = (mode === 'signin' ? identifier : email).trim()
    if (!address.includes('@')) { setError('Enter your email address to request verification. A username alone cannot receive email.'); return }
    if (!begin()) return
    const ticket = lifetime.current
    try {
      await localApi.auth('send-verification-email', { email: address, callbackURL: accountCallback('/?verified=1', returnTo) })
      if (ticket !== lifetime.current) return
      setNotice(`Request accepted. If verification is still needed, check ${inbox}.${deliveryNote}`)
    } catch (failure) { if (ticket === lifetime.current) setError(actionError(failure, 'resend')) }
    finally { if (ticket === lifetime.current) finish() }
  }
  return <main className="account-page">
    <SiteHeader active="signin" />
    <div className="account-access-layout">
    <section className="account-story"><PaperArch /><p className="eyebrow">A SMALL STAGE. A WORLD IN MOTION.</p><h1>Wander further. <br/>Unfold your world.</h1><p>Follow the light on your phone. Bring a little of that wonder back to a page of your own.</p><span className="account-story-caption">PLAY ON MOBILE <span aria-hidden="true">·</span> CREATE ON THE WEB</span></section>
    <section className="account-form-panel" aria-label="Account access" aria-busy={busy}><h2 data-page-focus tabIndex={-1}>{({ signin: 'Sign in', signup: 'Create account', verifyPending: registeredWithEmail ? (import.meta.env.PROD ? 'Check your email inbox.' : 'Check your local inbox.') : 'Ready to sign in.', requestReset: 'Recover your password', reset: 'Set a new password' })[mode]}</h2><p>{mode === 'signup' ? 'Choose how you want to sign in.' : mode === 'signin' ? 'Open your saved stages with your username or email.' : mode === 'verifyPending' ? registeredWithEmail ? 'Verify your email, then sign in to your workshop.' : 'Use your username and password to open your workshop.' : 'Password recovery is available only for accounts with an email address.'}</p>
      {mode !== 'verifyPending' && <form ref={form} onSubmit={event => { void submit(event) }}><fieldset disabled={busy}>
        {mode === 'signup' && <div className="registration-method" role="group" aria-label="Registration method">{([['username', 'Username'], ['email', 'Email'], ['both', 'Username + email']] as const).map(([value, label]) => <label key={value}><input type="radio" name="registrationMethod" value={value} checked={registrationMethod === value} onChange={() => { setRegistrationMethod(value); setError('') }} />{label}</label>)}</div>}
        {mode === 'signup' && <label>Your name<input name="name" autoComplete="name" maxLength={80} required /></label>}
        {mode === 'signup' && registrationMethod !== 'email' && <><label>Username<input name="username" autoComplete="username" required minLength={3} maxLength={30} pattern={'[A-Za-z0-9][A-Za-z0-9_.\\-]{2,29}'} aria-describedby={usernameRequirementsId} value={username} onChange={event => setUsername(event.target.value)} /></label><p className="input-guidance" id={usernameRequirementsId}>3–30 letters, numbers, dots, hyphens or underscores. Start with a letter or number.</p></>}
        {mode === 'signin' && <label>Username or email<input key="identifier" name="identifier" autoComplete="username" required maxLength={320} value={identifier} onChange={event => setIdentifier(event.target.value)} /></label>}
        {(mode === 'requestReset' || (mode === 'signup' && registrationMethod !== 'username')) && <label>Email address<input key="email" name="email" type="email" autoComplete="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} /></label>}
        {mode === 'signup' && <p className="registration-guidance">{registrationMethod === 'username' ? 'Add an email in Account settings later to enable password recovery.' : 'Verify this email before your first sign-in. Recovery links are sent to your verified email.'}</p>}
        {mode !== 'requestReset' && <PasswordField key={`${mode}-password`} name="password" label="Password" creating={creating}
          describedBy={creating ? `${requirementsId} ${specialCharactersId}` : undefined}
          onInput={event => setPassword(event.currentTarget.value)} />}
        {creating && <>
          <div className="password-requirements"><p>Password requirements</p>
            <ul id={requirementsId} aria-label="Password requirements" aria-live="polite" aria-atomic="true">
              {checkPasswordRequirements(password).map(requirement => <li key={requirement.id} className={requirement.met ? 'is-met' : undefined}>
                <span aria-hidden="true">{requirement.met ? '✓' : '○'}</span> <span className="password-rule-state">{requirement.met ? 'Met: ' : 'Needed: '}</span>{requirement.label}
              </li>)}
            </ul><p id={specialCharactersId}>Special characters are allowed.</p>
          </div>
          <PasswordField key={`${mode}-confirm`} name="confirmPassword" label="Confirm password" creating
            invalid={error === 'Passwords do not match.'} describedBy={error === 'Passwords do not match.' ? errorId : undefined} />
        </>}
        <button className="primary-button auth-submit" type="submit">{busy ? ({ signin: 'Signing in…', signup: 'Creating account…', requestReset: 'Sending recovery link…', reset: 'Updating password…' })[mode] : ({ signin: 'Sign in', signup: 'Create account', requestReset: 'Send recovery link', reset: 'Update password' })[mode]}</button>
      </fieldset></form>}
      {error && <p id={errorId} role="alert" className="account-error">{error}</p>}{notice && <p role="status" className="account-notice">{notice}</p>}
      <div className="auth-links">{mode !== 'signin' && <button disabled={busy} onClick={() => switchMode('signin')}>Back to sign in</button>}{mode === 'signin' && <><button disabled={busy} onClick={() => switchMode('signup')}>Create an account</button><button disabled={busy} onClick={() => switchMode('requestReset')}>Forgot password?</button></>}{(mode === 'signin' || (mode === 'verifyPending' && registeredWithEmail)) && <button disabled={busy} onClick={() => { void resend() }}>Resend verification</button>}{mode === 'reset' && <button disabled={busy} onClick={() => switchMode('requestReset')}>Request a new recovery link</button>}</div>
      {import.meta.env.PROD ? <p className="account-footnote">Use an email address you can access and a password unique to this workshop. Verification and recovery links expire within one hour. Check spam if a message is delayed.</p> : <><a className="mail-link" href="http://127.0.0.1:8025/" target="_blank" rel="noreferrer">Open local inbox ↗</a><p className="account-footnote">This inbox is for local development and testing. No external email is sent.<br/>Use a test address and a password unique to this workshop.</p></>}
    </section>
    </div>
  </main>
}
