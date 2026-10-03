import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { COMPONENTS } from '@journalocracy/contracts'
import type { LevelEntity } from '@journalocracy/contracts'
import type { EditorModel, EntityGeometryPatch, EntityGeometryPreview } from '../core/editor-model'
import { entityResizeEdges, moveTrackPoint, resizeEntity, spaceGeometryHandles } from '../core/entity-geometry'
import type { BoundaryEdge } from '../core/resize-analysis'
import { TILE } from './viewport'
import type { Viewport } from './viewport'
import './entity-handles.css'

type Handle = { key: string; kind: 'move' } | { key: string; kind: 'size'; edge: BoundaryEdge } | { key: string; kind: 'track'; point: number }
interface Pending { handle: Handle; entity: LevelEntity; revision: number; dx: number; dy: number; patch: EntityGeometryPatch }
interface Drag extends Pending { pointer: number; clientX: number; clientY: number; scale: number }
export function EntityHandles({ entity, revision, view, model, onPreview, onActive, report }: { entity: LevelEntity; revision: number; view: Viewport; model: EditorModel; onPreview: (preview: EntityGeometryPreview | null) => void; onActive: (active: boolean) => void; report: (message: string) => void }) {
  const drag = useRef<Drag | null>(null), pending = useRef<Pending | null>(null)
  const [shown, setShown] = useState<EntityGeometryPreview | null>(null)
  const cancelRef = useRef(() => {})
  const cancel = useCallback(() => { drag.current = null; pending.current = null; setShown(null); onPreview(null); onActive(false) }, [onPreview, onActive])
  useEffect(() => { cancelRef.current = cancel }, [cancel])
  useEffect(() => { const blur = () => cancelRef.current(); window.addEventListener('blur', blur); return () => { window.removeEventListener('blur', blur); cancelRef.current() } }, [])
  useEffect(() => { if (pending.current && (pending.current.revision !== revision || pending.current.entity.id !== entity.id)) cancelRef.current() }, [revision, entity.id])
  const current = shown?.entity ?? entity
  const tile = TILE * view.scale
  const handles: Handle[] = [{ key: 'move', kind: 'move' }, ...entityResizeEdges(entity).map(edge => ({ key: `size-${edge}`, kind: 'size' as const, edge })), ...entity.track.map((_, point) => ({ key: `track-${point}`, kind: 'track' as const, point }))]
  const positions = spaceGeometryHandles(handles.map(handle => {
    if (handle.kind === 'move') return { key: handle.key, anchor: { x: view.x + (current.x + current.width / 2) * tile, y: view.y + (current.y + current.height / 2) * tile }, direction: { x: 0, y: -1 } }
    if (handle.kind === 'size') {
      const edge = handle.edge, dx = edge.includes('left') ? -1 : edge.includes('right') ? 1 : 0, dy = edge.includes('top') ? -1 : edge.includes('bottom') ? 1 : 0
      return { key: handle.key, anchor: { x: view.x + (current.x + (dx < 0 ? 0 : dx > 0 ? current.width : current.width / 2)) * tile, y: view.y + (current.y + (dy < 0 ? 0 : dy > 0 ? current.height : current.height / 2)) * tile }, direction: { x: dx, y: dy } }
    }
    const point = current.track[handle.point] ?? entity.track[handle.point]
    return { key: handle.key, anchor: { x: view.x + point.x * tile, y: view.y + point.y * tile }, direction: { x: 0, y: -1 } }
  }))
  function preview(next: Pending): EntityGeometryPreview {
    if (next.handle.kind !== 'move') return model.previewEntityGeometry(next.entity.id, next.patch)
    const moved = model.previewMove([next.entity.id], next.dx, next.dy)
    return moved.valid ? { valid: true, entity: moved.entities[0] } : { valid: false, reason: moved.reason, ...(moved.entities?.[0] ? { entity: moved.entities[0] } : {}) }
  }
  function stage(base: Pending, dx: number, dy: number) {
    const patch = base.handle.kind === 'size' ? resizeEntity(base.entity, base.handle.edge, dx, dy) : base.handle.kind === 'track' ? moveTrackPoint(base.entity, base.handle.point, dx, dy) : {}
    const next = { ...base, dx, dy, patch }; pending.current = next
    const shown = preview(next); setShown(shown); onPreview(shown)
    return next
  }
  function commit() {
    const next = pending.current
    if (!next) return
    if (model.getSnapshot().revision !== next.revision || model.getSnapshot().selectedIds.join(',') !== next.entity.id) { cancel(); return }
    const proposed = preview(next)
    cancel()
    if (!proposed.valid) { report(`Cannot adjust ${COMPONENTS[entity.kind].label}: ${proposed.reason}`); return }
    try {
      if (next.handle.kind === 'move') model.move([next.entity.id], next.dx, next.dy)
      else model.editEntity(next.entity.id, next.patch)
    } catch (error) { report(error instanceof Error ? error.message : 'The component could not be adjusted.') }
  }
  function update(event: ReactPointerEvent<HTMLButtonElement>) {
    const previous = drag.current
    if (!previous || event.pointerId !== previous.pointer) return
    stage(previous, Math.round((event.clientX - previous.clientX) / (TILE * previous.scale)), Math.round((event.clientY - previous.clientY) / (TILE * previous.scale)))
  }
  function end(event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) {
    if (drag.current?.pointer !== event.pointerId) return
    if (cancelled) cancel(); else { update(event); drag.current = null; onActive(false); commit() }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <div className="entity-handles" aria-label="Selected component geometry">
    <svg className="entity-handle-leaders" aria-hidden="true">{positions.map(position => <line key={position.key} x1={position.anchor.x} y1={position.anchor.y} x2={position.position.x} y2={position.position.y} />)}</svg>
    <span id="entity-geometry-hint" className="sr-only">Drag to move or resize. Arrow keys preview one tile, Shift and arrows ten tiles. Enter applies, Escape cancels.</span>
    {handles.map(handle => {
      const position = positions.find(item => item.key === handle.key)!.position
      const label = handle.kind === 'move' ? 'Move component' : handle.kind === 'size' ? `Resize component ${handle.edge}` : `Move track point ${handle.point + 1}${handle.point === 0 ? ' (start)' : handle.point === entity.track.length - 1 ? ' (end)' : ''}`
      const style = handle.kind === 'move' ? 'entity-move-handle' : handle.kind === 'size' ? `entity-size-${handle.edge}` : `entity-track-handle${handle.point === 0 ? ' is-start' : handle.point === entity.track.length - 1 ? ' is-end' : ''}`
      return <button key={handle.key} type="button" className={`entity-geometry-handle ${style}`} aria-label={label} aria-describedby="entity-geometry-hint" style={{ left: position.x, top: position.y }}
        onPointerDown={event => {
          if (event.button !== 0 || drag.current) return
          event.preventDefault(); event.stopPropagation(); event.currentTarget.focus(); cancel()
          const base: Drag = { handle, entity, revision, dx: 0, dy: 0, patch: {}, pointer: event.pointerId, clientX: event.clientX, clientY: event.clientY, scale: view.scale }
          drag.current = base; pending.current = base; onActive(true); event.currentTarget.setPointerCapture(event.pointerId)
        }} onPointerMove={update} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}
        onBlur={() => { if (!drag.current) cancel() }}
        onKeyDown={event => {
          if (event.metaKey || event.ctrlKey) { cancel(); return }
          if (event.altKey) return
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); return }
          if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); commit(); return }
          const step = event.shiftKey ? 10 : 1
          const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0, dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
          if (!dx && !dy) return
          event.preventDefault(); event.stopPropagation()
          const base = pending.current?.handle.key === handle.key ? pending.current : { handle, entity, revision, dx: 0, dy: 0, patch: {} }
          stage(base, base.dx + dx, base.dy + dy)
        }}><span aria-hidden="true">{handle.kind === 'move' ? <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v16M2 10h16M7 5l3-3 3 3M7 15l3 3 3-3M5 7l-3 3 3 3M15 7l3 3-3 3" /></svg> : handle.kind === 'size' ? handle.edge === 'left' || handle.edge === 'right' ? '↔' : '↕' : handle.point + 1}</span></button>
    })}
  </div>
}
