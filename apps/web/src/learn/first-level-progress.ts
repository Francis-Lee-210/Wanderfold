import type { LevelDocumentV2 } from '@journalocracy/contracts'

export type FirstLevelAction = 'ground' | 'start' | 'exit' | 'playtest' | 'save'

/** Captured from the editor before cloning the document for the player. */
export interface FirstLevelPlaytestEvidence {
  readonly document: LevelDocumentV2
  readonly revision: number
  readonly status: 'loaded' | 'completed'
}

/** Supplied only by the active account draft's server acknowledgement tracker. */
export interface FirstLevelSaveState {
  readonly kind: 'ready' | 'saving' | 'conflict' | 'error'
  readonly dirty: boolean
  readonly revision: number
  readonly sessionValid?: boolean
}

export interface FirstLevelProgress {
  readonly done: Readonly<Record<FirstLevelAction, boolean>>
  readonly next: FirstLevelAction | null
  readonly previewLoaded: boolean
  readonly playtestOutdated: boolean
  readonly complete: number
}

const ORDER: readonly FirstLevelAction[] = ['ground', 'start', 'exit', 'playtest', 'save']

export function isBlankFirstLevel(document: LevelDocumentV2): boolean {
  return document.terrain.every(tile => tile === 'empty') && document.entities.length === 0 &&
    document.decorations.back.every(tile => tile === 'none') && document.decorations.front.every(tile => tile === 'none')
}

export function currentFirstLevelPlaytest(
  document: LevelDocumentV2,
  revision: number,
  evidence: FirstLevelPlaytestEvidence | null | undefined,
): boolean {
  return evidence?.document === document && evidence.revision === revision
}

/** Late player events cannot complete a newer edit, including an Undo to the same object. */
export function acceptFirstLevelPlaytest(
  document: LevelDocumentV2,
  revision: number,
  previous: FirstLevelPlaytestEvidence | null,
  event: FirstLevelPlaytestEvidence,
): FirstLevelPlaytestEvidence | null {
  if (!currentFirstLevelPlaytest(document, revision, event)) return previous
  if (currentFirstLevelPlaytest(document, revision, previous) && previous?.status === 'completed') return previous
  return event
}

export function firstLevelProgress(
  document: LevelDocumentV2,
  revision: number,
  playtest?: FirstLevelPlaytestEvidence | null,
  save?: FirstLevelSaveState,
): FirstLevelProgress {
  const currentPlaytest = currentFirstLevelPlaytest(document, revision, playtest)
  const done = {
    ground: document.terrain.some(tile => tile === 'solid' || tile === 'oneWay'),
    start: document.entities.filter(entity => entity.kind === 'playerSpawn').length === 1,
    exit: document.entities.filter(entity => entity.kind === 'goal').length === 1,
    playtest: currentPlaytest && playtest?.status === 'completed',
    save: save?.kind === 'ready' && !save.dirty && save.sessionValid !== false && Number.isSafeInteger(save.revision) && save.revision >= 0,
  }
  return {
    done,
    next: ORDER.find(action => !done[action]) ?? null,
    previewLoaded: currentPlaytest,
    playtestOutdated: Boolean(playtest && !currentPlaytest),
    complete: ORDER.filter(action => done[action]).length,
  }
}
