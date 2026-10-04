import type { WebAvailability } from './web-availability'

export function WebUnavailableNotice({ availability, onBack }: { availability: WebAvailability; onBack?: () => void }) {
  return <main className="opening-workshop"><h1 data-page-focus tabIndex={-1}>Map unavailable on Web</h1><p role="status">{availability.message}</p><p>The original map and its saved versions are preserved.</p>{onBack && <button onClick={onBack}>My stages</button>}</main>
}
