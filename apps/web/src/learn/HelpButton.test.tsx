import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HelpButton } from './HelpButton'

const frames = new Map<number, FrameRequestCallback>()
const observers: TestResizeObserver[] = []
let nextFrame = 1
let hintSize = { width: 200, height: 40 }

class TestResizeObserver {
  notify: () => void
  observe = vi.fn()
  disconnect = vi.fn()
  constructor(callback: () => void) {
    this.notify = callback
    observers.push(this)
  }
}

function frame() {
  const pending = [...frames.values()]
  frames.clear()
  act(() => { for (const callback of pending) callback(16) })
}

function help() {
  const view = render(<HelpButton topic="map-size" onOpen={vi.fn()} />)
  const button = screen.getByRole('button', { name: 'Help: Map size and the grid' })
  const anchor = { left: 450, top: 300 }
  const measure = vi.spyOn(button, 'getBoundingClientRect').mockImplementation(() => new DOMRect(anchor.left, anchor.top, 20, 20))
  return { view, button, anchor, measure, wrapper: button.parentElement! }
}

beforeEach(() => {
  frames.clear(); observers.length = 0; nextFrame = 1
  hintSize = { width: 200, height: 40 }
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => {
    const id = nextFrame++
    frames.set(id, callback)
    return id
  }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => { frames.delete(id) }))
  vi.stubGlobal('ResizeObserver', TestResizeObserver)
  vi.stubGlobal('innerWidth', 800); vi.stubGlobal('innerHeight', 700)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('guide-short-hint') ? hintSize.width : 0
  })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('guide-short-hint') ? hintSize.height : 0
  })
})

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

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
    expect(hint.parentElement).toBe(document.body)
    fireEvent.focus(button)
    const focusedHint = document.getElementById(button.getAttribute('aria-describedby')!)!
    expect(focusedHint.parentElement).toBe(button.closest('dialog'))
    expect(focusedHint).toHaveClass('is-visible')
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
      expect(hint).toHaveStyle({ left: '8px', top: '642px' })
      expect(hint).toHaveAttribute('data-placement', 'above')
      anchor = { ...anchor, left: 994, right: 1022, top: 8, bottom: 36 }
      fireEvent.scroll(screen.getByTestId('panel'))
      expect(hint).toHaveStyle({ left: '778px', top: '44px' })
      expect(hint).toHaveAttribute('data-placement', 'below')
      vi.stubGlobal('innerWidth', 900); vi.stubGlobal('innerHeight', 500)
      fireEvent.resize(window)
      expect(hint).toHaveStyle({ left: '654px', top: '44px', maxWidth: '884px', maxHeight: '484px' })
    } finally { vi.unstubAllGlobals() }
  })

  it('uses the measured hint box within visualViewport offsets and removes its listeners on hide and unmount', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    const addViewportListener = vi.fn(), removeViewportListener = vi.fn()
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: { offsetLeft: 40, offsetTop: 30, width: 300, height: 200, addEventListener: addViewportListener, removeEventListener: removeViewportListener },
    })
    const hintMeasurement = vi.fn(() => new DOMRect(0, 0, 200, 40))
    hintSize = { width: 260, height: 100 }
    try {
      const { view, button, anchor } = help()
      anchor.left = 320; anchor.top = 210
      const hint = screen.getByRole('tooltip', { hidden: true })
      vi.spyOn(hint, 'getBoundingClientRect').mockImplementation(() => hintMeasurement())
      fireEvent.focus(button)
      expect(hintMeasurement).toHaveBeenCalled()
      expect(hint).toHaveStyle({ left: '132px', top: '162px', maxWidth: '284px', maxHeight: '184px' })
      expect(hint).toHaveAttribute('data-placement', 'above')
      const activeListeners = [...addViewportListener.mock.calls]
      expect(activeListeners.map(([event]) => event)).toEqual(['resize', 'scroll'])

      fireEvent.blur(button)
      for (const [event, listener] of activeListeners) expect(removeViewportListener).toHaveBeenCalledWith(event, listener)

      fireEvent.focus(button)
      const focusListeners = addViewportListener.mock.calls.slice(2)
      expect(focusListeners.map(([event]) => event)).toEqual(['resize', 'scroll'])
      view.unmount()
      for (const [event, listener] of focusListeners) expect(removeViewportListener).toHaveBeenCalledWith(event, listener)
      expect(frames.size).toBe(0)
    } finally {
      if (descriptor) Object.defineProperty(window, 'visualViewport', descriptor)
      else Reflect.deleteProperty(window, 'visualViewport')
    }
  })
})

