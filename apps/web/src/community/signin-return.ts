import { useLocation } from 'react-router'
import { communityRoute } from './navigation'

/** Only a known Community route on this origin can become a sign-in destination. */
export function communityReturnTo(value: string | null): string | null {
  if (!value || value !== value.trim() || [...value].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 || character === '\\')) return null
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin || url.username || url.password || communityRoute(url.pathname).kind === 'missing') return null
    return url.pathname + url.search + url.hash
  } catch { return null }
}

export function useCommunitySignIn(): string {
  const location = useLocation()
  const returnTo = communityReturnTo(location.pathname + location.search + location.hash)
  return returnTo ? `/?${new URLSearchParams({ returnTo })}` : '/'
}
