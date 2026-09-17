import { playtestId } from '@journalocracy/contracts'

type Route = { kind: 'browse' | 'authoring' | 'reports' | 'moderation' | 'blocked' | 'missing' } | { kind: 'author' | 'manage' | 'review'; id: string } | { kind: 'stage'; id: string; number?: number }
export function communityRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean)
  if (parts[0] !== 'community') return { kind: 'missing' }
  if (parts.length === 1) return { kind: 'browse' }
  if (parts.length === 2 && ['authoring', 'reports', 'moderation', 'blocked'].includes(parts[1])) return { kind: parts[1] as 'authoring' | 'reports' | 'moderation' | 'blocked' }
  try {
    const id = playtestId(parts[2])
    if (parts.length === 3 && ['authors', 'manage', 'review'].includes(parts[1])) return { kind: parts[1] === 'authors' ? 'author' : parts[1] as 'manage' | 'review', id }
    if (parts[1] === 'stages' && parts.length === 3) return { kind: 'stage', id }
    if (parts[1] === 'stages' && parts[3] === 'versions' && parts.length === 5 && /^[1-9][0-9]{0,2}$/.test(parts[4]) && Number(parts[4]) <= 200) return { kind: 'stage', id, number: Number(parts[4]) }
  } catch { /* A malformed URL never becomes an API path or redirect. */ }
  return { kind: 'missing' }
}
