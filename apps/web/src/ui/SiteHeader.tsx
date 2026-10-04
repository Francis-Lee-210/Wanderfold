import { Link } from 'react-router'
import type { Account } from '../projects/api'
import { AvatarName } from './Avatar'
import { Brand } from './Brand'
import { useCommunitySignIn } from '../community/signin-return'
import './site-header.css'

type Section = 'home' | 'stages' | 'community' | 'learn' | 'account' | 'signin'
type SecondarySection = 'authoring' | 'reports' | 'moderation' | 'forum' | 'rankings' | 'content-moderation'

/** Navigation uses the account confirmed by its owning route. */
export function SiteHeader({ active, account, secondaryActive, onSignOut, signingOut = false, disabled = false }: {
  active: Section
  account?: Account | null
  secondaryActive?: SecondarySection
  onSignOut?: () => void
  signingOut?: boolean
  disabled?: boolean
}) {
  const signIn = useCommunitySignIn()
  const authoring = secondaryActive === 'authoring'
  const moderation = secondaryActive === 'moderation' || secondaryActive === 'content-moderation'
  return <header className="site-header">
    <div className="site-header-main">
      <Link to="/" className="site-wordmark" aria-label="Wanderfold · Workshop"><Brand /></Link>
      <nav aria-label="Main navigation" className="site-primary-nav">
        {account && <Link to="/" aria-current={active === 'home' ? 'page' : undefined}>Home</Link>}
        <Link to="/projects" aria-current={active === 'stages' ? 'page' : undefined}>My stages</Link>
        <Link to="/community" aria-current={active === 'community' && !authoring && !moderation ? 'page' : undefined}>Community</Link>
        {account && <Link to="/community/authoring" aria-current={authoring ? 'page' : undefined}>Author’s desk</Link>}
        <Link to="/learn" aria-current={active === 'learn' ? 'page' : undefined}>Learn</Link>
        {account ? <Link to="/account" aria-current={active === 'account' ? 'page' : undefined}>Account settings</Link> : <Link to={signIn} aria-current={active === 'signin' ? 'page' : undefined}>Sign in</Link>}
        {account?.role === 'admin' && <Link to="/community/moderation" aria-current={moderation ? 'page' : undefined}>Review table</Link>}
      </nav>
      {account && <div className="site-account"><AvatarName name={account.name} avatarId={account.avatarId} size={32} /><small>{account.role === 'admin' ? 'Administrator' : 'Author'}</small>{onSignOut && <button type="button" disabled={disabled || signingOut} onClick={onSignOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>}</div>}
    </div>
    {active === 'community' && <nav aria-label="Community navigation" className="site-secondary-nav">
      <Link to="/community" aria-current={secondaryActive === undefined ? 'page' : undefined}><span className="nav-index" aria-hidden="true">01</span>Published stages</Link>
      <Link to="/community/forum" aria-current={secondaryActive === 'forum' ? 'page' : undefined}><span className="nav-index" aria-hidden="true">02</span>Game forum</Link>
      <Link to="/community/rankings" aria-current={secondaryActive === 'rankings' ? 'page' : undefined}><span className="nav-index" aria-hidden="true">03</span>Map rankings</Link>
      {account && <Link to="/community/reports" aria-current={secondaryActive === 'reports' ? 'page' : undefined}><span className="nav-index" aria-hidden="true">04</span>Your reports</Link>}
      {account?.role === 'admin' && moderation && <Link to="/community/moderation/content" aria-current={secondaryActive === 'content-moderation' ? 'page' : undefined}>Content reports</Link>}
    </nav>}
  </header>
}
