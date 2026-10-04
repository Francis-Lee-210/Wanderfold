export type AppView =
  | { type: 'home'; key: string }
  | { type: 'library'; key: string }
  | { type: 'account'; key: string }
  | { type: 'project'; id: string; record: import('./projects/api').ServerDraft | null; key: string }

const projectPath = /^\/projects\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/?$/i

export function appViewFromPath(pathname: string, key = 'default'): AppView {
  const match = projectPath.exec(pathname)
  if (match) return { type: 'project', id: match[1], record: null, key }
  if (pathname === '/account' || pathname === '/account/') return { type: 'account', key }
  if (pathname === '/') return { type: 'home', key }
  return { type: 'library', key }
}

export function appPathForView(view: AppView): string {
  return view.type === 'project' ? `/projects/${view.id}` : view.type === 'account' ? '/account' : view.type === 'home' ? '/' : '/projects'
}
