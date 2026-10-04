import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { selectPaperOption } from '../test/paper-select'
import { TravellerWardrobe } from './TravellerWardrobe'
import { OUTFITS, wardrobeFrame } from './wardrobe'
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
it('turns left, front and right before moving to the next outfit and clamps both ends', () => {
  expect(wardrobeFrame(-1)).toEqual({ outfit: 0, view: 0 })
  expect(wardrobeFrame(1.5 / 42)).toEqual({ outfit: 0, view: 1 })
  expect(wardrobeFrame(2.5 / 42)).toEqual({ outfit: 0, view: 2 })
  expect(wardrobeFrame(3.5 / 42)).toEqual({ outfit: 1, view: 0 })
  expect(wardrobeFrame(2)).toEqual({ outfit: OUTFITS.length - 1, view: 2 })
})
it('makes all 14 looks and three views available with motion off', () => {
  render(<TravellerWardrobe reduced />)
  selectPaperOption(screen.getByRole('combobox', { name: 'Traveller outfit' }), '13')
  fireEvent.click(screen.getByRole('button', { name: 'Front' }))
  expect(screen.getByRole('img', { name: '5–4 · Beyond the Round Door (cloak) outfit, front view' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Front' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('button', { name: /Follow scrolling/ })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Continue the journey/ })).toHaveAttribute('href', '#beyond-the-wardrobe')
})
it('follows scroll, holds a manually selected view, and resumes from the current scroll position', () => {
  let callback: FrameRequestCallback | undefined
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { callback = cb; return 1 })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  render(<TravellerWardrobe reduced={false} />)
  const section = document.querySelector('section')!
  vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: -350, height: innerHeight + 4200, bottom: 4600 } as DOMRect)
  act(() => { fireEvent.scroll(window); callback?.(0) })
  expect(screen.getByRole('img', { name: '5–2 · Alpine Ascent outfit, left view' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Right' }))
  act(() => fireEvent.scroll(window))
  expect(screen.getByRole('img', { name: '5–2 · Alpine Ascent outfit, right view' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Follow scrolling again/ }))
  expect(screen.getByRole('img', { name: '5–2 · Alpine Ascent outfit, left view' })).toBeInTheDocument()
})
