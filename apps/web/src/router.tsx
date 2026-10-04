import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import WorkshopApp from './App'
import { CommunityEntry } from './community/CommunityEntry'
import { communityRoutes } from './community/navigation'
import { LearnPage } from './learn/LearnPage'
import { RouteLayout } from './RouteLayout'

export const appRoutes: RouteObject[] = [{ element: <RouteLayout />, children: [
  { path: '/learn', caseSensitive: true, element: <LearnPage /> },
  ...communityRoutes.map(route => ({ ...route, element: <CommunityEntry /> })),
  // Keep the historical Workshop fallback for unknown and malformed project URLs.
  ...['/', '/projects', '/account', '/reset-password', '/projects/:id', '*'].map(path => ({ path, caseSensitive: true, element: <WorkshopApp /> })),
] }]

export function createAppRouter() { return createBrowserRouter(appRoutes) }
