import { Link } from 'react-router'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ALPINE_BACKGROUND, LEVEL_THEMES, COMPONENTS, V2_LIMITS, parseLevelV2, upgradeV1ToV2 } from '@journalocracy/contracts'
import type { ComponentKind, DecorationKind, GridRect, TerrainKind } from '@journalocracy/contracts'
import type { EditorClipboard, PaintBrush } from './core/editor-model'
import { defaultPlacementSize, normalizePlacementSize, placementSizeFeedback } from './core/placement-config'
import type { PlacementSize } from './core/placement-config'
import { componentDirectionGuidance, themeAuthoringGuidance } from './authoring-guidance'
import { addMapSpace, analyzeResize, fitMapContent } from './core/resize-analysis'
import type { ResizeAnalysis, ResizeTarget } from './core/resize-analysis'
import { openBrowserDraft } from './view/browser-draft'
import { authoringComponents, authoringDecorations, blankThemeSheet, defaultThemeProfile, packLabel, themeProfile } from './authoring-policy'
import type { ThemeProfile } from './authoring-policy'
import { ThemeFields } from './view/ThemeFields'
import { ThemeChangeDialog } from './view/ThemeChangeDialog'
import type { ReactNode, Ref } from 'react'
import type { BrowserDraft } from './view/browser-draft'
import { MapCanvas } from './view/MapCanvas'
import type { EditorTool, Layers, PaletteDrag } from './view/MapCanvas'
import { Inspector, NumberField } from './view/Inspector'
import { useConnectionPicker } from './view/use-connection-picker'
import { MaterialIcon } from './view/material-icons'
import { DesktopPlaytest } from '../desktop-playtest'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { GuideSidebar } from '../learn/GuideSidebar'
import { HelpButton } from '../learn/HelpButton'
import { FirstLevelChecklist } from '../learn/FirstLevelChecklist'
import { acceptFirstLevelPlaytest } from '../learn/first-level-progress'
import type { FirstLevelAction, FirstLevelPlaytestEvidence, FirstLevelSaveState } from '../learn/first-level-progress'
import { createTiltRailExample, TILT_RAIL_EXAMPLE_ID } from '../learn/tilt-rail-example'
import { Brand } from '../ui/Brand'
import { topicForComponent } from '../learn/topics'
import './editor-layout.css'
import './palette-usability.css'

const TOOLS: readonly { id: EditorTool; label: string; symbol: string }[] = [
  { id: 'select', label: 'Select', symbol: '↖' }, { id: 'brush', label: 'Brush', symbol: '✎' },
  { id: 'line', label: 'Line', symbol: '╱' }, { id: 'rectangle', label: 'Rectangle', symbol: '▧' },
  { id: 'fill', label: 'Fill', symbol: '▨' }, { id: 'erase', label: 'Erase', symbol: '◇' }, { id: 'pan', label: 'Pan', symbol: '✥' },
]
const CATEGORIES = [['building', 'Building blocks / decor'], ['journey', 'Journey'], ['hazard', 'Hazards'], ['mechanism', 'Moving mechanisms'], ['station', 'Sensor stations'], ['laboratory', 'Device experiments']] as const
type PaletteCategory = typeof CATEGORIES[number][0]
const TERRAIN = [['solid', 'Earth'], ['oneWay', 'Ledge'], ['empty', 'Empty']] as const
const DECOR_LABELS: Record<DecorationKind, string> = { none: 'None', grass: 'Grass', fan: 'Fan', cloud: 'Cloud', gear: 'Gear', star: 'Star' }
const HINTS: Record<EditorTool, string> = { select: 'Drag a component to move it. Drag empty space to select a region. Shift-click adds to a group.', brush: 'Drag to paint a continuous stroke. Each stroke is one undo.', line: 'Drag between two cells to draw a line.', rectangle: 'Drag opposite corners to paint a filled rectangle.', fill: 'Click a connected region to fill the current layer.', erase: 'Drag to erase. On the terrain layer, touching a component erases its whole footprint.', pan: 'Drag to move around the stage. Ctrl / ⌘ + wheel zooms.', place: 'Click an empty position to place this component. Select it to edit its behaviour.', paste: 'Click the top-left destination to paste your copied selection.', activation: 'Click the top-left tile for the Marked shore. Only the gold area moves. Escape cancels.' }
type ResizePreview = ResizeAnalysis & { readonly sourceRevision: number }
const gridNumber = (value: string) => value.trim() ? Number(value) : NaN
function viewportMode() {
  if (window.matchMedia?.('(max-width: 899px)').matches) return 'narrow'
  return window.matchMedia?.('(max-width: 1099px)').matches ? 'combined' : 'wide'
}
function subscribeViewport(listener: () => void) {
  const queries = ['(max-width: 899px)', '(max-width: 1099px)'].map(query => window.matchMedia?.(query))
  queries.forEach(query => query?.addEventListener?.('change', listener))
  window.addEventListener('resize', listener)
  return () => { queries.forEach(query => query?.removeEventListener?.('change', listener)); window.removeEventListener('resize', listener) }
}
function handleToolbarKey(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  const index = buttons.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault(); event.stopPropagation()
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length
  buttons[next]?.focus()
}
function ActionGroup({ label, children, alwaysOpen = false, summaryRef }: { label: string; children: ReactNode; alwaysOpen?: boolean; summaryRef?: Ref<HTMLElement> }) {
  const [expanded, setExpanded] = useState(false)
  return <details className={`editor-action-group editor-action-${label.toLowerCase()}`} open={alwaysOpen || expanded} onKeyDown={event => {
    if (event.key === 'Escape' && !alwaysOpen) { event.preventDefault(); event.stopPropagation(); setExpanded(false); event.currentTarget.querySelector('summary')?.focus() }
  }}><summary ref={summaryRef} onClick={event => { event.preventDefault(); setExpanded(previous => !previous) }}>{label}</summary><div className="editor-action-menu">{children}</div></details>
}
interface WorkshopProps {
  draft?: BrowserDraft; navigation?: ReactNode; syncStatus?: ReactNode
  primaryActions?: ReactNode; fileActions?: ReactNode; shareActions?: ReactNode; playActions?: ReactNode
  saveState?: FirstLevelSaveState; onSave?: () => void
}

