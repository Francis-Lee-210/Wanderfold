import { useState } from 'react'
import type { Ref, RefObject } from 'react'
import { parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { assertWebAvailable } from '../editor/web-availability'

import PlaytestDialog from './PlaytestDialog'

export interface DesktopPlaytestProgress {
  readonly document: LevelDocumentV2
  readonly revision: number
  readonly status: 'loaded' | 'completed'
}

/** Only integration point: read a fresh document after committing focused inputs. */
export function DesktopPlaytest({ readDocument, readRevision, buttonRef, onProgress, sourceLabel = 'Current draft', launcherLabel = 'Play here', onLaunch, returnFocusRef, readFocusedEntityId }: {
  readDocument: () => LevelDocumentV2
  sourceLabel?: string
  readRevision?: () => number
  buttonRef?: Ref<HTMLButtonElement>
  onProgress?: (event: DesktopPlaytestProgress) => void
  launcherLabel?: string
  onLaunch?: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
  readFocusedEntityId?: () => string | null
}) {
  const [document, setDocument] = useState<{ runtime: LevelDocumentV2; source: LevelDocumentV2; revision: number; focusedEntityId: string | null } | null>(null)
  const [error, setError] = useState('')
  function open() {
    if (document) return
    try {
      const source = readDocument()
      assertWebAvailable(source)
      const revision = readRevision?.() ?? 0
      const snapshot = parseLevelV2(JSON.parse(JSON.stringify(source)), 'playable')
      const selected = readFocusedEntityId?.() ?? null
      const focusedEntityId = snapshot.entities.some(entity => entity.id === selected && entity.binding) ? selected : null
      setError(''); setDocument({ runtime: snapshot, source, revision, focusedEntityId }); onLaunch?.()
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Add a traveller start and exit before playing.') }
  }
  return <>
    <button ref={buttonRef} className="primary-button" onClick={event => { event.currentTarget.focus({ preventScroll: true }); open() }}>{launcherLabel}</button>
    {error && <span role="alert" className="desktop-playtest-launch-error">{error}<button aria-label="Dismiss playtest error" onClick={() => setError('')}>×</button></span>}
    {document && <PlaytestDialog document={document.runtime} sourceLabel={sourceLabel} initialFocusedEntityId={document.focusedEntityId} returnFocusRef={returnFocusRef} onClose={() => setDocument(null)} onProgress={status => onProgress?.({ document: document.source, revision: document.revision, status })} />}
  </>
}
