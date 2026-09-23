import { useRef, useState } from 'react'
import { COMPONENTS, componentDefaults, createLevelV2, parseLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { Workshop } from '../src/editor/Workshop'
import { BrowserDraft } from '../src/editor/view/browser-draft'
import { RecoveryStore } from '../src/editor/core/recovery'
import northGarden from '../../mobile/assets/levels/north-garden.v2.json'
import '../src/index.css'
import '../src/App.css'

// Development-only entry, deliberately absent from the production Vite inputs.
// All interactions use the real Workshop, DOM listeners and RAF-driven runtime.
// No runtime injection, synthetic clock, account access or persistent storage.
if (!import.meta.env.DEV) throw new Error('Browser checks require the Vite development server.')

const START_TITLE = 'Desktop keyboard check'
const FIRST_TITLE = 'Desktop keyboard check · unsaved title'
const SECOND_TITLE = 'Desktop keyboard check · revised draft'
const COMPASS_TITLE = 'North Garden · desktop browser check'

function entity(kind: ComponentKind, x: number, y: number): LevelEntity {
  const definition = COMPONENTS[kind]
  return { id: kind, kind, x, y, width: definition.width[2], height: definition.height[2], definitionVersion: definition.version, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}

function movementFixture(): LevelDocumentV2 {
  return parseLevelV2({
    ...createLevelV2(START_TITLE), dimensions: { width: 16, height: 12, tileSize: 32 },
    terrain: Array.from({ length: 192 }, (_, index) => index >= 160 ? 'solid' : 'empty'),
    decorations: { back: Array(192).fill('none'), front: Array(192).fill('none') },
    // A spike makes completion require a real jump as well as held movement.
    entities: [entity('playerSpawn', 2, 9), entity('spikeUp', 4, 9), entity('checkpoint', 10, 9), entity('goal', 14, 9)],
  }, 'playable')
}

function compassFixture(): LevelDocumentV2 {
  return parseLevelV2({
    ...northGarden, title: COMPASS_TITLE,
    // Keep the authored bridge, trackless shore, pit and compass parameters.
    // Start inside its real activation area; place the exit just beyond it.
    entities: northGarden.entities.map(item => item.kind === 'playerSpawn' ? { ...item, x: 5 } : item.kind === 'goal' ? { ...item, x: 18 } : item),
  }, 'playable')
}

function memoryDraft(level: LevelDocumentV2): BrowserDraft {
  const values = new Map<string, string>()
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } }
  return new BrowserDraft(new RecoveryStore(storage, 'browser-check', 'isolated'), async action => action(), { document: level, baseRevision: null, storagePrefix: 'swaybound:browser-check:isolated:' })
}

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
async function framesFor(milliseconds: number) {
  const deadline = performance.now() + milliseconds
  while (performance.now() < deadline) await nextFrame()
}

function requireValue<T>(value: T | null | undefined, message: string): T {
  if (value == null) throw new Error(message)
  return value
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function button(label: string, scope: ParentNode = document): HTMLButtonElement {
  return requireValue([...scope.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === label), `Missing button: ${label}`)
}

function dialog(): HTMLDialogElement {
  return requireValue(document.querySelector<HTMLDialogElement>('dialog.desktop-playtest-dialog[open]'), 'The native player dialog is not open.')
}

function canvas(): HTMLCanvasElement {
  return requireValue(dialog().querySelector<HTMLCanvasElement>('canvas'), 'The playable canvas is not ready.')
}

function titleInput(): HTMLInputElement {
  return requireValue(document.querySelector<HTMLInputElement>('.document-heading input'), 'The workshop title field is missing.')
}

const runStatus = () => dialog().querySelector('.desktop-playtest-runbar [role="status"]')?.textContent ?? ''
const runSeconds = () => Number(/·\s*([\d.]+) s/.exec(runStatus())?.[1] ?? NaN)

async function until(condition: () => boolean, description: string, timeout = 6000) {
  const deadline = performance.now() + timeout
  while (!condition()) {
    const error = document.querySelector('.desktop-playtest-error, .desktop-playtest-loading[role="alert"], .desktop-playtest-launch-error')
    if (error) throw new Error(error.textContent ?? 'The player reported an error.')
    if (performance.now() >= deadline) throw new Error(`Timed out: ${description}`)
    await nextFrame()
  }
}

function key(target: HTMLCanvasElement, code: string, down: boolean) {
  const key = code === 'Space' ? ' ' : code === 'KeyD' ? 'd' : code === 'KeyR' ? 'r' : code
  target.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key, bubbles: true, cancelable: true, composed: true }))
}

function focusedTitle(value: string) {
  const input = titleInput(); input.focus()
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  setter.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  // Deliberately leave focus in the uncommitted field. Play here must flush it.
}

