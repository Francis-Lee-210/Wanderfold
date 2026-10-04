import { Link } from 'react-router'
import type { Account } from '../projects/api'
import { Brand } from './Brand'
import { useCommunitySignIn } from '../community/signin-return'
import './site-header.css'

type Section = 'stages' | 'community' | 'learn' | 'account' | 'signin'
type SecondarySection = 'authoring' | 'reports' | 'moderation' | 'forum' | 'rankings' | 'content-moderation'

/** Shared page navigation. Identity is supplied by the owning route. */
export function SiteHeader({ active, account, secondaryActive, onSignOut, signingOut = false, disabled = false }: {
  active: Section
  account?: Account | null
  secondaryActive?: SecondarySection
  onSignOut?: () => void
  signingOut?: boolean
  disabled?: boolean
}) {
  const signIn = useCommunitySignIn()
  return <header className="site-header">
    <div className="site-header-main">
      <Link to="/" className="site-wordmark" aria-label="Wanderfold · Workshop"><Brand /></Link>
      <nav aria-label="Main navigation" className="site-primary-nav">
        <Link to="/" aria-current={active === 'stages' ? 'page' : undefined}>My stages</Link>
        <Link to="/community" aria-current={active === 'community' ? 'page' : undefined}>Community</Link>
        <Link to="/learn" aria-current={active === 'learn' ? 'page' : undefined}>Learn</Link>
        {account ? <Link to="/account" aria-current={active === 'account' ? 'page' : undefined}>Account settings</Link> : <Link to={signIn} aria-current={active === 'signin' ? 'page' : undefined}>Sign in</Link>}
      </nav>
      {account && <div className="site-account"><span>{account.name}</span><small>{account.role === 'admin' ? 'Administrator' : 'Author'}</small>{onSignOut && <button type="button" disabled={disabled || signingOut} onClick={onSignOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>}</div>}
    </div>
    {active === 'community' && <nav aria-label="Community navigation" className="site-secondary-nav">
      <Link to="/community" aria-current={secondaryActive === undefined ? 'page' : undefined}>Published stages</Link>
      <Link to="/community/forum" aria-current={secondaryActive === 'forum' ? 'page' : undefined}>Game forum</Link>
      <Link to="/community/rankings" aria-current={secondaryActive === 'rankings' ? 'page' : undefined}>Map rankings</Link>
    </nav>}
    {account && <nav aria-label="Author navigation" className="site-secondary-nav">
      <Link to="/community/authoring" aria-current={secondaryActive === 'authoring' ? 'page' : undefined}>Author’s desk</Link>
      <Link to="/community/reports" aria-current={secondaryActive === 'reports' ? 'page' : undefined}>Your reports</Link>
      {account.role === 'admin' && <Link to="/community/moderation" aria-current={secondaryActive === 'moderation' ? 'page' : undefined}>Review table</Link>}
      {account.role === 'admin' && <Link to="/community/moderation/content" aria-current={secondaryActive === 'content-moderation' ? 'page' : undefined}>Content reports</Link>}
    </nav>}
  </header>
}
