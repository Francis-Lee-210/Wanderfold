import { Outlet, ScrollRestoration } from 'react-router'

export function RouteLayout() {
  return <><Outlet /><ScrollRestoration /></>
}
