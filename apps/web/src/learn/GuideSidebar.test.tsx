import { render } from '../test/router'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GuideSidebar } from './GuideSidebar'
import { HelpButton } from './HelpButton'
import { LearnPage } from './LearnPage'
import { FirstLevelChecklist } from './FirstLevelChecklist'

afterEach(() => { cleanup(); history.replaceState(null, '', '/') })
describe('accessible learning surfaces', () => {
  it('provides a keyboard/touch button with a described short hint', () => {
    const open = vi.fn()
    render(<HelpButton topic="map-size" onOpen={open} />)
    const button = screen.getByRole('button', { name: 'Help: Map size and the grid' })
    expect(button).toHaveAccessibleDescription('Preview dimensions before applying. Cropping can remove painted cells.')
    fireEvent.click(button)
    expect(open).toHaveBeenCalledWith('map-size')
    expect(button).toHaveFocus()
  })
  it('opens a complementary sidebar, returns focus on Escape, and keeps full-page navigation in another tab', () => {
    const trigger = document.createElement('button'); document.body.append(trigger); trigger.focus()
    const close = vi.fn(); const topic = vi.fn()
    const view = render(<GuideSidebar topicId="map-size" onTopic={topic} onClose={close} />)
    const sidebar = screen.getByRole('complementary', { name: 'Contextual guide' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(sidebar).getByRole('button', { name: 'Close guide' })).toHaveFocus()
    const full = within(sidebar).getByRole('link', { name: /Open this chapter/ })
    expect(full).toHaveAttribute('href', '/learn#map-size'); expect(full).toHaveAttribute('target', '_blank')
    fireEvent.change(within(sidebar).getByRole('searchbox'), { target: { value: 'checkpoint' } })
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Undo, checkpoints and saved revisions' }))
    expect(topic).toHaveBeenCalledWith('history')
    fireEvent.keyDown(sidebar, { key: 'Escape' }); expect(close).toHaveBeenCalledOnce()
    view.unmount(); expect(trigger).toHaveFocus(); trigger.remove()
  })
  it('closes once when Safari returns focus to the body, without triggering editor shortcuts', () => {
    const close = vi.fn(); const staleClose = vi.fn(); const editorShortcut = vi.fn()
    const view = render(<GuideSidebar topicId="history" onTopic={vi.fn()} onClose={staleClose} />)
    view.rerender(<GuideSidebar topicId="history" onTopic={vi.fn()} onClose={close} />)
    screen.getByRole('button', { name: 'Close guide' }).blur()
    expect(document.activeElement).toBe(document.body)
    window.addEventListener('keydown', editorShortcut)
    try {
      fireEvent.keyDown(document.body, { key: 'Escape' })
      expect(close).toHaveBeenCalledOnce()
      expect(staleClose).not.toHaveBeenCalled()
      expect(editorShortcut).not.toHaveBeenCalled()
      view.unmount()
      fireEvent.keyDown(document.body, { key: 'Escape' })
      expect(editorShortcut).toHaveBeenCalledOnce()
      expect(close).toHaveBeenCalledOnce()
    } finally { window.removeEventListener('keydown', editorShortcut) }
  })
  it('loads and follows linkable chapters in Learn, with searchable categories', () => {
    history.replaceState(null, '', '/learn#mechanism-prismBridge')
    render(<LearnPage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Prism bridge' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'compass' } })
    fireEvent.change(screen.getByLabelText('Guide category'), { target: { value: 'Mechanism Guide' } })
    expect(screen.getByRole('link', { name: 'Compass bridge' })).toHaveAttribute('href', '/learn#mechanism-compassBridge')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Guide category'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('link', { name: 'Meet the traveller: movement and jump' }))
    expect(screen.getByRole('heading', { name: 'Meet the traveller: movement and jump' })).toBeInTheDocument()
  })
  it('keeps the first-level checklist opt-in, dismissible and separate from actual completion', () => {
    const open = vi.fn(); render(<FirstLevelChecklist onOpen={open} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Create your first level/ }))
    fireEvent.click(screen.getByLabelText('Choose your map size'))
    fireEvent.click(screen.getAllByRole('button', { name: 'Guide' })[0]); expect(open).toHaveBeenCalledWith('map-size')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss first level checklist' }))
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Create your first level/ }))
    expect(screen.getByLabelText('Choose your map size')).toBeChecked()
  })
})
