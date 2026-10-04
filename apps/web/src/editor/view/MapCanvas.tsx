import { loadRoundDoorPack } from '../../art/round-door-pack'
import { loadAlpinePack } from '../../art/alpine-pack'
import { subscribeAlpineModules } from '../../art/alpine-modules'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { COMPONENTS, markedShoreBounds } from '@journalocracy/contracts'
import type { ComponentKind, GridPoint, GridRect, LevelEntity } from '@journalocracy/contracts'
import { EditorModel } from '../core/editor-model'
import type { EditorClipboard, EditorSnapshot, PaintBrush, EntityGeometryPreview } from '../core/editor-model'
import type { PlacementSize } from '../core/placement-config'
import type { ResizeAnalysis, ResizeTarget } from '../core/resize-analysis'
import { contains, gridLine, gridRectangle, rectangleCells } from '../core/grid'
import { fitViewport, gridPoint, zoomViewport, OVERVIEW_ZOOM } from './viewport'
import type { SurfaceSize, Viewport } from './viewport'
import { renderMap } from './map-renderer'
import { drawUnavailableAppearance } from '../../art/unavailable-art'
import './map-artwork-feedback.css'
import type { ConnectionOverlay } from './map-renderer'
import { BoundaryHandles } from './BoundaryHandles'
import { EntityHandles } from './EntityHandles'
import { loadGouachePack } from '../../art/gouache-pack'
import { sharedMechanismRoles } from '../../art/themed-mechanisms'

