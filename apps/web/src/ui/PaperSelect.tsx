import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './paper-select.css'

type Option = { value: string; label: string; disabled: boolean; hidden: boolean }
type Props = {
  'aria-label': string
  'aria-describedby'?: string
  value: string | number
  onChange: (event: { target: { value: string } }) => void
  children: ReactNode
  disabled?: boolean
  autoFocus?: boolean
  name?: string
  id?: string
}

function textOf(node: ReactNode): string {
  return Children.toArray(node).map(child => isValidElement<{ children?: ReactNode }>(child) ? textOf(child.props.children) : String(child)).join('')
}

/** A select-only combobox. Its popup stays in the owning dialog's top layer. */
export function PaperSelect({ value, onChange, children, disabled, autoFocus, name, id, ...aria }: Props) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const listId = `${controlId}-list`
  const options: Option[] = Children.toArray(children).filter(isValidElement).map(child => {
    const props = child.props as { value?: string | number; children: ReactNode; disabled?: boolean; hidden?: boolean }
    const label = textOf(props.children)
    return { label, value: String(props.value ?? label), disabled: !!props.disabled, hidden: !!props.hidden }
  })
  const selected = options.findIndex(option => option.value === String(value))
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selected)
  const [position, setPosition] = useState<CSSProperties>({})
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const search = useRef({ text: '', time: 0 })
  const [portal, setPortal] = useState<HTMLElement>(document.body)
  const enabled = (index: number) => options[index] && !options[index].disabled && !options[index].hidden
  const close = () => setOpen(false)
  const choose = (index: number) => {
    if (!enabled(index) || trigger.current?.matches(':disabled')) return
    onChange({ target: { value: options[index].value } })
    close()
    trigger.current?.focus({ preventScroll: true })
  }
  const reveal = () => {
    if (trigger.current?.matches(':disabled')) return
    setPortal(trigger.current?.closest<HTMLElement>('dialog, [role="dialog"]') ?? document.body)
    setActive(enabled(selected) ? selected : options.findIndex((_, index) => enabled(index)))
    setOpen(true)
  }
  useLayoutEffect(() => {
    if (!open) return
    const align = () => {
      const rect = trigger.current?.getBoundingClientRect()
      if (!rect) return
      const below = innerHeight - rect.bottom - 12
      const above = rect.top - 12
      const up = below < Math.min(260, options.length * 42 + 12) && above > below
      setPosition({ left: Math.max(8, Math.min(rect.left, innerWidth - Math.max(rect.width, 200) - 8)), width: Math.min(Math.max(rect.width, 200), innerWidth - 16), maxHeight: Math.max(60, Math.min(320, up ? above : below)), ...(up ? { bottom: innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }) })
    }
    align()
    window.addEventListener('resize', align)
    // Close on container scrolling rather than leave a detached floating menu.
    const scroll = (event: Event) => { if (!popup.current?.contains(event.target as Node)) close() }
    window.addEventListener('scroll', scroll, true)
    return () => { window.removeEventListener('resize', align); window.removeEventListener('scroll', scroll, true) }
  }, [open, options.length])
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!trigger.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) close() }
    // Capture ahead of the editor, contextual help and modal Escape handlers.
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); trigger.current?.focus({ preventScroll: true }) } }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape, true)
    return () => { window.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', escape, true) }
  }, [open])
  useEffect(() => {
    if (open) popup.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, open])
  return <span className="paper-select">
    {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    <button {...aria} id={controlId} ref={trigger} autoFocus={autoFocus} type="button" className="paper-select-trigger" role="combobox" value={value} disabled={disabled}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
      onClick={() => open ? close() : reveal()} onBlur={close}
      onKeyDown={event => {
        if (event.key === 'Tab') { close(); return }
        // Once the list is closed, let the owning connection picker or dialog
        // handle Escape. An open list consumes Escape in the capture handler.
        if (event.key === 'Escape') return
        event.stopPropagation()
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()
          if (!open) { reveal(); return }
          const direction = event.key === 'ArrowUp' || event.key === 'End' ? -1 : 1
          let next = event.key === 'Home' ? -1 : event.key === 'End' ? options.length : active
          for (let i = 0; i < options.length; i++) { next = (next + direction + options.length) % options.length; if (enabled(next)) { setActive(next); break } }
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); if (open) choose(active); else reveal()
        } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
          event.preventDefault()
          const now = event.timeStamp
          search.current = { text: now - search.current.time > 700 ? event.key : search.current.text + event.key, time: now }
          const query = search.current.text.toLocaleLowerCase()
          const index = options.findIndex((option, index) => enabled(index) && option.label.toLocaleLowerCase().startsWith(query))
          if (index >= 0) { setActive(index); if (!open) { setPortal(trigger.current?.closest<HTMLElement>('dialog, [role="dialog"]') ?? document.body); setOpen(true) } }
        }
      }}><span>{options[selected]?.label ?? 'Choose an option'}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></button>
    {open && createPortal(<div ref={popup} id={listId} role="listbox" aria-label={aria['aria-label']} className="paper-select-list" style={position}
      onPointerDown={event => event.preventDefault()}>{options.map((option, index) => !option.hidden && <div key={option.value} id={`${listId}-${index}`} role="option" aria-label={option.label} aria-selected={index === selected} aria-disabled={option.disabled || undefined} data-index={index} data-value={option.value} data-active={index === active || undefined}
        onPointerMove={() => { if (enabled(index)) setActive(index) }} onClick={event => { event.preventDefault(); event.stopPropagation(); choose(index) }}><span>{option.label}</span><span className="paper-select-check" aria-hidden="true">{index === selected ? '✓' : ''}</span></div>)}</div>, portal)}
  </span>
}
