import type { DesktopSession } from '../desktop-playtest/session'

export function pauseForGuide(session: DesktopSession) {
  const state = session.getSnapshot()
  if (state.station) session.command({ type: 'cancel' })
  session.command({ type: 'pause', paused: true })
  // The shared engine pauses and releases input. Explicit disable also protects
  // adapters and makes equivalent input ownership clear at this UI boundary.
  for (const input of session.getSnapshot().inputs) if (input.enabled) session.command({ type: 'input', source: input.source, enabled: false })
  session.clearKeys()
}
