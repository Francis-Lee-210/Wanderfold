import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { moveBoundary } from '../core/resize-analysis'
import type { BoundaryEdge, ResizeTarget } from '../core/resize-analysis'
import { TILE } from './viewport'
import type { Viewport } from './viewport'
import './boundary-handles.css'

const EDGES: readonly BoundaryEdge[] = ['top-left', 'top', 'top-right', 'left', 'right', 'bottom-left', 'bottom', 'bottom-right']
interface Drag { id: number; edge: BoundaryEdge; x: number; y: number; scale: number; target: ResizeTarget; hadPreview: boolean }
export function BoundaryHandles({ target, view, hasPreview, onTarget, onCancel, fixedWidth = false }: { target: ResizeTarget; view: Viewport; hasPreview: boolean; onTarget: (target: ResizeTarget) => void; onCancel: () => void; fixedWidth?: boolean }) {
  const drag = useRef<Drag | null>(null)
  function cancelDrag() {
    const previous = drag.current; drag.current = null
    if (!previous) return
    if (previous.hadPreview) onTarget(previous.target); else onCancel()
  }
  useEffect(() => {
    const blur = () => {
      const previous = drag.current; drag.current = null
      if (!previous) return
      if (previous.hadPreview) onTarget(previous.target); else onCancel()
    }
    window.addEventListener('blur', blur)
    return () => window.removeEventListener('blur', blur)
  }, [onTarget, onCancel])
  function update(event: ReactPointerEvent<HTMLButtonElement>) {
    const previous = drag.current
    if (!previous || previous.id !== event.pointerId) return
    const dx = Math.round((event.clientX - previous.x) / (TILE * previous.scale)), dy = Math.round((event.clientY - previous.y) / (TILE * previous.scale))
    onTarget(moveBoundary(previous.target, previous.edge, dx, dy))
  }
  function end(event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) {
    if (drag.current?.id !== event.pointerId) return
    if (cancelled) cancelDrag(); else { update(event); drag.current = null }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <div className="boundary-handles" aria-label="Map boundary handles">
    <span id="boundary-keyboard-hint" className="sr-only">Drag or use arrow keys to move this boundary by one tile. Hold Shift for ten tiles. Escape cancels the preview. Apply resize commits it.</span>
    {EDGES.filter(edge => !fixedWidth || edge === 'top' || edge === 'bottom').map(edge => {
      const x = target.originX + (edge.includes('left') ? 0 : edge.includes('right') ? target.width : target.width / 2)
      const y = target.originY + (edge.includes('top') ? 0 : edge.includes('bottom') ? target.height : target.height / 2)
      return <button key={edge} type="button" className={`boundary-handle boundary-${edge}`} aria-label={`Resize ${edge} boundary`} aria-describedby="boundary-keyboard-hint"
        style={{ left: view.x + x*TILE*view.scale, top: view.y + y*TILE*view.scale }}
        onPointerDown={event => {
          if (event.button !== 0 || drag.current) return
          event.preventDefault(); event.stopPropagation(); event.currentTarget.focus()
          drag.current = { id: event.pointerId, edge, x: event.clientX, y: event.clientY, scale: view.scale, target, hadPreview: hasPreview }
          event.currentTarget.setPointerCapture(event.pointerId)
        }} onPointerMove={update} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}
        onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (drag.current) cancelDrag(); else onCancel(); return }
          if (event.ctrlKey || event.metaKey || event.altKey) return
          const step = event.shiftKey ? 10 : 1
          const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
          const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
          if ((!dx || (!edge.includes('left') && !edge.includes('right'))) && (!dy || (!edge.includes('top') && !edge.includes('bottom')))) return
          event.preventDefault(); event.stopPropagation(); onTarget(moveBoundary(target, edge, dx, dy))
        }}><span aria-hidden="true">{edge === 'left' || edge === 'right' ? '↔' : edge === 'top' || edge === 'bottom' ? '↕' : edge === 'top-left' || edge === 'bottom-right' ? '⤡' : '⤢'}</span></button>
    })}
  </div>
}
