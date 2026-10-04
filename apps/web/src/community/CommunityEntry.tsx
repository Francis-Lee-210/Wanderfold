import { useLocation } from 'react-router'
import { CommunityApp } from './CommunityApp'
import { CommunityLeaveGuard } from './leave-guard'

export function CommunityEntry() {
  const location = useLocation()
  // A different resource/query gets a fresh form and request lifetime, as it did
  // with document navigation. Old responses cannot populate the next page.
  return <CommunityLeaveGuard><CommunityApp key={location.pathname + location.search} /></CommunityLeaveGuard>
}