export function Workshop({ draft: suppliedDraft, navigation, syncStatus, saveState, onSave, primaryActions, fileActions, shareActions, playActions }: WorkshopProps) {
  const [draft] = useState(() => suppliedDraft ?? openBrowserDraft()); const model = draft.model
  const snapshot = useSyncExternalStore(model.subscribe, model.getSnapshot)
  const recovery = useSyncExternalStore(draft.subscribe, draft.getSnapshot)
  const [tool, setTool] = useState<EditorTool>('brush')
  const [brush, setBrush] = useState<PaintBrush>({ layer: 'terrain', value: 'solid' })
  const [component, setComponent] = useState<ComponentKind>('railPlatform')
  const [placementSizes, setPlacementSizes] = useState<Partial<Record<ComponentKind, PlacementSize>>>({})
  const placementSizesRef = useRef(placementSizes)
  const [playtestEvidence, setPlaytestEvidence] = useState<FirstLevelPlaytestEvidence | null>(null)
  const playtestButton = useRef<HTMLButtonElement>(null)
  const playSummary = useRef<HTMLElement>(null)
  const [paletteDrag, setPaletteDrag] = useState<PaletteDrag | null>(null)
  const suppressPaletteClick = useRef(false)
  const [category, setCategory] = useState<PaletteCategory>('building')
  const [themeOptionsOpen, setThemeOptionsOpen] = useState(false)
  const [focusedCategory, setFocusedCategory] = useState<PaletteCategory>('building')
  const [search, setSearch] = useState(''); const [clipboard, setClipboard] = useState<EditorClipboard | null>(null)
  const [region, setRegion] = useState<GridRect | null>(null)
  const [layers, setLayers] = useState<Layers>({ grid: true, back: true, front: true, links: true, activation: true })
  const [notice, setNotice] = useState(''); const [noticeRole, setNoticeRole] = useState<'status' | 'alert'>('status'); const [help, setHelp] = useState<string | null>(null)
  const [resizeDraft, setResizeDraft] = useState(() => ({ originX: '0', originY: '0', width: String(model.getSnapshot().document.dimensions.width), height: String(model.getSnapshot().document.dimensions.height), committedWidth: model.getSnapshot().document.dimensions.width, committedHeight: model.getSnapshot().document.dimensions.height }))
  const [resizePreview, setResizePreview] = useState<ResizePreview | null>(null)
  const [resizeError, setResizeError] = useState('')
  const [boundaryEditing, setBoundaryEditing] = useState(false)
  const [resizeMargin, setResizeMargin] = useState('2')
  const [resizeSpace, setResizeSpace] = useState('4')
  const [confirmResize, setConfirmResize] = useState(false)
  const [themeChange, setThemeChange] = useState<ThemeProfile | null>(null)
  const applyingResize = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const workshopRoot = useRef<HTMLElement>(null)
  const categoryTabs = useRef<Partial<Record<PaletteCategory, HTMLButtonElement | null>>>({})
  const composing = useRef(false)
  const importing = useRef(false)
  const viewport = useSyncExternalStore(subscribeViewport, viewportMode)
  const [sidePanel, setSidePanel] = useState({ panel: 'palette', selection: '' })
  const selection = snapshot.selectedIds.join(',')
  const activeSidePanel = snapshot.selectedIds.length && selection !== sidePanel.selection ? 'details' : sidePanel.panel
  const dimensions = snapshot.document.dimensions
  const placementSize = placementSizes[component] ?? defaultPlacementSize(component)
  const componentDefinition = COMPONENTS[component]
  const resizeDraftCurrent = resizeDraft.committedWidth === dimensions.width && resizeDraft.committedHeight === dimensions.height
  const resizeWidth = resizeDraftCurrent ? resizeDraft.width : String(dimensions.width)
  const resizeHeight = resizeDraftCurrent ? resizeDraft.height : String(dimensions.height)
  const resizeOriginX = resizeDraftCurrent ? resizeDraft.originX : '0'
  const resizeOriginY = resizeDraftCurrent ? resizeDraft.originY : '0'
  const visibleResizePreview = resizeDraftCurrent ? resizePreview : null
  const resizeConfirmationOpen = confirmResize && visibleResizePreview?.sourceRevision === snapshot.revision
  const alpineTheme = snapshot.document.assetPackId === 'alpine-gouache-v1'
  const availableComponents = authoringComponents(snapshot.document.assetPackId)
  const availableDecorations = authoringDecorations(snapshot.document.assetPackId)
  const outsideTheme = snapshot.document.entities.filter(entity => !availableComponents.includes(entity.kind))
  const availableCategories = CATEGORIES.filter(([id]) => id === 'building' || availableComponents.some(kind => COMPONENTS[kind].category === id))
  const currentCategory = availableCategories.some(([id]) => id === category) ? category : 'building'
  const currentFocusedCategory = availableCategories.some(([id]) => id === focusedCategory) ? focusedCategory : currentCategory
  const resizeDialog = useModalDialog(() => setConfirmResize(false), false, Boolean(resizeConfirmationOpen), () => workshopRoot.current?.querySelector<HTMLButtonElement>('.resize-actions .primary-button') ?? null)
  const connection = useConnectionPicker(model, snapshot, { onStart: () => { chooseTool('select'); setPaletteDrag(null); cancelResize() }, onDone: () => chooseTool('select'), report: reportError })
  const activeLabel = connection.active ? 'Connect signal' : tool === 'place' ? COMPONENTS[component].label : tool === 'paste' ? 'Paste selection' : tool === 'activation' ? 'Place Marked shore' : TOOLS.find(item => item.id === tool)?.label
  function run(action: () => unknown) {
    connection.cancel()
    setNotice(''); setNoticeRole('status')
    try { action() } catch (error) { reportError(error instanceof Error ? error.message : 'This edit could not be applied.') }
  }
  function reportError(message: string) { setNoticeRole('alert'); setNotice(message) }
  function reportStatus(message: string) { setNoticeRole('status'); setNotice(message) }
  function chooseTool(next: EditorTool) { connection.cancel(); setTool(next); setRegion(null) }
  function changeProfile(profile: ThemeProfile) {
    connection.cancel()
    draft.commitPendingInputs()
    if (profile.assetPackId === snapshot.document.assetPackId && profile.alpineBackground === snapshot.document.alpineBackground && profile.themeId) {
      run(() => model.setTheme(profile.themeId!)); chooseTool('brush'); setPaletteDrag(null)
    } else run(() => { model.previewThemeChange(profile); setThemeChange(profile) })
  }
  function chooseCategory(next: PaletteCategory) { setCategory(next); setFocusedCategory(next); setSearch('') }
  function editPlacementSize(size: PlacementSize) {
    // A canvas/palette pointer event can blur a pending size field and place
    // before React renders. Event reads must see that completed blur commit.
    const next = { ...placementSizesRef.current, [component]: normalizePlacementSize(component, size) }
    placementSizesRef.current = next
    setPlacementSizes(next)
  }
  function firstLevelAction(action: FirstLevelAction) {
    connection.cancel()
    draft.commitPendingInputs(); setPaletteDrag(null)
    if (action === 'playtest') { playtestButton.current?.click(); return }
    if (action === 'save') { workshopRoot.current?.querySelector<HTMLButtonElement>('[data-save-draft]')?.focus(); onSave?.(); return }
    setSearch('')
    if (action === 'ground') { chooseCategory('building'); setBrush({ layer: 'terrain', value: 'solid' }); chooseTool('brush') }
    else { chooseCategory('journey'); setComponent(action === 'start' ? 'playerSpawn' : 'goal'); chooseTool('place') }
    workshopRoot.current?.querySelector<HTMLCanvasElement>('.map-canvas')?.focus({ preventScroll: true })
  }
  function openTiltExample() {
    draft.commitPendingInputs()
    run(() => { model.replace(createTiltRailExample()); model.select([TILT_RAIL_EXAMPLE_ID]); chooseTool('select'); chooseCategory('mechanism'); setPaletteDrag(null); setNotice('Opened the Tilt rail practice map. Undo restores your previous map; Save draft stores this example in your account.'); setHelp(topicForComponent('railPlatform')) })
  }
  function handleCategoryKey(event: ReactKeyboardEvent<HTMLButtonElement>, current: PaletteCategory) {
    const index = availableCategories.findIndex(([id]) => id === current)
    const nextIndex = event.key === 'ArrowRight' ? (index + 1) % availableCategories.length : event.key === 'ArrowLeft' ? (index + availableCategories.length - 1) % availableCategories.length : event.key === 'Home' ? 0 : event.key === 'End' ? availableCategories.length - 1 : -1
    if (nextIndex >= 0) { event.preventDefault(); event.stopPropagation(); const next = availableCategories[nextIndex][0]; setFocusedCategory(next); categoryTabs.current[next]?.focus() }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); chooseCategory(current) }
  }
  function chooseMaterial(layer: PaintBrush['layer'], value: TerrainKind | DecorationKind) {
    setBrush(layer === 'terrain' ? { layer, value: value as TerrainKind } : { layer, value: value as DecorationKind })
    if (['select', 'place', 'paste', 'pan', 'activation'].includes(tool)) chooseTool('brush')
  }
  function editResize(axis: 'width' | 'height' | 'originX' | 'originY', value: string) {
    setResizeDraft({ width: resizeWidth, height: resizeHeight, originX: resizeOriginX, originY: resizeOriginY, [axis]: value, committedWidth: dimensions.width, committedHeight: dimensions.height })
    setResizePreview(null); setConfirmResize(false); setResizeError('')
  }
  function proposedTarget(): ResizeTarget { return { originX: gridNumber(resizeOriginX), originY: gridNumber(resizeOriginY), width: gridNumber(resizeWidth), height: gridNumber(resizeHeight) } }
  function stageResize(target: ResizeTarget) {
    connection.cancel()
    const current = model.getSnapshot()
    if ([target.originX, target.originY, target.width, target.height].every(Number.isFinite)) setResizeDraft({ originX: String(target.originX), originY: String(target.originY), width: String(target.width), height: String(target.height), committedWidth: current.document.dimensions.width, committedHeight: current.document.dimensions.height })
    setConfirmResize(false); setBoundaryEditing(true)
    try {
      setResizePreview({ ...analyzeResize(current.document, target), sourceRevision: current.revision })
      setResizeError('')
    } catch (error) { setResizePreview(null); setResizeError(error instanceof Error ? error.message : 'Choose valid map boundaries.') }
  }
  function previewResize() { stageResize(proposedTarget()) }
  function fitContent() {
    try { stageResize(fitMapContent(model.getSnapshot().document, gridNumber(resizeMargin))) }
    catch (error) { setResizePreview(null); setConfirmResize(false); setResizeError(error instanceof Error ? error.message : 'Content and margin exceed the map budget.') }
  }
  function addSpace(side: 'left' | 'right' | 'top' | 'bottom') {
    try { stageResize(addMapSpace(proposedTarget(), side, gridNumber(resizeSpace))) }
    catch (error) { setResizePreview(null); setConfirmResize(false); setResizeError(error instanceof Error ? error.message : 'Choose valid additional space.') }
  }
  function cancelResize() {
    const { width, height } = model.getSnapshot().document.dimensions
    setResizeDraft({ originX: '0', originY: '0', width: String(width), height: String(height), committedWidth: width, committedHeight: height })
    setResizePreview(null); setConfirmResize(false); setResizeError(''); setBoundaryEditing(false)
  }
  function applyResize(confirmed = false) {
    if (!visibleResizePreview || applyingResize.current) return
    const current = model.getSnapshot()
    if (visibleResizePreview.originX === 0 && visibleResizePreview.originY === 0 && current.document.dimensions.width === visibleResizePreview.width && current.document.dimensions.height === visibleResizePreview.height) { cancelResize(); return }
    let analysis: ResizeAnalysis
    try { analysis = analyzeResize(current.document, visibleResizePreview) }
    catch (error) {
      setResizePreview(null); setConfirmResize(false)
      setResizeError(error instanceof Error ? error.message : 'The proposed boundary is no longer valid.')
      return
    }
    if (current.revision !== visibleResizePreview.sourceRevision) {
      setResizePreview({ ...analysis, sourceRevision: current.revision }); setConfirmResize(false)
      setResizeError('The map changed after this preview. Review the updated analysis, then Apply again.')
      return
    }
    setResizePreview({ ...analysis, sourceRevision: current.revision })
    if (analysis.blockers.length) { setConfirmResize(false); setResizeError('Resolve the listed structural blockers before applying.'); return }
    if (Object.values(analysis.cropped).some(count => count > 0) && !confirmed) { setConfirmResize(true); setResizeError(''); return }
    applyingResize.current = true
    try {
      run(() => {
        model.resize(analysis)
        setResizeDraft({ originX: '0', originY: '0', width: String(analysis.width), height: String(analysis.height), committedWidth: analysis.width, committedHeight: analysis.height })
        setResizePreview(null); setConfirmResize(false); setResizeError(''); setBoundaryEditing(false); setRegion(null)
      })
    } finally { applyingResize.current = false }
  }
  function renderComponents(kinds: readonly ComponentKind[], showCategory = false) {
    return <div className="component-options">{kinds.map(kind => <div className="guide-component-option" key={kind}><button aria-pressed={tool === 'place' && component === kind}
      onPointerDown={event => {
        if (event.button !== 0 || event.pointerType === 'touch') return
        event.currentTarget.focus({ preventScroll: true })
        suppressPaletteClick.current = false
        setPaletteDrag({ kind, size: placementSizesRef.current[kind] ?? defaultPlacementSize(kind), pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, clientX: event.clientX, clientY: event.clientY, sourceRevision: model.getSnapshot().revision, active: false })
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerCancel={() => setPaletteDrag(null)} onLostPointerCapture={() => setPaletteDrag(null)}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') suppressPaletteClick.current = false }}
      onClick={() => {
        if (suppressPaletteClick.current) { suppressPaletteClick.current = false; return }
        setComponent(kind); chooseTool('place')
      }}>
      <MaterialIcon id={`component:${kind}`} theme={snapshot.document} />
      <span>{COMPONENTS[kind].label}<small>{showCategory && `${CATEGORIES.find(([id]) => id === COMPONENTS[kind].category)?.[1]} · `}{COMPONENTS[kind].width[2]} × {COMPONENTS[kind].height[2]}{COMPONENTS[kind].sources.length ? ' · sensor' : ''}</small></span>
    </button><HelpButton topic={topicForComponent(kind)} onOpen={setHelp} /></div>)}</div>
  }
  function copy() { run(() => { const copied = region ? model.copyRegion(region) : model.copyEntities(snapshot.selectedIds); setClipboard(copied); reportStatus(`Copied ${copied.width} × ${copied.height} selection. Choose Paste, then click a destination.`) }) }
  function exportFile() {
    draft.commitPendingInputs()
    const exported = model.getSnapshot().document
    const blob = new Blob([JSON.stringify(exported, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a')
    anchor.href = url; anchor.download = `${exported.title.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 60) || 'wanderfold-level'}.v2.json`; anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    reportStatus('JSON export requested. Keep the downloaded file as a portable copy.')
  }
  async function importFile(file: File | undefined) {
    connection.cancel()
    if (!file || importing.current) return
    importing.current = true
    const revision = model.getSnapshot().revision
    try {
      if (file.size > V2_LIMITS.bytes * 4) throw new Error('Choose a JSON file smaller than 2 MiB. The validated map is limited to 512 KiB.')
      const value: unknown = JSON.parse(await file.text())
      const document = typeof value === 'object' && value !== null && 'schemaVersion' in value && value.schemaVersion === 1 ? upgradeV1ToV2(value, file.name.replace(/\.json$/i, '')) : parseLevelV2(value)
      if (revision !== model.getSnapshot().revision) throw new Error('The map changed while the file was loading. Import again to replace it.')
      model.replace(document); model.upgradeMovingMechanisms(); model.select([]); setRegion(null); reportStatus('Imported as an editable V2 document. Moving mechanisms use automatic Marked shores; each update is undoable.')
    } catch (error) { reportError(error instanceof Error ? error.message : 'Could not import this file.') }
    finally { importing.current = false; if (fileInput.current) fileInput.current.value = '' }
  }
  useEffect(() => draft.start(), [draft])
  useEffect(() => draft.registerInputCommit(() => {
    const input = document.activeElement
    if (input instanceof HTMLElement && workshopRoot.current?.contains(input)) input.blur()
  }), [draft])
  useEffect(() => {
    const storage = (event: StorageEvent) => { if (event.key === null || event.key.startsWith(draft.storagePrefix)) draft.externalChange() }
    window.addEventListener('storage', storage); return () => window.removeEventListener('storage', storage)
  }, [draft])
  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => { draft.commitPendingInputs(); if (draft.getSnapshot().kind !== 'saved') { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', unload); return () => window.removeEventListener('beforeunload', unload)
  }, [draft])
  useEffect(() => {
    const compositionStart = () => { composing.current = true }
    const compositionEnd = () => { composing.current = false }
    const keydown = (event: KeyboardEvent) => {
      if (window.matchMedia?.('(max-width: 899px)').matches) return
      if (event.defaultPrevented || event.isComposing || composing.current || event.keyCode === 229) return
      if (document.querySelector('dialog[open], [role="dialog"]')) return
      if (event.key === 'Escape' && connection.active) { event.preventDefault(); connection.cancel(true); return }
      const blocked = 'input, textarea, select, a, [contenteditable], [role="textbox"], .palette, .inspector, .workshop-header, .project-bar, .tool-strip, .sidebar-switcher, dialog, [role="dialog"], .desktop-playtest-dialog, .desktop-playtest-controls'
      if ((event.target instanceof Element && event.target.closest(blocked)) || (document.activeElement instanceof Element && document.activeElement.closest(blocked))) return
      if (event.key === 'Escape' && (visibleResizePreview || boundaryEditing)) { event.preventDefault(); cancelResize(); return }
      const key = event.key.toLowerCase(); const command = event.metaKey || event.ctrlKey
      if (event.altKey) return
      const interactive = 'button, [role="button"], [role="tab"], [role="tablist"]'
      if (!command && ((event.target instanceof Element && event.target.closest(interactive)) || (document.activeElement instanceof Element && document.activeElement.closest(interactive)))) return
      if (command) {
        if (key === 'z') { event.preventDefault(); if (boundaryEditing) cancelResize(); run(() => event.shiftKey ? model.redo() : model.undo()); setRegion(null) }
        else if (key === 'y') { event.preventDefault(); if (boundaryEditing) cancelResize(); run(() => model.redo()); setRegion(null) }
        else if (key === 'c') { event.preventDefault(); copy() }
        else if (key === 'v' && clipboard) { event.preventDefault(); chooseTool('paste') }
        return
      }
      if (key === 'delete' || key === 'backspace') { event.preventDefault(); run(() => model.remove(snapshot.selectedIds)) }
      else if (key === 'escape') { chooseTool('select'); model.select([]); setNotice('') }
      else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key) && snapshot.selectedIds.length) {
        event.preventDefault()
        const dx = key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0; const dy = key === 'arrowup' ? -1 : key === 'arrowdown' ? 1 : 0
        const selected = snapshot.selectedIds.length === 1 ? snapshot.document.entities.find(item => item.id === snapshot.selectedIds[0]) : undefined
        run(() => tool === 'activation' && selected?.activation ? model.placeMarkedShore(selected.id, { x: selected.activation.x + dx, y: selected.activation.y + dy }) : model.move(snapshot.selectedIds, dx, dy))
      }
    }
    window.addEventListener('compositionstart', compositionStart); window.addEventListener('compositionend', compositionEnd)
    window.addEventListener('keydown', keydown); return () => { window.removeEventListener('keydown', keydown); window.removeEventListener('compositionstart', compositionStart); window.removeEventListener('compositionend', compositionEnd) }
  })
  return <main className="workshop paper-editor" ref={workshopRoot} data-side-panel={activeSidePanel} onClickCapture={event => { if (event.target instanceof Element && event.target.closest('.header-actions, .project-bar, .workshop-brand-link, .guide-help-button')) connection.cancel() }}>
    {navigation}
    <header className="workshop-header">
      <Link className="workshop-brand-link" to="#workshop" aria-label="Wanderfold · Workshop"><Brand compact /></Link>
      <div className="document-heading"><label><span className="sr-only">Level title</span><input ref={titleInput} key={snapshot.document.title} defaultValue={snapshot.document.title} maxLength={80} placeholder="Name your fold" onBlur={event => run(() => model.setTitle(event.target.value))} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { event.currentTarget.value = snapshot.document.title; event.currentTarget.blur() } }} /></label><span className="document-location">{syncStatus ? 'Working Draft' : 'Browser sketchbook'} <span> / </span> {snapshot.document.themeId ? LEVEL_THEMES[snapshot.document.themeId].label : snapshot.document.assetPackId === 'glowworm-gouache-v1' ? 'Glowworm gouache' : snapshot.document.assetPackId === 'pixel-ruins-v1' ? 'Retired theme' : 'Paper theatre'}</span></div>
      <div className="header-actions">
        {primaryActions}<ActionGroup label="Play" summaryRef={playSummary}><DesktopPlaytest buttonRef={playtestButton} launcherLabel="On this computer" returnFocusRef={playSummary} readFocusedEntityId={() => model.getSnapshot().selectedIds.length === 1 ? model.getSnapshot().selectedIds[0] : null} onLaunch={() => { connection.cancel(); if (playSummary.current?.parentElement?.hasAttribute('open')) playSummary.current.click() }} readDocument={() => { draft.commitPendingInputs(); return model.getSnapshot().document }} readRevision={() => model.getSnapshot().revision} onProgress={event => { const current = model.getSnapshot(); setPlaytestEvidence(previous => acceptFirstLevelPlaytest(current.document, current.revision, previous, event)) }} />{playActions}</ActionGroup>
        <ActionGroup label="File" alwaysOpen={viewport === 'narrow'}>
          <button className="workshop-export" onClick={exportFile}>Export JSON</button>
          <button onClick={() => fileInput.current?.click()}>Import JSON</button>
          <button title="Clear this map as one undoable edit, keeping its theme and scene. Create a separate project in My stages." onClick={() => { run(() => { const current = model.getSnapshot().document; const profile = themeProfile(current); if (current.assetPackId === 'alpine-gouache-v1') { profile.themeId ??= defaultThemeProfile('alpine-gouache-v1').themeId; profile.alpineBackground = ALPINE_BACKGROUND }; model.replace(blankThemeSheet('Untitled fold', profile)) }); chooseTool('brush'); setPaletteDrag(null) }}>New sheet</button>
          {fileActions}
        </ActionGroup>
        {shareActions && <ActionGroup label="Share">{shareActions}</ActionGroup>}
        <ActionGroup label="Help"><button aria-label="Editor help" onClick={event => { event.currentTarget.focus(); setHelp('tools') }}>Editor guide</button><button aria-label="Help: save and versions" onClick={event => { event.currentTarget.focus(); setHelp('save') }}>Save and versions guide</button><button onClick={() => setHelp('first-level')}>First level guide</button></ActionGroup>
      </div>
      <input className="sr-only" tabIndex={-1} ref={fileInput} type="file" accept=".json,application/json" aria-label="Import level JSON" onChange={event => { void importFile(event.target.files?.[0]) }} />
    </header>
    <section className="workshop-fallback" aria-labelledby="workshop-fallback-title">
      <p className="eyebrow">YOUR WORKING DRAFT IS STILL OPEN · {snapshot.document.title}</p>
      <h1 id="workshop-fallback-title">Continue editing on a wider screen.</h1>
      <p>The Workshop needs at least 900px of viewport width for its palette, map and inspector. Widen this window or use a desktop browser to continue. Your current draft, selection and edit history stay here.</p>
      <p>Export JSON above to keep a portable copy. Use the navigation above to return to your stages or account; unsaved work is checked before leaving.</p>
    </section>
    <FirstLevelChecklist document={snapshot.document} revision={snapshot.revision} playtest={playtestEvidence} save={saveState} onAction={firstLevelAction} onOpen={setHelp} onInsertExample={openTiltExample} />
    <div className="tool-strip" role="toolbar" aria-label="Editing tools" inert={viewport === 'narrow'} onKeyDown={handleToolbarKey}><div className="tool-group">{TOOLS.map(item => <button key={item.id} aria-label={`${item.label} tool`} aria-pressed={tool === item.id} title={item.label} onClick={() => chooseTool(item.id)}><span aria-hidden="true">{item.symbol}</span><span>{item.label}</span></button>)}</div><div className="tool-group history-tools"><button disabled={!snapshot.undoLabel} title={snapshot.undoLabel ?? 'Nothing to undo'} onClick={() => { run(() => model.undo()); setRegion(null) }}>↶ Undo</button><button disabled={!snapshot.redoLabel} title={snapshot.redoLabel ?? 'Nothing to redo'} onClick={() => { run(() => model.redo()); setRegion(null) }}>↷ Redo</button><button disabled={!region && !snapshot.selectedIds.length} onClick={copy}>Copy</button><button aria-pressed={tool === 'paste'} disabled={!clipboard} onClick={() => chooseTool('paste')}>Paste</button></div></div>
    {help && <GuideSidebar topicId={help} onTopic={setHelp} onClose={() => setHelp(null)} />}
    <div className="editor-body" id="workshop" inert={viewport === 'narrow'}>
      <div className="sidebar-switcher" role="tablist" aria-label="Editor side panel" onKeyDown={event => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); event.stopPropagation(); const next = event.key === 'Home' ? 'palette' : event.key === 'End' ? 'details' : activeSidePanel === 'palette' ? 'details' : 'palette'; setSidePanel({ panel: next, selection }); event.currentTarget.querySelector<HTMLButtonElement>(`[data-panel="${next}"]`)?.focus() }
      }}>{(['palette', 'details'] as const).map(panel => <button type="button" key={panel} data-panel={panel} role="tab" aria-selected={activeSidePanel === panel} aria-controls={`editor-${panel}`} tabIndex={activeSidePanel === panel ? 0 : -1} onClick={() => setSidePanel({ panel, selection })}>{panel === 'palette' ? 'Palette' : 'Details'}</button>)}</div>
      <aside id="editor-palette" className="palette" aria-label="Tile palette" inert={viewport === 'narrow' || (viewport === 'combined' && activeSidePanel !== 'palette')}><div className="panel-heading"><span>Palette</span><HelpButton topic="tools" label="Help: palette" onOpen={setHelp} /><span>32 px</span></div>
        <div className="palette-controls">
          <button type="button" className="palette-theme-summary" aria-expanded={themeOptionsOpen} aria-controls="palette-theme-settings" onClick={() => setThemeOptionsOpen(value => !value)}><span>Theme and scene</span><small>{packLabel(snapshot.document.assetPackId)}{snapshot.document.themeId ? ` · ${LEVEL_THEMES[snapshot.document.themeId].label.split(' · ')[1]}` : snapshot.document.assetPackId === 'paper-theatre-v1' ? '' : ' · Legacy appearance'}</small></button>
          {outsideTheme.length > 0 && <p className="palette-compatibility" role="status">{outsideTheme.length} existing components outside this palette · still editable</p>}
        <label className="palette-search"><span className="sr-only">Search palette</span><input type="search" placeholder="Search palette…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        {search && <button className="palette-clear" onClick={() => setSearch('')}>Clear search</button>}
        <div className="palette-tabs" role="tablist" aria-label="Palette categories">{availableCategories.map(([id, label]) => <button key={id} id={`palette-tab-${id}`} ref={node => { categoryTabs.current[id] = node }} role="tab" aria-selected={currentCategory === id} aria-controls="palette-panel" tabIndex={currentFocusedCategory === id ? 0 : -1} onFocus={() => setFocusedCategory(id)} onKeyDown={event => handleCategoryKey(event, id)} onClick={() => chooseCategory(id)}>{label}</button>)}</div>
        </div>
        <div className="palette-scroll">
          <section id="palette-theme-settings" className="palette-theme-settings" aria-label="Theme and scene settings" hidden={!themeOptionsOpen}>
        <ThemeFields profile={themeProfile(snapshot.document)} onChange={changeProfile} showPreview={themeOptionsOpen} />
        {alpineTheme && !snapshot.document.alpineBackground && <button className="adopt-background" onClick={() => changeProfile({ ...themeProfile(snapshot.document), themeId: snapshot.document.themeId ?? 'alpine-rain', alpineBackground: ALPINE_BACKGROUND })}>Adopt extending mountain background</button>}
        <p className="micro-copy theme-guidance">{themeAuthoringGuidance(snapshot.document.assetPackId)}</p>
        {(alpineTheme || snapshot.document.assetPackId === 'round-door-gouache-v1') && <button onClick={async () => {
          const revision = model.getSnapshot().revision;
          try { const zone = snapshot.document.themeId === 'alpine-rain' ? 'rain' : 'snow';
            const path = snapshot.document.assetPackId === 'round-door-gouache-v1' ? `/levels/${snapshot.document.themeId}.horizontal.json` : `/levels/alpine-${zone}.horizontal.json`;
            const response = await fetch(path); if (!response.ok) throw new Error('Template unavailable.');
            const template = parseLevelV2(await response.json());
            if (model.getSnapshot().revision !== revision) throw new Error('Your map changed while the example loaded. Open the example again when ready.');
            model.replace(template); model.upgradeMovingMechanisms(); setRegion(null); reportStatus('Opened a horizontal material example. Undo restores your previous map.');
          } catch (error) { reportError(error instanceof Error ? error.message : 'Could not open template.'); }
        }}>Open horizontal example · undoable</button>}
          </section>
        <div id="palette-panel" role="tabpanel" aria-label={search.trim() ? 'Search results' : undefined} aria-labelledby={search.trim() ? undefined : `palette-tab-${currentCategory}`}>
          {search.trim() ? (() => {
            const query = search.trim().toLowerCase()
            const terrain = TERRAIN.filter(([, label]) => label.toLowerCase().includes(query))
            const decor = availableDecorations.filter(kind => DECOR_LABELS[kind].toLowerCase().includes(query))
            const kinds = availableComponents.filter(kind => COMPONENTS[kind].label.toLowerCase().includes(query))
            return terrain.length || decor.length || kinds.length ? <>
              {(terrain.length > 0 || decor.length > 0) && <section className="palette-section"><h2>Building blocks / decor</h2><div className="tile-options">{terrain.map(([kind, label]) => <button key={kind} onClick={() => chooseMaterial('terrain', kind)}><MaterialIcon id={`terrain:${kind}`} /><span>{label}<small>Terrain</small></span></button>)}{decor.map(kind => <button key={kind} onClick={() => chooseMaterial(brush.layer === 'terrain' ? 'back' : brush.layer, kind)}><MaterialIcon id={`decoration:${kind}`} /><span>{DECOR_LABELS[kind]}<small>{brush.layer === 'front' ? 'In front' : 'Behind'}</small></span></button>)}</div></section>}
              {CATEGORIES.filter(([id]) => id !== 'building').map(([id, label]) => { const matches = kinds.filter(kind => COMPONENTS[kind].category === id); return matches.length ? <section className="palette-section" key={id}><h2>{label}<small>{matches.length}</small></h2>{renderComponents(matches, true)}</section> : null })}
            </> : <p className="palette-empty">No palette items match “{search.trim()}”.</p>
          })() : currentCategory === 'building' ? <section className="palette-section"><h2>Building blocks</h2><div className="layer-tabs" aria-label="Paint layer">{(['terrain', 'back', 'front'] as const).map(layer => <button key={layer} aria-pressed={brush.layer === layer} onClick={() => { setBrush(layer === 'terrain' ? { layer, value: 'solid' } : { layer, value: availableDecorations.includes('grass') ? 'grass' : 'none' }); chooseTool('brush') }}>{layer === 'terrain' ? 'Terrain' : layer === 'back' ? 'Behind' : 'In front'}</button>)}</div>
            <div className="tile-options">{brush.layer === 'terrain' ? TERRAIN.map(([kind, label]) => <button aria-pressed={tool !== 'place' && brush.value === kind} key={kind} onClick={() => chooseMaterial('terrain', kind)}><MaterialIcon id={`terrain:${kind}`} /><span>{label}</span></button>) : availableDecorations.map(kind => <button key={kind} aria-pressed={tool !== 'place' && brush.value === kind} onClick={() => chooseMaterial(brush.layer, kind)}><MaterialIcon id={`decoration:${kind}`} /><span>{DECOR_LABELS[kind]}</span></button>)}</div>
            {brush.layer !== 'terrain' && <p className="micro-copy">{availableDecorations.length === 1 ? 'Use None to clear decoration retained from an older map.' : 'Grass and fan need ground below and one clear tile around marks and devices. Crossed leaves are hidden in play.'}</p>}
          </section> : <section className="palette-section"><h2>{CATEGORIES.find(([id]) => id === currentCategory)?.[1]}</h2>{renderComponents(availableComponents.filter(kind => COMPONENTS[kind].category === currentCategory))}</section>}
        </div>
        {tool === 'place' && <section className="placement-settings" aria-label="Before placing component"><h2>{componentDefinition.label}</h2><p className="micro-copy">Choose its size before placing. Click the top-left cell of its footprint.</p><div className="field-pair"><NumberField label="Next width" value={placementSize.width} min={componentDefinition.width[0]} max={componentDefinition.width[1]} commit={width => editPlacementSize({ ...placementSize, width })} /><NumberField label="Next height" value={placementSize.height} min={componentDefinition.height[0]} max={componentDefinition.height[1]} commit={height => editPlacementSize({ ...placementSize, height })} /></div><p className="micro-copy" role="status">{placementSizeFeedback(component, placementSize, dimensions)}</p><div className="placement-size-actions"><button type="button" disabled={componentDefinition.width[0] > dimensions.width || componentDefinition.height[0] > dimensions.height} onClick={() => editPlacementSize({ width: Math.min(placementSize.width, dimensions.width), height: Math.min(placementSize.height, dimensions.height) })}>Fit size to map</button><button type="button" onClick={() => editPlacementSize(defaultPlacementSize(component))}>Default size</button></div>{componentDirectionGuidance(component) && <p className="micro-copy">{componentDirectionGuidance(component)}</p>}</section>}
        <p className="palette-footnote">{packLabel(snapshot.document.assetPackId)} · authoring preview<br />One grid. Many ways to play.</p>
        </div>
      </aside>
      <section className="stage-column" aria-label="Map workspace" onPointerUp={event => {
        // A click on an already selected entity keeps the same selection IDs.
        // Resolve the mounted sidebar after the canvas completes that gesture.
        if (viewport !== 'combined' || tool !== 'select' || !(event.target instanceof HTMLCanvasElement)) return
        const selected = model.getSnapshot().selectedIds
        if (selected.length) setSidePanel({ panel: 'details', selection: selected.join(',') })
      }}><div className="stage-heading"><span>Map</span><button className="map-size-entry" aria-pressed={boundaryEditing} onClick={() => { if (boundaryEditing) cancelResize(); else { setPaletteDrag(null); stageResize({ originX: 0, originY: 0, width: dimensions.width, height: dimensions.height }) } }}>Adjust map size</button><div>{(['grid', 'back', 'front', 'links', 'activation'] as const).map(layer => <label key={layer}><input type="checkbox" checked={layers[layer]} onChange={event => setLayers({ ...layers, [layer]: event.target.checked })} />{layer === 'back' ? 'Behind' : layer === 'front' ? 'In front' : layer === 'links' ? 'Signals' : layer === 'activation' ? 'Marked shores' : 'Grid'}</label>)}</div></div>
        <MapCanvas connection={connection.canvas} onConnectionTarget={connection.chooseTarget} model={model} snapshot={snapshot} tool={tool} brush={brush} component={component} placementSize={placementSize} readPlacementSize={() => placementSizesRef.current[component] ?? defaultPlacementSize(component)} clipboard={clipboard} region={region} layers={layers} resizePreview={visibleResizePreview} boundaryEditing={boundaryEditing} onResizeTarget={stageResize} onCancelResize={cancelResize} onApplyResize={() => applyResize()} resizeError={resizeError} paletteDrag={paletteDrag} onPaletteDragChange={setPaletteDrag} onPaletteDragEnd={consumed => { if (consumed) suppressPaletteClick.current = true; setPaletteDrag(null) }} onRegion={setRegion} onActivationPlaced={() => chooseTool('select')} report={reportError} run={run} />
        <div className="stage-guidance"><strong>{activeLabel}</strong><span>{connection.active ? 'Choose a highlighted target, then confirm the connection in Details. Escape cancels.' : HINTS[tool]}</span></div>
      </section>
      <Inspector connection={connection} inert={viewport === 'narrow' || (viewport === 'combined' && activeSidePanel !== 'details')} onHelp={setHelp} onFocusTitle={() => titleInput.current?.focus()} model={model} snapshot={snapshot} run={run} placingShore={tool === 'activation'} onPlaceShore={() => { setLayers(previous => ({ ...previous, activation: true })); chooseTool(tool === 'activation' ? 'select' : 'activation') }} resize={{ originX: resizeOriginX, originY: resizeOriginY, width: resizeWidth, height: resizeHeight, margin: resizeMargin, space: resizeSpace, boundaryEditing, revision: snapshot.revision, preview: visibleResizePreview, error: resizeDraftCurrent ? resizeError : '', onWidth: value => editResize('width', value), onHeight: value => editResize('height', value), onOriginX: value => editResize('originX', value), onOriginY: value => editResize('originY', value), onMargin: setResizeMargin, onSpace: setResizeSpace, onFit: fitContent, onAddSpace: addSpace, onBoundary: () => boundaryEditing ? cancelResize() : stageResize({ originX: 0, originY: 0, width: dimensions.width, height: dimensions.height }), onPreview: previewResize, onCancel: cancelResize, onApply: () => applyResize(), onFocus: id => { connection.cancel(); model.select([id]) } }} />
    </div>
    <footer className="workshop-status"><div className={`recovery-status is-${recovery.kind}`} role="status"><span aria-hidden="true">●</span>Browser recovery · {recovery.text}{recovery.kind === 'error' && <button type="button" onClick={() => { void draft.flush() }}>Retry browser recovery</button>}</div><span>{syncStatus ?? 'Browser sketchbook · no database sync'}</span></footer>
    {notice && <div className={`notice notice-${noticeRole}`} role={noticeRole}><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
    {themeChange && <ThemeChangeDialog model={model} profile={themeChange} revision={snapshot.revision} onCancel={() => setThemeChange(null)} onApply={preview => run(() => { model.applyThemeChange(preview); setThemeChange(null); chooseTool('brush'); setBrush({ layer: 'terrain', value: 'solid' }); setPaletteDrag(null); cancelResize() })} />}
    {resizeConfirmationOpen && visibleResizePreview && <div className="decision-backdrop"><section role="dialog" aria-modal="true" aria-labelledby="resize-confirm-title" {...resizeDialog}><h2 id="resize-confirm-title">Remove painted cells?</h2><p>Applying {visibleResizePreview.width} × {visibleResizePreview.height} at origin ({visibleResizePreview.originX}, {visibleResizePreview.originY}) will remove nonempty cells outside the proposed boundary.</p><ul><li>Terrain cells removed: {visibleResizePreview.cropped.terrain}</li><li>Rear decoration cells removed: {visibleResizePreview.cropped.back}</li><li>Front decoration cells removed: {visibleResizePreview.cropped.front}</li></ul><button onClick={() => setConfirmResize(false)}>Keep map</button><button className="primary-button" onClick={() => applyResize(true)}>Confirm resize</button></section></div>}
  </main>
}
