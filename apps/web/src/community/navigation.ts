import { playtestId } from '@journalocracy/contracts'
import { matchRoutes } from 'react-router'

type Route = { kind: 'browse' | 'authoring' | 'reports' | 'moderation' | 'blocked' | 'forum' | 'post-new' | 'rankings' | 'content-moderation' | 'missing' } | { kind: 'author' | 'manage' | 'review' | 'post' | 'post-edit'; id: string } | { kind: 'stage'; id: string; number?: number }

export const communityRoutes = [
  { path: '/community', handle: 'browse' },
  { path: '/community/authoring', handle: 'authoring' },
  { path: '/community/reports', handle: 'reports' },
  { path: '/community/moderation', handle: 'moderation' },
  { path: '/community/moderation/content', handle: 'content-moderation' },
  { path: '/community/blocked', handle: 'blocked' },
  { path: '/community/forum', handle: 'forum' },
  { path: '/community/forum/new', handle: 'post-new' },
  { path: '/community/forum/posts/:id', handle: 'post' },
  { path: '/community/forum/posts/:id/edit', handle: 'post-edit' },
  { path: '/community/rankings', handle: 'rankings' },
  { path: '/community/authors/:id', handle: 'author' },
  { path: '/community/manage/:id', handle: 'manage' },
  { path: '/community/review/:id', handle: 'review' },
  { path: '/community/stages/:id', handle: 'stage' },
  { path: '/community/stages/:id/versions/:number', handle: 'stage' },
  { path: '/community/*', handle: 'missing' },
].map(route => ({ ...route, caseSensitive: true }))

export function communityRoute(pathname: string): Route {
  const match = matchRoutes(communityRoutes, pathname)?.[0]
  if (!match) return { kind: 'missing' }
  const kind = match.route.handle as Route['kind']
  if (kind !== 'author' && kind !== 'manage' && kind !== 'review' && kind !== 'stage' && kind !== 'post' && kind !== 'post-edit') return { kind }
  try {
    const id = playtestId(match.params.id)
    if (kind !== 'stage' || match.params.number === undefined) return { kind, id }
    if (/^[1-9][0-9]{0,2}$/.test(match.params.number) && Number(match.params.number) <= 200) return { kind, id, number: Number(match.params.number) }
  } catch { /* A malformed URL never becomes an API path or redirect. */ }
  return { kind: 'missing' }
}