async function openPlayer(expectedTitle: string) {
  button('Play here').click()
  await until(() => !!document.querySelector('dialog[open] canvas'), 'compiled Dart runtime loading', 18000)
  assert(dialog().querySelector('h2')?.textContent === expectedTitle, 'The player did not receive the current draft title.')
  if (runStatus().startsWith('Paused')) button('Continue', dialog()).click()
  await until(() => runStatus().startsWith('Playing'), 'player running')
  await framesFor(150)
  canvas().focus()
}

async function closePlayer() {
  if (!document.querySelector('dialog[open]')) return
  button('Return to editor ↗', dialog()).click()
  await until(() => !document.querySelector('dialog[open]'), 'return to editor')
}

async function keepCompass() {
  await openPlayer(COMPASS_TITLE)
  const panel = requireValue(dialog().querySelector<HTMLElement>('[aria-label="Author sensor controls"]'), 'The author sensor panel is missing.')
  key(canvas(), 'KeyE', true); key(canvas(), 'KeyE', false)
  assert(document.activeElement === panel && runStatus().startsWith('Playing'), 'E should focus live sensor controls without pausing the stage.')
  const previewButton = () => [...panel.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.startsWith('Preview Compass bridge'))
  await until(() => !!previewButton(), 'compass activation on the static shore')
  const optional = requireValue(panel.querySelector<HTMLDetailsElement>('details'), 'The optional preview disclosure is missing.')
  assert(!optional.open, 'Isolated previews should start collapsed.')
  optional.querySelector('summary')!.click()
  requireValue(previewButton(), 'Compass preview entry is missing.').click()
  await until(() => !!dialog().querySelector('.desktop-playtest-station'), 'compass station opening')
  assert(button('Keep result & play', dialog()).disabled, 'The unsolved compass unexpectedly allows confirmation.')
  button('N', dialog()).click()
  await until(() => !button('Keep result & play', dialog()).disabled, 'north alignment and one-second hold', 8000)
  assert(dialog().querySelector('.desktop-playtest-station-progress')?.textContent === 'Ready to keep', 'The compass did not report a solved preview.')
  button('Keep result & play', dialog()).click()
  await until(() => !dialog().querySelector('.desktop-playtest-station') && runStatus().startsWith('Playing'), 'committing the compass result')
  canvas().focus()
}

interface Result { label: string; detail: string; passed: boolean }

