import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { checkPasswordRequirements, isCreationPasswordValid, PASSWORD_POLICY_ERROR } from '@journalocracy/contracts'
import { errorMessage, localApi, RequestError } from '../projects/api'
import type { Account } from '../projects/api'
import { SiteHeader } from '../ui/SiteHeader'
import { PasswordField } from './PasswordField'

type Action = 'username' | 'email' | 'password'
const inbox = import.meta.env.PROD ? 'your email inbox (including spam)' : 'the local inbox'

function settingsError(failure: unknown): string {
  if (!(failure instanceof RequestError)) return errorMessage(failure)
  if (failure.status === 429) return failure.retryAt
    ? `Too many requests. Try again after ${new Date(failure.retryAt).toLocaleTimeString()}.`
    : 'Too many requests. Please try again later.'
  if (failure.code === 'INVALID_PASSWORD_POLICY') return PASSWORD_POLICY_ERROR
  if (failure.code === 'SESSION_CHANGED' || failure.code === 'UNAUTHENTICATED') return 'Your account session changed. Sign in again before changing your login information.'
  if (failure.status === 0) return `Connection lost. Check your account information or ${inbox} before trying again.`
  return errorMessage(failure)
}

export function AccountSettings({ account, accessAvailable, onChanged, onSignOut, emailLinkReturned = false }: {
  account: Account
  accessAvailable: boolean
  onChanged: () => Promise<void>
  onSignOut: () => Promise<void>
  emailLinkReturned?: boolean
}) {
  const [api] = useState(() => localApi.forAccount(account.id))
  const [busy, setBusy] = useState<Action | 'signout' | null>(null)
  const [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [errorAction, setErrorAction] = useState<Action | 'signout' | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [passwordGeneration, setPasswordGeneration] = useState(0)
  const requirementsId = useId(), specialCharactersId = useId(), errorId = useId()
  const usernameRequirementsId = useId()
  const mounted = useRef(true), allowed = useRef(accessAvailable), lifetime = useRef(0)
  const inFlight = useRef(false)
  useLayoutEffect(() => {
    allowed.current = accessAvailable
    if (!accessAvailable) lifetime.current++
  }, [accessAvailable])
  useEffect(() => {
    mounted.current = true
    const invalidate = () => { mounted.current = false; lifetime.current++ }
    return invalidate
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>, action: Action) {
    event.preventDefault()
    if (inFlight.current || !allowed.current) return
    const form = event.currentTarget, data = new FormData(form), ticket = lifetime.current
    inFlight.current = true; setBusy(action); setErrorAction(action); setError(''); setNotice('')
    try {
      const currentPassword = String(data.get('currentPassword') ?? '')
      let body: Record<string, unknown>
      if (action === 'password') {
        const password = String(data.get('newPassword') ?? '')
        setNewPassword(password)
        if (password !== data.get('confirmPassword')) throw new Error('Passwords do not match.')
        if (!isCreationPasswordValid(password)) throw new Error(PASSWORD_POLICY_ERROR)
        body = { currentPassword, newPassword: password }
      } else body = { currentPassword, [action]: String(data.get(action) ?? '').trim() }
      await api.auth(`account/${action}`, body)
      if (!mounted.current || !allowed.current || ticket !== lifetime.current) return
      form.reset()
      if (action === 'password') { setNewPassword(''); setPasswordGeneration(value => value + 1) }
      await onChanged()
      if (!mounted.current || !allowed.current || ticket !== lifetime.current) return
      setNotice(action === 'username' ? 'Username updated. Use it or your verified email to sign in. Other sessions were signed out.' : action === 'email' ? `Email change requested. Open ${inbox} and follow the new address’s verification link within one hour. Your current login information stays active until confirmation; afterward, sign in again.` : 'Password updated. Other sessions were signed out. Use the new password next time you sign in.')
    } catch (failure) {
      if (mounted.current && allowed.current && ticket === lifetime.current) setError(settingsError(failure))
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(null)
    }
  }

  async function signOut() {
    if (inFlight.current || !allowed.current) return
    inFlight.current = true; setBusy('signout'); setErrorAction('signout'); setError(''); setNotice('')
    try { await onSignOut() } catch (failure) { if (mounted.current && allowed.current) setError(settingsError(failure)) }
    finally { inFlight.current = false; if (mounted.current) setBusy(null) }
  }

  return <main className="account-settings-page" hidden={!accessAvailable} inert={!accessAvailable} aria-busy={busy !== null}>
    <SiteHeader active="account" account={account} disabled={busy !== null || !accessAvailable} signingOut={busy === 'signout'} onSignOut={() => { void signOut() }} />
    <section className="account-settings-intro"><h1 data-page-focus tabIndex={-1}>Account settings</h1><p>Add or update the information you use to sign in. Your stages stay with the same account.</p></section>
    {emailLinkReturned && <p className="account-notice" role="status">Email confirmation link returned. The account details below show the server’s current verification status.</p>}
    <section className="account-identity-summary" aria-label="Current login information"><h2>Current login information</h2><dl><div><dt>Username</dt><dd>{account.username || 'Not added'}</dd></div><div><dt>Email</dt><dd>{account.email || 'Not added'}{account.email && <span className="email-verification-state">{account.emailVerified ? 'Verified email' : 'Verification pending'}</span>}</dd></div></dl><p>{account.email && account.emailVerified ? 'Password recovery is available through your verified email.' : 'Password recovery needs a verified email. You can add one below.'}</p>{account.pendingEmail && <p className="pending-email" role="status">Waiting for verification: <strong>{account.pendingEmail}</strong>. The link lasts one hour. Submit the email form again to send a new link.</p>}</section>
    {error && errorAction === 'signout' && <p id={errorId} role="alert" className="account-error">{error}</p>}{notice && <p role="status" className="account-notice">{notice}</p>}
    <div className="account-settings-grid">
      <section className="account-settings-card"><h2>{account.username ? 'Change username' : 'Add a username'}</h2><p>Sign in with this username or your verified email.</p><form aria-label="Update username" onSubmit={event => { void submit(event, 'username') }}><fieldset disabled={busy !== null || !accessAvailable}><label>Username<input key={account.username ?? 'none'} name="username" autoComplete="username" required minLength={3} maxLength={30} pattern={'[A-Za-z0-9][A-Za-z0-9_.\\-]{2,29}'} aria-describedby={usernameRequirementsId} defaultValue={account.username ?? ''} /></label><p className="input-guidance" id={usernameRequirementsId}>3–30 letters, numbers, dots, hyphens or underscores. Start with a letter or number.</p><PasswordField name="currentPassword" label="Current password" creating={false} /><button className="primary-button" type="submit">{busy === 'username' ? 'Saving username…' : 'Save username'}</button></fieldset>{error && errorAction === 'username' && <p id={errorId} role="alert" className="account-error">{error}</p>}</form></section>
      <section className="account-settings-card"><h2>{account.email ? 'Change email' : 'Add an email'}</h2><p>Verify the new address before it becomes your login and recovery email. Your current address stays active until then.</p><form aria-label="Update email" onSubmit={event => { void submit(event, 'email') }}><fieldset disabled={busy !== null || !accessAvailable}><label>New email address<input key={account.pendingEmail ?? 'none'} name="email" type="email" autoComplete="email" required maxLength={320} defaultValue={account.pendingEmail ?? ''} /></label><PasswordField name="currentPassword" label="Current password" creating={false} /><button className="primary-button" type="submit">{busy === 'email' ? 'Sending verification link…' : 'Send verification link'}</button></fieldset>{error && errorAction === 'email' && <p id={errorId} role="alert" className="account-error">{error}</p>}</form></section>
      <section className="account-settings-card account-settings-password"><h2>Change password</h2><p>Confirm your current password to choose a new one.</p><form aria-label="Update password" key={passwordGeneration} onSubmit={event => { void submit(event, 'password') }}><fieldset disabled={busy !== null || !accessAvailable}><PasswordField name="currentPassword" label="Current password" creating={false} /><PasswordField name="newPassword" label="New password" creating describedBy={`${requirementsId} ${specialCharactersId}`} onInput={event => setNewPassword(event.currentTarget.value)} /><div className="password-requirements"><p>Password requirements</p><ul id={requirementsId} aria-label="Password requirements" aria-live="polite" aria-atomic="true">{checkPasswordRequirements(newPassword).map(requirement => <li key={requirement.id} className={requirement.met ? 'is-met' : undefined}><span aria-hidden="true">{requirement.met ? '✓' : '○'}</span><span className="password-rule-state">{requirement.met ? 'Met: ' : 'Needed: '}</span>{requirement.label}</li>)}</ul><p id={specialCharactersId}>Special characters are allowed.</p></div><PasswordField name="confirmPassword" label="Confirm password" creating invalid={errorAction === 'password' && error === 'Passwords do not match.'} describedBy={error === 'Passwords do not match.' ? errorId : undefined} /><button className="primary-button" type="submit">{busy === 'password' ? 'Updating password…' : 'Update password'}</button></fieldset>{error && errorAction === 'password' && <p id={errorId} role="alert" className="account-error">{error}</p>}</form></section>
    </div>
    <footer className="library-footer">Login information is private to this account.{!import.meta.env.PROD && <a href="http://127.0.0.1:8025/" target="_blank" rel="noreferrer">Local inbox ↗</a>}</footer>
  </main>
}
