import { useState } from 'react'
import { parseLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'

import PlaytestDialog from './PlaytestDialog'

/** Only integration point: read a fresh document after committing focused inputs. */
export function DesktopPlaytest({ readDocument }: { readDocument: () => LevelDocumentV2 }) {
  const [document, setDocument] = useState<LevelDocumentV2 | null>(null)
  const [error, setError] = useState('')
  function open() {
    try {
      const snapshot = parseLevelV2(JSON.parse(JSON.stringify(readDocument())), 'playable')
      setError(''); setDocument(snapshot)
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Add a traveller start and exit before playing.') }
  }
  return <>
    <button className="primary-button" onClick={open}>Play here</button>
    {error && <span role="alert" className="desktop-playtest-launch-error">{error}<button aria-label="Dismiss playtest error" onClick={() => setError('')}>×</button></span>}
    {document && <PlaytestDialog document={document} onClose={() => setDocument(null)} />}
  </>
}