export function BrowserChecks() {
  const [mounted, setMounted] = useState(() => ({ key: 0, draft: memoryDraft(movementFixture()) }))
  const serial = useRef(0)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('Ready. Keep this tab visible while checks run.')
  const [results, setResults] = useState<Result[]>([])
  const [finished, setFinished] = useState(false)

  async function mount(level: LevelDocumentV2) {
    await closePlayer()
    const draft = memoryDraft(level); const key = ++serial.current
    setMounted({ key, draft })
    await until(() => document.querySelector('[data-browser-fixture]')?.getAttribute('data-browser-fixture') === String(key) && titleInput().value === level.title, 'isolated fixture mounting')
    await framesFor(50)
    return draft
  }

  function pass(label: string, detail: string) { setResults(previous => [...previous, { label, detail, passed: true }]) }

  async function run() {
    if (running) return
    setRunning(true); setFinished(false); setResults([]); setStatus('Running real DOM and animation-frame checks…')
    try {
      const draft = await mount(movementFixture())
      focusedTitle(FIRST_TITLE)
      await openPlayer(FIRST_TITLE)
      assert(titleInput().value === FIRST_TITLE, 'The title was not committed in the editor.')
      const before = JSON.stringify(draft.model.getSnapshot().document)
      const undoLabel = draft.model.getSnapshot().undoLabel
      pass('Current focused title', 'Play here committed the unblurred title and opened that exact draft.')

      await framesFor(250)
      // Untrusted synthetic key events do not invoke the browser's default
      // Escape action. Exercise the native dialog cancel handler explicitly.
      dialog().dispatchEvent(new Event('cancel', { cancelable: true }))
      await until(() => runStatus().startsWith('Paused'), 'dialog cancel pause')
      const paused = runStatus()
      await framesFor(450)
      assert(runStatus() === paused, 'The run timer changed while paused.')
      assert(dialog().open, 'Escape/cancel dismissed the player instead of pausing it.')
      pass('Dialog cancel / pause', 'The Escape cancel handler kept the dialog open and froze its displayed timer for 450 ms. A trusted Escape key is a separate manual check.')
      button('Continue', dialog()).click()
      await until(() => runStatus().startsWith('Playing'), 'resuming')
      await framesFor(250)
      const runningTime = runSeconds()
      const stage = canvas(); stage.focus(); key(stage, 'KeyR', true); key(stage, 'KeyR', false)
      await until(() => runStatus().startsWith('Playing') && runStatus().includes('Attempt 2'), 'R starting a new attempt')
      assert(runSeconds() >= runningTime, 'Restart unexpectedly erased cumulative run time.')
      pass('Keyboard restart', 'The canvas KeyR handler started Attempt 2 and restored Playing while preserving cumulative run time, matching mobile restart semantics.')
      await framesFor(150)

      stage.focus(); key(stage, 'KeyD', true); key(stage, 'Space', true)
      try {
        await framesFor(550)
        key(stage, 'Space', false)
        await until(() => runStatus().startsWith('Light restored'), 'held D and Space completing the spike course', 6500)
      } finally { key(stage, 'Space', false); key(stage, 'KeyD', false) }
      assert(dialog().querySelector('.desktop-playtest-overlay p')?.textContent?.includes('0 deaths'), 'The movement course required a death or retry.')
      assert(dialog().querySelector('.desktop-playtest-caption')?.textContent?.includes('1 checkpoint reached'), 'The player did not reach the checkpoint.')
      pass('Held movement + jump + completion', 'Real keydown/keyup events crossed a spike and checkpoint, then reached Light restored with 0 deaths. Keys remained down across browser RAF frames.')

      await closePlayer()
      assert(JSON.stringify(draft.model.getSnapshot().document) === before, 'Playing changed the authoring document.')
      assert(draft.model.getSnapshot().undoLabel === undoLabel && !!undoLabel, 'Playing changed or cleared editor history.')
      button('↶ Undo').click()
      await until(() => titleInput().value === START_TITLE, 'editor undo after closing')
      button('↷ Redo').click()
      await until(() => titleInput().value === FIRST_TITLE, 'editor redo after closing')
      pass('Return preserves draft and history', 'The complete document and undo label were unchanged; visible Undo and Redo restored both title versions.')

      focusedTitle(SECOND_TITLE)
      await openPlayer(SECOND_TITLE)
      await closePlayer()
      assert(titleInput().value === SECOND_TITLE, 'The second title was lost on return.')
      pass('Reopen reads latest draft', 'A second unblurred title edit appeared in the reopened player and remained in the editor.')

      await mount(compassFixture()); await keepCompass()
      pass('Compass station transaction', 'North Garden started on its static shore. N solved the live preview after its hold; Keep result & play became enabled and resumed the run.')
      const compassStage = canvas(); compassStage.focus(); key(compassStage, 'KeyD', true)
      try { await until(() => runStatus().startsWith('Light restored'), 'walking across the locked compass deck', 7000) }
      finally { key(compassStage, 'KeyD', false) }
      assert(dialog().querySelector('.desktop-playtest-overlay p')?.textContent?.includes('0 deaths'), 'The compass deck failed to support the crossing.')
      pass('Locked deck supports the traveller', 'Held D crossed the pit without jumping and reached the far-shore exit with 0 deaths.')
      await closePlayer()
      setStatus('PASS — all browser checks completed. No account or persistent draft was used.'); setFinished(true)
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      setResults(previous => [...previous, { label: 'Browser check stopped', detail, passed: false }])
      setStatus(`FAIL — ${detail}`)
      await closePlayer()
    } finally { setRunning(false) }
  }

  async function showCompass() {
    if (running) return
    setRunning(true); setStatus('Preparing the locked compass scene for visual inspection…')
    try {
      await mount(compassFixture()); await keepCompass()
      setStatus('Locked compass scene open. The traveller waits on the shore; Return to editor shows this report.')
    } catch (error) { setStatus(`Scene failed: ${error instanceof Error ? error.message : String(error)}`) }
    finally { setRunning(false) }
  }

  return <>
    <section aria-label="Desktop browser verification" style={{ padding: '16px 24px', borderBottom: '1px solid #223c4240', background: '#eee6d9' }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>Desktop browser verification</strong>
        <button className="primary-button" disabled={running} onClick={() => { void run() }}>Run browser checks</button>
        <button disabled={running} onClick={() => { void showCompass() }}>Show locked compass scene</button>
        <span data-browser-check-result={finished ? 'passed' : running ? 'running' : 'ready'} role="status">{status}</span>
      </div>
      <details open={results.length > 0} style={{ marginTop: 10 }}>
        <summary>{results.filter(result => result.passed).length} checks passed · in-memory draft · actual compiled Dart runtime</summary>
        <ol>{results.map((result, index) => <li key={index} style={{ marginTop: 6, color: result.passed ? '#223c42' : '#aa5250' }}><strong>{result.passed ? 'PASS' : 'FAIL'} — {result.label}.</strong> {result.detail}</li>)}</ol>
      </details>
    </section>
    <div data-browser-fixture={mounted.key}><Workshop key={mounted.key} draft={mounted.draft} /></div>
  </>
}
