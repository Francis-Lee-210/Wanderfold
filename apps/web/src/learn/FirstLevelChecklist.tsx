import { useState } from 'react'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { firstLevelProgress, isBlankFirstLevel } from './first-level-progress'
import type { FirstLevelAction, FirstLevelPlaytestEvidence, FirstLevelSaveState } from './first-level-progress'
import './first-level.css'

const STEPS: readonly { id: FirstLevelAction; label: string; action: string; hint: string }[] = [
  { id: 'ground', label: 'Paint ground', action: 'Choose Earth brush', hint: 'Drag a line of Earth near the bottom of the map. Keep space above it for the traveller.' },
  { id: 'start', label: 'Place traveller start', action: 'Choose traveller start', hint: 'Click one empty cell just above the ground. This is where the traveller begins.' },
  { id: 'exit', label: 'Place exit light', action: 'Choose exit light', hint: 'Click an empty cell above the ground farther along your route.' },
  { id: 'playtest', label: 'Try the route', action: 'Play this draft', hint: 'Use A / D or arrow keys to move and Space to jump. Reach the exit, then return to the editor.' },
  { id: 'save', label: 'Save draft', action: 'Save this draft', hint: 'Choose Save this draft to keep this version in your account. You can save at any stage.' },
]

export interface FirstLevelChecklistProps {
  document: LevelDocumentV2
  revision: number
  playtest?: FirstLevelPlaytestEvidence | null
  save?: FirstLevelSaveState
  onAction: (action: FirstLevelAction) => void
  onOpen: (id: string) => void
  onInsertExample?: () => void
}

/** Document guidance: opening a preview or writing local recovery never implies completion. */
export function FirstLevelChecklist({ document, revision, playtest, save, onAction, onOpen, onInsertExample }: FirstLevelChecklistProps) {
  const [visible, setVisible] = useState(() => isBlankFirstLevel(document))
  const progress = firstLevelProgress(document, revision, playtest, save)
  const next = STEPS.find(step => step.id === progress.next)
  function status(action: FirstLevelAction): string {
    if (action === 'playtest') return progress.done.playtest ? 'Exit reached in this document' : progress.playtestOutdated ? 'Map changed · try this version' : progress.previewLoaded ? 'Preview loaded · exit not reached yet' : 'Route not tested yet'
    if (action === 'save') {
      if (!save) return 'Browser copy only · account save unavailable'
      if (save.sessionValid === false) return 'Account session needs checking'
      if (save.kind === 'saving') return 'Waiting for the server'
      if (save.kind === 'conflict') return 'Check account access or resolve the save conflict'
      if (save.kind === 'error') return 'Save failed · current draft is not confirmed'
      return progress.done.save ? `Current draft saved · revision ${save.revision}` : 'Current edits are not saved to your account'
    }
    return progress.done[action] ? 'Found in this map' : 'Still to add'
  }
  if (!visible) return <button type="button" className="first-level-toggle" onClick={() => setVisible(true)}>Create your first level · {progress.complete} of 5 steps</button>
  return <section className="first-level" aria-label="Create your first level checklist">
    <header className="first-level-heading"><div><p className="first-level-eyebrow">YOUR FIRST ROUTE · {progress.complete} OF 5 STEPS</p><h2>Create your first level</h2></div><button type="button" aria-label="Dismiss first level checklist" onClick={() => setVisible(false)}>×</button></header>
    <p className="first-level-next" role="status">{next ? <>Next: <strong>{next.label}</strong>. {next.hint}</> : 'Your current map has ground, a start and an exit, a completed desktop route and a confirmed account save.'}</p>
    <ol className="first-level-steps">{STEPS.map((step, index) => <li key={step.id} data-complete={progress.done[step.id]} aria-current={progress.next === step.id ? 'step' : undefined}>
      <span className="first-level-number" aria-hidden="true">{progress.done[step.id] ? '✓' : index + 1}</span>
      <div><h3>{step.label}</h3><p>{status(step.id)}</p><button type="button" disabled={step.id === 'save' && (!save || save.kind === 'saving' || save.kind === 'conflict' || save.sessionValid === false)} onClick={() => onAction(step.id)}>{step.action}</button></div>
    </li>)}</ol>
    <footer className="first-level-footer"><p>Map checks find ingredients; playing checks the route. Browser recovery and JSON export are separate from an account save.</p><button type="button" onClick={() => onOpen('first-level')}>Read the full first-level guide</button></footer>
    {onInsertExample && <details className="first-level-example"><summary>Then try one mechanism: Tilt rail</summary><p>Open a small practice map with safe ground, a Tilt rail, its horizontal track and a gold Marked shore. This replaces the current canvas as one edit; Undo returns to your map.</p><ol><li>The traveller begins in the gold Marked shore at columns 4–7. Stay there to control the rail.</li><li>In Play here, hold Tilt right to move the platform from column 10 toward column 20. Release to stop; hold Tilt left to bring it back.</li><li>The example uses Left/right tilt, a horizontal track at row 16 and Maximum speed 96 px/s. Select the rail to inspect these settings.</li><li>Walk right and jump over the platform to reach the exit. The solid floor keeps practice safe. Equivalent desktop input does not test a phone sensor.</li></ol><button type="button" onClick={onInsertExample}>Open Tilt rail example · undoable</button></details>}
  </section>
}
