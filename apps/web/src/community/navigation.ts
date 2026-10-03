import { playtestId } from '@journalocracy/contracts'

type Route = { kind: 'browse' | 'authoring' | 'reports' | 'moderation' | 'blocked' | 'forum' | 'post-new' | 'rankings' | 'content-moderation' | 'missing' } | { kind: 'author' | 'manage' | 'review' | 'post' | 'post-edit'; id: string } | { kind: 'stage'; id: string; number?: number }
export function communityRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean)
  if (parts[0] !== 'community') return { kind: 'missing' }
  if (parts.length === 1) return { kind: 'browse' }
  if (parts.length === 2 && ['authoring', 'reports', 'moderation', 'blocked'].includes(parts[1])) return { kind: parts[1] as 'authoring' | 'reports' | 'moderation' | 'blocked' }
  if (parts.length === 2 && ['forum', 'rankings'].includes(parts[1])) return { kind: parts[1] as 'forum' | 'rankings' }
  if (parts.length === 3 && parts[1] === 'forum' && parts[2] === 'new') return { kind: 'post-new' }
  if (parts.length === 3 && parts[1] === 'moderation' && parts[2] === 'content') return { kind: 'content-moderation' }
  try {
    if (parts[1] === 'forum' && parts[2] === 'posts' && parts.length === 4) return { kind: 'post', id: playtestId(parts[3]) }
    if (parts[1] === 'forum' && parts[2] === 'posts' && parts.length === 5 && parts[4] === 'edit') return { kind: 'post-edit', id: playtestId(parts[3]) }
    const id = playtestId(parts[2])
    if (parts.length === 3 && ['authors', 'manage', 'review'].includes(parts[1])) return { kind: parts[1] === 'authors' ? 'author' : parts[1] as 'manage' | 'review', id }
    if (parts[1] === 'stages' && parts.length === 3) return { kind: 'stage', id }
    if (parts[1] === 'stages' && parts[3] === 'versions' && parts.length === 5 && /^[1-9][0-9]{0,2}$/.test(parts[4]) && Number(parts[4]) <= 200) return { kind: 'stage', id, number: Number(parts[4]) }
  } catch { /* A malformed URL never becomes an API path or redirect. */ }
  return { kind: 'missing' }
}
