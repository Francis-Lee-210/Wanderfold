import { useState } from 'react'

const STEPS = [{ id: 'map-size', label: 'Choose your map size' }, { id: 'tools', label: 'Place start, terrain and exit' }, { id: 'playtest', label: 'Play the whole route' }, { id: 'save', label: 'Save or export a copy' }] as const
/** Optional self-check, not a claim of successful save, solvability or phone QA. */
export function FirstLevelChecklist({ onOpen }: { onOpen: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const [done, setDone] = useState<readonly string[]>([])
  if (!visible) return <button type="button" className="guide-checklist-toggle" onClick={() => setVisible(true)}>Create your first level · checklist</button>
  return <section className="guide-checklist" aria-label="Create your first level checklist"><header><h2>Create your first level</h2><button type="button" aria-label="Dismiss first level checklist" onClick={() => setVisible(false)}>×</button></header><p>Your optional checklist. Mark each step when you are ready.</p><ol>{STEPS.map(step => <li key={step.id}><label><input type="checkbox" checked={done.includes(step.id)} onChange={event => setDone(previous => event.target.checked ? [...previous, step.id] : previous.filter(id => id !== step.id))} />{step.label}</label><button type="button" onClick={() => onOpen(step.id)}>Guide</button></li>)}</ol></section>
}
