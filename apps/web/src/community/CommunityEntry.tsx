import { useLocation } from 'react-router'
import { CommunityApp } from './CommunityApp'

export function CommunityEntry() {
  const location = useLocation()
  // A different resource/query gets a fresh form and request lifetime, as it did
  // with document navigation. Old responses cannot populate the next page.
  return <CommunityApp key={location.pathname + location.search} />
}
