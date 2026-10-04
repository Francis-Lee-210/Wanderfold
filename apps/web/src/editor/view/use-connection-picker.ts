import { useMemo, useRef, useState } from 'react'
import { COMPONENTS } from '@journalocracy/contracts'
import type { SignalLink } from '@journalocracy/contracts'
import type { ConnectionPreview, EditorModel, EditorSnapshot } from '../core/editor-model'
import type { ConnectionOverlay } from './paper-renderer'

interface Selection { from: string; output: string; to: string; input: string; revision: number }
export interface ConnectionTarget { id: string; input: string; label: string }
export interface ConnectionPicker {
  active: boolean
  selection: Selection | null
  targets: readonly ConnectionTarget[]
  preview: ConnectionPreview | null
  canvas: ConnectionOverlay | null
  start: (from: string, output?: string) => void
  cancel: (restoreFocus?: boolean) => void
  chooseOutput: (output: string) => void
  chooseTarget: (to: string) => void
  chooseInput: (input: string) => void
  commit: () => void
}

/** Temporary UI state. Picking never changes the document, selection or history. */
export function useConnectionPicker(model: EditorModel, snapshot: EditorSnapshot, { onStart, onDone, report }: { onStart?: () => void; onDone?: () => void; report: (message: string) => void }): ConnectionPicker {
  const [pending, setPending] = useState<Selection | null>(null)
  const origin = useRef<HTMLElement | null>(null)
  const selection = pending && pending.revision === snapshot.revision && snapshot.selectedIds.length === 1 && snapshot.selectedIds[0] === pending.from ? pending : null
  const targets = useMemo(() => {
    if (!selection) return []
    const source = snapshot.document.entities.find(item => item.id === selection.from)
    const signal = source && COMPONENTS[source.kind].outputs[selection.output]
    if (!signal) return []
    return snapshot.document.entities.filter(item => item.id !== selection.from).flatMap(item => Object.entries(COMPONENTS[item.kind].inputs)
      .filter(([, type]) => type === signal)
      .map(([input]) => ({ id: item.id, input, label: `${COMPONENTS[item.kind].label} (${item.x}, ${item.y})` })))
  }, [snapshot.document, selection])
  const candidate: Omit<SignalLink, 'id'> | null = selection?.to && selection.input ? { from: selection.from, output: selection.output, to: selection.to, input: selection.input } : null
  const preview = useMemo(() => selection?.to && selection.input && snapshot.document.entities.some(item => item.id === selection.to) ? model.previewConnection({ from: selection.from, output: selection.output, to: selection.to, input: selection.input }) : null, [model, snapshot.document, selection])
  function cancel(restoreFocus = false) {
    setPending(null)
    if (restoreFocus && origin.current?.isConnected) origin.current.focus({ preventScroll: true })
  }
  function start(from: string, output?: string) {
    const source = model.getSnapshot().document.entities.find(item => item.id === from)
    if (!source) return
    const ports = Object.keys(COMPONENTS[source.kind].outputs)
    if (!ports.length || output && !ports.includes(output)) return
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    onStart?.()
    model.select([from])
    setPending({ from, output: output ?? ports[0], to: '', input: '', revision: model.getSnapshot().revision })
  }
  function chooseTarget(to: string) {
    if (!selection) return
    const inputs = targets.filter(target => target.id === to).map(target => target.input)
    if (to && !inputs.length) { report('Choose a highlighted object with a compatible input.'); return }
    setPending({ ...selection, to, input: inputs.length === 1 ? inputs[0] : '' })
  }
  function commit() {
    const current = model.getSnapshot()
    if (!selection || current.revision !== selection.revision || current.selectedIds.length !== 1 || current.selectedIds[0] !== selection.from) { cancel(); report('The map changed. Start the connection again.'); return }
    if (!candidate) return
    const checked = model.previewConnection(candidate)
    if (!checked.valid) { report(checked.reason); return }
    if (checked.alreadyConnected) return
    try { model.connect(candidate); cancel(true); onDone?.() }
    catch (error) { report(error instanceof Error ? error.message : 'The connection could not be applied.') }
  }
  return {
    active: !!selection, selection, targets, preview,
    canvas: selection ? { sourceId: selection.from, targetIds: [...new Set(targets.map(target => target.id))], targetId: selection.to || null, valid: preview?.valid } : null,
    start, cancel, chooseTarget, commit,
    chooseOutput: output => { if (selection) setPending({ ...selection, output, to: '', input: '' }) },
    chooseInput: input => { if (selection) setPending({ ...selection, input }) },
  }
}
