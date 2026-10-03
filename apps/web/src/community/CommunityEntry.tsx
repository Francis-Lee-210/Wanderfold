import { Link, useLocation } from 'react-router'
import { CommunityApp } from './CommunityApp'

export function CommunityEntry() {
  const location = useLocation()
  // A different resource/query gets a fresh form and request lifetime, as it did
  // with document navigation. Old responses cannot populate the next page.
  return <><nav className="learn-public-entry" aria-label="Learning navigation"><Link to="/learn">Learn · editor, gameplay and mechanisms ↗</Link></nav><CommunityApp key={location.pathname + location.search} /></>
}