describe('short help hint geometry', () => {
  it('does not measure or animate a hidden hint', () => {
    const { measure } = help()
    fireEvent.resize(window); fireEvent.scroll(window)
    frame()
    expect(screen.getByRole('tooltip', { hidden: true })).not.toHaveClass('is-visible')
    expect(measure).not.toHaveBeenCalled()
    expect(requestAnimationFrame).not.toHaveBeenCalled()
    expect(observers).toHaveLength(0)
    expect(frames.size).toBe(0)
  })

  it('follows a moving anchor when neither the hint size nor the viewport changes', () => {
    const { button, anchor } = help()
    fireEvent.focus(button)
    const hint = screen.getByRole('tooltip')
    expect(hint).toHaveStyle({ left: '270px', top: '328px' })
    anchor.left = 510; anchor.top = 360
    frame()
    expect(hint.offsetWidth).toBe(200); expect(hint.offsetHeight).toBe(40)
    expect(hint).toHaveStyle({ left: '330px', top: '388px' })
    expect(frames.size).toBe(1)
  })

  it('repositions and flips above when the hint grows', () => {
    const { button, anchor } = help()
    anchor.left = 300; anchor.top = 500
    fireEvent.focus(button)
    const hint = screen.getByRole('tooltip')
    expect(hint).toHaveStyle({ left: '120px', top: '528px' })
    hintSize = { width: 280, height: 190 }
    act(() => { observers[0].notify() })
    expect(hint).toHaveStyle({ left: '40px', top: '302px' })
    hintSize = { width: 240, height: 50 }
    frame()
    expect(hint).toHaveStyle({ left: '80px', top: '528px' })
  })

  it('keeps the eight-pixel gap, flips and clamps after viewport or anchor changes', () => {
    const { button, anchor } = help()
    anchor.left = 760; anchor.top = 580; hintSize.height = 60
    fireEvent.focus(button)
    const hint = screen.getByRole('tooltip')
    expect(hint).toHaveStyle({ left: '580px', top: '608px' })
    vi.stubGlobal('innerWidth', 600); vi.stubGlobal('innerHeight', 600)
    fireEvent.resize(window)
    expect(hint).toHaveStyle({ left: '392px', top: '512px' })
    anchor.left = 10; anchor.top = 50; hintSize.height = 180
    vi.stubGlobal('innerHeight', 200)
    frame()
    expect(hint).toHaveStyle({ left: '8px', top: '12px' })
  })

  it('writes only coordinates that changed between frames', () => {
    const { button, anchor } = help()
    fireEvent.focus(button)
    const hint = screen.getByRole('tooltip')
    const left = vi.spyOn(hint.style, 'left', 'set'), top = vi.spyOn(hint.style, 'top', 'set')
    frame(); frame()
    expect(left).not.toHaveBeenCalled(); expect(top).not.toHaveBeenCalled()
    anchor.top += 10
    frame()
    expect(left).not.toHaveBeenCalled(); expect(top).toHaveBeenCalledExactlyOnceWith('338px')
  })

  it('cancels measurement on hide and unmount, including stale callbacks', () => {
    const { view, wrapper, measure } = help()
    fireEvent.mouseEnter(wrapper)
    const staleFrame = [...frames.values()][0], staleObserver = observers[0]
    fireEvent.mouseLeave(wrapper)
    expect(frames.size).toBe(0)
    expect(cancelAnimationFrame).toHaveBeenCalledOnce()
    expect(staleObserver.disconnect).toHaveBeenCalledOnce()
    measure.mockClear(); vi.mocked(requestAnimationFrame).mockClear()
    act(() => { staleFrame(16); staleObserver.notify() })
    fireEvent.resize(window); fireEvent.scroll(window)
    expect(measure).not.toHaveBeenCalled()
    expect(requestAnimationFrame).not.toHaveBeenCalled()
    fireEvent.mouseEnter(wrapper)
    const unmountedFrame = [...frames.values()][0], unmountedObserver = observers[1]
    view.unmount(); measure.mockClear(); vi.mocked(requestAnimationFrame).mockClear()
    act(() => { unmountedFrame(16); unmountedObserver.notify() })
    fireEvent.resize(window); fireEvent.scroll(window)
    expect(frames.size).toBe(0)
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(2)
    expect(unmountedObserver.disconnect).toHaveBeenCalledOnce()
    expect(measure).not.toHaveBeenCalled()
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('replaces the tracker when a visible hint enters a native dialog portal', () => {
    const { view, button, wrapper, anchor, measure } = help()
    const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog)
    try {
      fireEvent.mouseEnter(wrapper)
      const oldHint = screen.getByRole('tooltip'), staleFrame = [...frames.values()][0], oldObserver = observers[0]
      expect(oldHint.parentElement).toBe(document.body)
      dialog.append(view.container)
      fireEvent.focus(button)
      const hint = screen.getByRole('tooltip')
      expect(hint).not.toBe(oldHint)
      expect(hint.parentElement).toBe(dialog)
      expect(oldObserver.disconnect).toHaveBeenCalledOnce()
      expect(cancelAnimationFrame).toHaveBeenCalledOnce()
      expect(observers[1].observe).toHaveBeenCalledWith(hint)
      measure.mockClear(); vi.mocked(requestAnimationFrame).mockClear()
      act(() => { staleFrame(16); oldObserver.notify() })
      expect(measure).not.toHaveBeenCalled()
      expect(requestAnimationFrame).not.toHaveBeenCalled()
      anchor.top += 30
      frame()
      expect(hint).toHaveStyle({ left: '270px', top: '358px' })
      expect(frames.size).toBe(1)
    } finally { view.unmount(); dialog.remove() }
    expect(frames.size).toBe(0)
  })
})
