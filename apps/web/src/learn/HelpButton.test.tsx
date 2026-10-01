import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HelpButton } from './HelpButton'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('viewport help hints', () => {
  it('keeps the description outside a clipping panel and opens the guide from its focused button', () => {
    const open = vi.fn()
    const view = render(<div style={{ overflow: 'auto' }}><HelpButton topic="map-size" onOpen={open} /></div>)
    const button = screen.getByRole('button', { name: 'Help: Map size and the grid' })
    const hint = document.getElementById(button.getAttribute('aria-describedby')!)!
    expect(hint.parentElement).toBe(document.body)
    expect(view.container).not.toContainElement(hint)
    expect(button).toHaveAccessibleDescription('Preview dimensions before applying. Cropping can remove painted cells.')
    fireEvent.pointerEnter(button.parentElement!)
    expect(hint).toHaveClass('is-visible')
    fireEvent.pointerLeave(button.parentElement!)
    expect(hint).not.toHaveClass('is-visible')
    fireEvent.focus(button)
    expect(hint).toHaveClass('is-visible')
    fireEvent.click(button)
    expect(open).toHaveBeenCalledWith('map-size')
    expect(button).toHaveFocus()
  })

  it('keeps modal hints in their owning dialog top layer', () => {
    render(<dialog open><div style={{ overflow: 'auto' }}><HelpButton topic="tools" onOpen={vi.fn()} /></div></dialog>)
    const button = screen.getByRole('button', { name: 'Help: Tools, palette and selection' })
    const hint = document.getElementById(button.getAttribute('aria-describedby')!)!
    expect(hint.parentElement).toBe(button.closest('dialog'))
    fireEvent.focus(button)
    expect(hint).toHaveClass('is-visible')
  })

  it('flips at the bottom edge, clamps both axes, and follows nested scroll and resize', () => {
    let anchor = { left: 0, right: 28, top: 740, bottom: 768, width: 28, height: 28 }
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.classList.contains('guide-short-hint') ? { left: 0, right: 238, top: 0, bottom: 90, width: 238, height: 90 } : anchor) as DOMRect
    })
    vi.stubGlobal('innerWidth', 1024); vi.stubGlobal('innerHeight', 768)
    try {
      render(<div data-testid="panel"><HelpButton topic="map-size" onOpen={vi.fn()} /></div>)
      const button = screen.getByRole('button', { name: 'Help: Map size and the grid' })
      const hint = document.getElementById(button.getAttribute('aria-describedby')!)!
      fireEvent.focus(button)
      expect(hint).toHaveStyle({ left: '8px', top: '644px' })
      expect(hint).toHaveAttribute('data-placement', 'above')
      anchor = { ...anchor, left: 994, right: 1022, top: 8, bottom: 36 }
      fireEvent.scroll(screen.getByTestId('panel'))
      expect(hint).toHaveStyle({ left: '778px', top: '42px' })
      expect(hint).toHaveAttribute('data-placement', 'below')
      vi.stubGlobal('innerWidth', 900); vi.stubGlobal('innerHeight', 500)
      fireEvent.resize(window)
      expect(hint).toHaveStyle({ left: '654px', top: '42px', maxWidth: '884px', maxHeight: '484px' })
    } finally { vi.unstubAllGlobals() }
  })
})