export type EditorTool = 'select' | 'brush' | 'line' | 'rectangle' | 'fill' | 'erase' | 'pan' | 'place' | 'paste' | 'activation'
export interface Layers { grid: boolean; back: boolean; front: boolean; links: boolean; activation: boolean }
export interface PaletteDrag { kind: ComponentKind; size?: PlacementSize; pointerId: number; startX: number; startY: number; clientX: number; clientY: number; sourceRevision: number; active: boolean }
function footprintDescription(entity: LevelEntity): string {
  const details = [`Body ${entity.width} × ${entity.height}.`]
  if (entity.track.length) details.push(`Track ${entity.track.map(point => `${point.x}, ${point.y}`).join(' to ')}.`)
  const area = markedShoreBounds(entity)
  if (area) details.push(`Marked shore ${area.width} × ${area.height}.`)
  return details.join(' ')
}
interface Gesture {
  id: number; tool: EditorTool; start: GridPoint; last: GridPoint; points: GridPoint[]
  origin: GridPoint; view: Viewport; revision: number; moveIds: readonly string[]; extend: boolean
}
interface Props {
  model: EditorModel; snapshot: EditorSnapshot; tool: EditorTool; brush: PaintBrush; component: ComponentKind
  placementSize?: PlacementSize
  readPlacementSize?: () => PlacementSize
  clipboard: EditorClipboard | null; region: GridRect | null; layers: Layers; resizePreview: (ResizeAnalysis & { sourceRevision?: number }) | null
  boundaryEditing?: boolean; onResizeTarget?: (target: ResizeTarget) => void; onCancelResize?: () => void; onApplyResize?: () => void; resizeError?: string
  paletteDrag: PaletteDrag | null; onPaletteDragChange: (drag: PaletteDrag | null) => void; onPaletteDragEnd: (consumed: boolean) => void
  onRegion: (region: GridRect | null) => void; onActivationPlaced: () => void; report: (message: string) => void; run: (action: () => unknown) => void
  connection?: ConnectionOverlay | null; onConnectionTarget?: (id: string) => void
}
export function MapCanvas({ model, snapshot, tool, brush, component, placementSize, readPlacementSize, clipboard, region, layers, resizePreview, boundaryEditing, onResizeTarget, onCancelResize, onApplyResize, resizeError, paletteDrag, onPaletteDragChange, onPaletteDragEnd, onRegion, onActivationPlaced, report, run, connection, onConnectionTarget }: Props) {
  const host = useRef<HTMLDivElement>(null); const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<SurfaceSize>({ width: 800, height: 600 })
  const [manualView, setManualView] = useState<Viewport | null>(null)
  const [hover, setHover] = useState<GridPoint | null>(null)
  const [dragLocal, setDragLocal] = useState<GridPoint | null>(null)
  const [gesture, setGesture] = useState<Gesture | null>(null)
  const active = useRef<Gesture | null>(null)
  const geometryActive = useRef(false)
  const [geometryPreview, setGeometryPreview] = useState<EntityGeometryPreview | null>(null)
  const selectedEntity = snapshot.selectedIds.length === 1 ? snapshot.document.entities.find(item => item.id === snapshot.selectedIds[0]) : undefined
  const [artRevision, setArtRevision] = useState(0)
  const [artAttempt, setArtAttempt] = useState(0)
  const [failedArtworkKey, setFailedArtworkKey] = useState<string | null>(null)
  const artworkKey = sharedMechanismRoles(snapshot.document, false, [
    ...(tool === 'place' ? [component] : []), ...(paletteDrag ? [paletteDrag.kind] : []),
    ...(tool === 'paste' && clipboard ? clipboard.entities.map(entity => entity.kind) : []),
  ]).join('|')
  const loadKey = `${snapshot.document.assetPackId}:${artworkKey}`
  const artworkFailed = failedArtworkKey === loadKey
  useEffect(() => subscribeAlpineModules(error => { if (error) report(error.message); else setArtRevision(value => value + 1) }), [report])
  useEffect(() => {
    if (!canvas.current?.getContext('2d')) return
    if (!['glowworm-gouache-v1','alpine-gouache-v1','round-door-gouache-v1'].includes(snapshot.document.assetPackId)) return
    let alive = true
    const roles = artworkKey ? artworkKey.split('|') : []
    void (snapshot.document.assetPackId === 'round-door-gouache-v1' ? loadRoundDoorPack(roles) : snapshot.document.assetPackId === 'alpine-gouache-v1' ? loadAlpinePack(roles) : loadGouachePack(roles)).then(() => { if (alive) { setFailedArtworkKey(null); setArtRevision(v => v + 1) } }).catch(() => { if (alive) setFailedArtworkKey(loadKey) })
    return () => { alive = false }
  }, [snapshot.document.assetPackId, artworkKey, loadKey, artAttempt])
  const dragRef = useRef(paletteDrag)
  useEffect(() => { dragRef.current = paletteDrag }, [paletteDrag])
  const view = manualView ?? fitViewport(size, snapshot.document.dimensions.width, snapshot.document.dimensions.height)
  const freezeGeometryView = useCallback((value: boolean) => {
    geometryActive.current = value
    // Pin the fit transform too: a window/sidebar resize must not rescale a
    // pointer gesture halfway through its baseline grid calculation.
    if (value) setManualView(previous => previous ?? view)
  }, [view])
  const paletteLocal = useCallback((clientX: number, clientY: number): GridPoint | null => {
    const rect = canvas.current?.getBoundingClientRect()
    if (!rect || clientX < rect.left || clientY < rect.top || clientX >= rect.right || clientY >= rect.bottom) return null
    return { x: clientX - rect.left, y: clientY - rect.top }
  }, [])
  const palettePoint = useCallback((clientX: number, clientY: number): GridPoint | null => {
    const local = paletteLocal(clientX, clientY)
    return local ? gridPoint(local, view) : null
  }, [paletteLocal, view])
  const dragPoint = paletteDrag?.active && dragLocal ? gridPoint(dragLocal, view) : null
  const dragPreview = dragPoint && paletteDrag ? model.previewPlacement(paletteDrag.kind, dragPoint, paletteDrag.size) : null
  const clickPreview = !connection && !paletteDrag && tool === 'place' && hover ? model.previewPlacement(component, hover, placementSize) : null
  const movePreview = gesture?.moveIds.length ? model.previewMove(gesture.moveIds, gesture.last.x - gesture.start.x, gesture.last.y - gesture.start.y) : null
  const footprint = dragPreview?.entity ? ` ${footprintDescription(dragPreview.entity)}` : ''
  useEffect(() => {
    if (!paletteDrag) return
    const moving = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      const active = drag.active || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 5
      if (!active && event.clientX === drag.clientX && event.clientY === drag.clientY) return
      const next = { ...drag, clientX: event.clientX, clientY: event.clientY, active }
      dragRef.current = next; setDragLocal(active ? paletteLocal(event.clientX, event.clientY) : null); onPaletteDragChange(next)
    }
    const ending = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      if (drag.active && !boundaryEditing) {
        const point = palettePoint(event.clientX, event.clientY)
        if (point) {
          // Always use the current document and the release coordinate, even if
          // the map or viewport changed after the last preview frame.
          const changed = model.getSnapshot().revision !== drag.sourceRevision
          const current = model.previewPlacement(drag.kind, point, drag.size)
          if (current.valid) run(() => {
            model.place(drag.kind, point, drag.size)
            canvas.current?.focus({ preventScroll: true })
          })
          else report(`Cannot place ${COMPONENTS[drag.kind].label} here: ${changed ? 'The map changed during this drag. ' : ''}${current.reason}`)
        }
      }
      dragRef.current = null; onPaletteDragEnd(drag.active)
    }
    const cancel = () => { if (dragRef.current) { dragRef.current = null; onPaletteDragEnd(true) } }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); cancel() } }
    window.addEventListener('pointermove', moving)
    window.addEventListener('pointerup', ending)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', escape, true)
    return () => { window.removeEventListener('pointermove', moving); window.removeEventListener('pointerup', ending); window.removeEventListener('pointercancel', cancel); window.removeEventListener('blur', cancel); window.removeEventListener('keydown', escape, true) }
  }, [paletteDrag, paletteLocal, palettePoint, model, onPaletteDragChange, onPaletteDragEnd, report, run, boundaryEditing])
  useEffect(() => {
    const node = host.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setSize({ width: Math.max(1, entry.contentRect.width), height: Math.max(1, entry.contentRect.height) }))
    observer.observe(node); return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const node = canvas.current; const ctx = node?.getContext('2d')
    if (!node || !ctx) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    node.width = Math.round(size.width * ratio); node.height = Math.round(size.height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    const selected = gesture?.tool === 'select' && !gesture.moveIds.length ? gridRectangle(gesture.start, gesture.last) : region
    let points: readonly GridPoint[] = []
    if (gesture && ['brush', 'erase'].includes(gesture.tool)) points = gesture.points
    if (gesture?.tool === 'line') points = gridLine(gesture.start, gesture.last)
    if (gesture?.tool === 'rectangle') points = rectangleCells(gridRectangle(gesture.start, gesture.last))
    const activation = snapshot.selectedIds.length === 1 ? snapshot.document.entities.find(item => item.id === snapshot.selectedIds[0])?.activation : null
    if (artworkFailed) drawUnavailableAppearance(ctx, size, 'Artwork unavailable · use Retry artwork')
    else renderMap(ctx, size, view, snapshot.document, { ...layers, selectedIds: snapshot.selectedIds, hover: paletteDrag ? null : hover, region: selected,
      points, connection, placement: dragPreview?.entity ? { entity: dragPreview.entity, valid: dragPreview.valid } : clickPreview?.entity ? { entity: clickPreview.entity, valid: clickPreview.valid } : null,
      activationPlacement: tool === 'activation' && hover && activation ? { ...activation, ...hover } : null,
      move: geometryPreview?.entity && selectedEntity ? { ids: [selectedEntity.id], dx: 0, dy: 0, entities: [geometryPreview.entity], valid: geometryPreview.valid } : gesture?.moveIds.length && movePreview ? { ids: gesture.moveIds, dx: gesture.last.x - gesture.start.x, dy: gesture.last.y - gesture.start.y, entities: movePreview.valid ? movePreview.entities : undefined, valid: movePreview.valid } : undefined })
    if (dragPoint && dragPreview && !dragPreview.valid && !dragPreview.entity) {
      ctx.save(); ctx.strokeStyle = '#aa5250'; ctx.fillStyle = '#aa525044'; ctx.lineWidth = 3; ctx.fillRect(view.x + dragPoint.x * 32 * view.scale, view.y + dragPoint.y * 32 * view.scale, 32 * view.scale, 32 * view.scale); ctx.strokeRect(view.x + dragPoint.x * 32 * view.scale, view.y + dragPoint.y * 32 * view.scale, 32 * view.scale, 32 * view.scale); ctx.restore()
    }
    if (resizePreview) {
      const tile = 32 * view.scale
      const old = snapshot.document.dimensions
      ctx.save()
      const proposed = { x: resizePreview.originX, y: resizePreview.originY, width: resizePreview.width, height: resizePreview.height }
      const committed = { x: 0, y: 0, width: old.width, height: old.height }
      const outside = (area: GridRect, inside: GridRect, colour: string) => {
        const left = Math.max(area.x, inside.x), top = Math.max(area.y, inside.y), right = Math.min(area.x + area.width, inside.x + inside.width), bottom = Math.min(area.y + area.height, inside.y + inside.height)
        ctx.fillStyle = colour
        const fill = (x: number, y: number, width: number, height: number) => { if (width > 0 && height > 0) ctx.fillRect(view.x + x*tile, view.y + y*tile, width*tile, height*tile) }
        if (left >= right || top >= bottom) { fill(area.x, area.y, area.width, area.height); return }
        fill(area.x, area.y, area.width, top - area.y)
        fill(area.x, bottom, area.width, area.y + area.height - bottom)
        fill(area.x, top, left - area.x, bottom - top)
        fill(right, top, area.x + area.width - right, bottom - top)
      }
      outside(committed, proposed, '#aa52504d'); outside(proposed, committed, '#5c8b7a38')
      ctx.setLineDash([7, 5]); ctx.lineWidth = 2; ctx.strokeStyle = '#223c42'
      ctx.strokeRect(view.x + resizePreview.originX*tile, view.y + resizePreview.originY*tile, resizePreview.width * tile, resizePreview.height * tile)
      ctx.setLineDash([])
      ctx.fillStyle = '#aa525055'; ctx.strokeStyle = '#aa5250'; ctx.lineWidth = 2
      for (const blocker of resizePreview.blockers) {
        const { x, y, width, height } = blocker.location
        const focused = snapshot.selectedIds.includes(blocker.entityId)
        ctx.strokeStyle = focused ? '#eab85f' : '#aa5250'
        ctx.lineWidth = focused ? 4 : 2
        ctx.fillRect(view.x + x * tile, view.y + y * tile, width * tile, height * tile)
        ctx.strokeRect(view.x + x * tile, view.y + y * tile, width * tile, height * tile)
      }
      ctx.restore()
    }
  }, [size, view, snapshot, layers, hover, gesture, region, tool, component, resizePreview, paletteDrag, dragPoint, dragPreview, clickPreview, movePreview, artRevision, artworkFailed, geometryPreview, selectedEntity, connection])
  useEffect(() => {
    const node = canvas.current
    if (!node) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      if (active.current || geometryActive.current) return
      const rect = node.getBoundingClientRect()
      if (event.ctrlKey || event.metaKey) setManualView(current => zoomViewport(current ?? view, Math.exp(-event.deltaY * .003), { x: event.clientX - rect.left, y: event.clientY - rect.top }))
      else setManualView(current => { const previous = current ?? view; return { ...previous, x: previous.x - event.deltaX, y: previous.y - event.deltaY } })
    }
    node.addEventListener('wheel', wheel, { passive: false }); return () => node.removeEventListener('wheel', wheel)
  }, [view])
  useEffect(() => {
    const cancel = () => { active.current = null; setGesture(null) }
    window.addEventListener('blur', cancel)
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel() }
    window.addEventListener('keydown', escape)
    return () => { window.removeEventListener('blur', cancel); window.removeEventListener('keydown', escape) }
  }, [])
  function local(event: ReactPointerEvent<HTMLCanvasElement>) { const rect = event.currentTarget.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top } }
  function inMap(point: GridPoint) { return point.x >= 0 && point.y >= 0 && point.x < snapshot.document.dimensions.width && point.y < snapshot.document.dimensions.height }
  function clamped(point: GridPoint): GridPoint { return { x: Math.max(0, Math.min(snapshot.document.dimensions.width - 1, point.x)), y: Math.max(0, Math.min(snapshot.document.dimensions.height - 1, point.y)) } }
  function down(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (active.current || geometryActive.current || (event.button !== 0 && event.button !== 1)) return
    event.preventDefault(); event.currentTarget.focus()
    const screen = local(event); const point = gridPoint(screen, view); const action = event.button === 1 ? 'pan' : tool
    if (connection && event.button === 0) {
      const hit = inMap(point) ? model.entitiesAt(point).find(item => connection.targetIds.includes(item.id)) : undefined
      if (hit) onConnectionTarget?.(hit.id)
      else report('Choose a highlighted destination, or use the destination selector in Details.')
      return
    }
    if (boundaryEditing && action !== 'pan') return
    if (action !== 'pan' && !inMap(point)) return
    if (action === 'fill') { run(() => model.fill(point, brush)); return }
    if (action === 'place') { run(() => model.place(component, point, readPlacementSize?.() ?? placementSize)); onRegion(null); return }
    if (action === 'paste') { run(() => { if (!clipboard) throw new Error('Copy a selection first.'); model.paste(clipboard, point) }); onRegion(null); return }
    if (action === 'activation') {
      run(() => { model.placeMarkedShore(snapshot.selectedIds.length === 1 ? snapshot.selectedIds[0] : '', point); onActivationPlaced() }); return
    }
    let moveIds: readonly string[] = []
    if (action === 'select') {
      const hit = model.entitiesAt(point)[0]
      onRegion(null)
      if (hit) {
        const ids = snapshot.selectedIds
        if (event.shiftKey) model.select(ids.includes(hit.id) ? ids.filter(id => id !== hit.id) : [...ids, hit.id])
        else if (!ids.includes(hit.id)) model.select([hit.id])
        moveIds = model.getSnapshot().selectedIds
      } else if (!event.shiftKey) model.select([])
    }
    const next: Gesture = { id: event.pointerId, tool: action, start: point, last: point, points: [point], origin: screen, view, revision: snapshot.revision, moveIds, extend: event.shiftKey }
    active.current = next; setGesture(next); event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: ReactPointerEvent<HTMLCanvasElement>) {
    const screen = local(event); const raw = gridPoint(screen, view); const point = clamped(raw)
    setHover(inMap(raw) ? raw : null)
    const previous = active.current
    if (!previous || event.pointerId !== previous.id) return
    if (previous.tool === 'pan') { setManualView({ ...previous.view, x: previous.view.x + screen.x - previous.origin.x, y: previous.view.y + screen.y - previous.origin.y }); return }
    if (point.x === previous.last.x && point.y === previous.last.y) return
    const points = ['brush', 'erase'].includes(previous.tool) ? [...previous.points, ...gridLine(previous.last, point).slice(1)] : previous.points
    if (points.length > 16384) { active.current = null; setGesture(null); report('Stroke cancelled: use shorter strokes on large maps.'); return }
    const next = { ...previous, last: point, points }; active.current = next; setGesture(next)
  }
  function end(event: ReactPointerEvent<HTMLCanvasElement>, cancelled = false) {
    const previous = active.current
    if (!previous || previous.id !== event.pointerId) return
    active.current = null; setGesture(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (cancelled || previous.tool === 'pan') return
    run(() => {
      if (model.getSnapshot().revision !== previous.revision) throw new Error('Map changed during this gesture. Try the gesture again.')
      const { start } = previous
      // A pointer may be released at a new cell before the final move event.
      const last = clamped(gridPoint(local(event), previous.view))
      const points = [...previous.points, ...gridLine(previous.last, last).slice(1)]
      if (previous.tool === 'brush') model.paint(points, brush)
      else if (previous.tool === 'line') model.paint([start, last], brush, 'Paint line')
      else if (previous.tool === 'rectangle') model.paintRectangle(gridRectangle(start, last), brush)
      else if (previous.tool === 'erase') model.erase(points, brush.layer)
      else if (previous.tool === 'select') {
        if (previous.moveIds.length) model.move(previous.moveIds, last.x - start.x, last.y - start.y)
        else {
          const area = gridRectangle(start, last); onRegion(area)
          const ids = snapshot.document.entities.filter(item => contains(area, item) && contains(area, { x: item.x + item.width - 1, y: item.y + item.height - 1 })).map(item => item.id)
          model.select(previous.extend ? [...model.getSnapshot().selectedIds, ...ids] : ids)
        }
      }
    })
  }
  return <div className="map-surface" ref={host}>
    <canvas ref={canvas} tabIndex={0} aria-label="Level map canvas" className={`map-canvas tool-${tool}`} style={{ width: size.width, height: size.height }}
      onPointerDown={down} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)} onPointerLeave={() => { if (!active.current) setHover(null) }} />
    {boundaryEditing && onResizeTarget && onCancelResize && <BoundaryHandles target={resizePreview ?? { originX: 0, originY: 0, ...snapshot.document.dimensions }} view={view} hasPreview={!!resizePreview} revision={snapshot.revision} onTarget={onResizeTarget} onCancel={onCancelResize} onApply={onApplyResize} onActive={freezeGeometryView} fixedWidth={!!snapshot.document.alpineBackground} />}
    {!connection && !boundaryEditing && !paletteDrag && !gesture && tool === 'select' && selectedEntity && <EntityHandles key={selectedEntity.id} entity={selectedEntity} revision={snapshot.revision} view={view} model={model} onPreview={setGeometryPreview} onActive={freezeGeometryView} report={report} />}
    {artworkFailed && <div className="map-artwork-feedback" role="alert"><span>Artwork unavailable.</span><button type="button" onClick={() => setArtAttempt(value => value + 1)}>Retry artwork</button></div>}
    <div className="canvas-caption"><span>THE STAGE</span><span>{snapshot.document.dimensions.width} × {snapshot.document.dimensions.height} tiles · 32 px</span></div>
    {connection && <div className="connection-canvas-caption" role="status">{connection.valid === false ? 'Connection blocked · review the reason in Details.' : connection.targetId ? 'Destination selected · confirm the connection in Details.' : 'Choose a dashed destination on the map or in Details. Escape cancels.'}</div>}
    {boundaryEditing && <div className="resize-canvas-actions" aria-label="Map resize preview"><span>{resizePreview ? `${resizePreview.width} × ${resizePreview.height} tiles${resizePreview.blockerCount ? ` · ${resizePreview.blockerCount} blocked` : ''}` : 'Drag an edge or corner to change map size'}</span><button className="primary-button" disabled={!resizePreview || (!!resizePreview.blockerCount && (resizePreview.sourceRevision === undefined || resizePreview.sourceRevision === snapshot.revision))} onClick={onApplyResize}>Apply</button><button onClick={onCancelResize}>Cancel</button>{resizeError && <span role="alert">{resizeError}</span>}{!!resizePreview?.blockers.length && <span role="alert">{resizePreview.blockers[0].label} at ({resizePreview.blockers[0].location.x}, {resizePreview.blockers[0].location.y}): {resizePreview.blockers[0].reason}</span>}</div>}
    {geometryPreview && <div className={`geometry-canvas-caption${geometryPreview.valid ? '' : ' is-invalid'}`} role="status">{geometryPreview.valid ? `${COMPONENTS[geometryPreview.entity.kind].label}: ${geometryPreview.entity.width} × ${geometryPreview.entity.height} · release or Enter to apply` : `Cannot adjust: ${geometryPreview.reason}`}</div>}
    {paletteDrag?.active && <div className={`palette-drag-caption${dragPreview && !dragPreview.valid ? ' is-invalid' : ''}`} role="status" aria-live="polite">{dragPoint ? dragPreview?.valid ? `Drop to place ${COMPONENTS[paletteDrag.kind].label} at ${dragPreview.entity.x}, ${dragPreview.entity.y}.${footprint}` : `Cannot place ${COMPONENTS[paletteDrag.kind].label} here: ${dragPreview?.reason ?? 'Invalid location.'}` : 'Move over the map to place this component.'}</div>}
    {!paletteDrag && clickPreview && component.startsWith('spike') && <div className={`palette-drag-caption${!clickPreview.valid ? ' is-invalid' : ''}`} role="status" aria-live="polite">{clickPreview.valid ? `Click to place ${COMPONENTS[component].label} at ${clickPreview.entity.x}, ${clickPreview.entity.y}.` : `Cannot place ${COMPONENTS[component].label} here: ${clickPreview.reason}`}</div>}
    {movePreview && <div className={`palette-drag-caption${!movePreview.valid ? ' is-invalid' : ''}`} role="status" aria-live="polite">{movePreview.valid ? movePreview.entities.length === 1 ? `Release to move ${COMPONENTS[movePreview.entities[0].kind].label} to ${movePreview.entities[0].x}, ${movePreview.entities[0].y}.` : `Release to move ${movePreview.entities.length} components together.` : `Cannot move here: ${movePreview.reason}`}</div>}
    <div className="viewport-controls"><span aria-live="off">{hover ? `${hover.x}, ${hover.y}` : '—, —'}</span>
      <button aria-label="Zoom out" onClick={() => { if (!geometryActive.current) setManualView(zoomViewport(view, .8, { x: size.width / 2, y: size.height / 2 })) }}>−</button>
      <span>{view.scale < .01 ? (view.scale * 100).toFixed(1) : Math.round(view.scale * 100)}%</span>
      <button aria-label="Zoom in" onClick={() => { if (!geometryActive.current) setManualView(zoomViewport(view, 1.25, { x: size.width / 2, y: size.height / 2 })) }}>+</button>
      <button onClick={() => { if (!geometryActive.current) setManualView(null) }}>Fit map</button>
      {view.scale < OVERVIEW_ZOOM && <span role="status">Overview · zoom in for detail</span>}
    </div>
  </div>
}
