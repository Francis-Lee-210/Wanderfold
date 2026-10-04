import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { blankThemeSheet, defaultThemeProfile } from '../authoring-policy'
import { MapThumbnail } from './MapThumbnail'
import { renderPaperMap } from './paper-renderer'
import { loadPreviewArtwork } from './static-map-preview'

vi.mock('./paper-renderer', () => ({ renderPaperMap: vi.fn() }))
vi.mock('./static-map-preview', async original => ({ ...await original<typeof import('./static-map-preview')>(), loadPreviewArtwork: vi.fn() }))
const alpine = vi.hoisted(() => ({ ready: new Set<string>(), listeners: new Set<(error?: Error) => void>() }))
vi.mock('../../art/alpine-modules', () => ({
  alpineModulesReady: (map: { title: string }) => alpine.ready.has(map.title),
  subscribeAlpineModules: (listener: (error?: Error) => void) => { alpine.listeners.add(listener); return () => { alpine.listeners.delete(listener) } },
}))
function deferred() { let resolve!: () => void, reject!: (error: Error) => void; const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
beforeEach(() => { alpine.ready.clear(); alpine.listeners.clear(); vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ scale: vi.fn() } as unknown as CanvasRenderingContext2D) })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals() })

it('hides the previous drawing and ignores old artwork when the saved scene changes', async () => {
  const oldArt = deferred(), nextArt = deferred()
  vi.mocked(loadPreviewArtwork).mockReturnValueOnce(oldArt.promise).mockReturnValueOnce(nextArt.promise)
  const old = blankThemeSheet('Old outdoors', defaultThemeProfile('glowworm-gouache-v1'))
  const next = { ...old, title: 'New cave', themeId: 'glowworm-cave' as const }
  const view = render(<MapThumbnail document={old} title={old.title} />)
  view.rerender(<MapThumbnail document={next} title={next.title} />)
  await act(async () => { oldArt.resolve() })
  expect(renderPaperMap).not.toHaveBeenCalled()
  expect(screen.queryByRole('img', { name: 'Saved map preview: New cave' })).not.toBeInTheDocument()
  await act(async () => { nextArt.resolve() })
  expect(screen.getByRole('img', { name: 'Saved map preview: New cave' })).toBeVisible()
  expect(vi.mocked(renderPaperMap).mock.calls[0][3]).toBe(next)
})

it('recovers from a failed artwork load when its preview is retried', async () => {
  vi.mocked(loadPreviewArtwork).mockRejectedValueOnce(new Error('missing art')).mockResolvedValueOnce()
  const map = blankThemeSheet('Saved map')
  render(<MapThumbnail document={map} title={map.title} />)
  const retry = await screen.findByRole('button', { name: 'Retry artwork preview' })
  await act(async () => { retry.click() })
  expect(await screen.findByRole('img', { name: 'Saved map preview: Saved map' })).toBeVisible()
})

it('keeps scene artwork detailed at the compact desktop creation-preview size', async () => {
  vi.stubGlobal('ResizeObserver', class {
    private callback: ResizeObserverCallback
    constructor(callback: ResizeObserverCallback) { this.callback = callback }
    observe() { this.callback([{ contentRect: { width: 128, height: 72 } } as ResizeObserverEntry], this as unknown as ResizeObserver) }
    disconnect() {}
  })
  vi.mocked(loadPreviewArtwork).mockResolvedValue()
  const map = blankThemeSheet('Scene artwork', defaultThemeProfile('glowworm-gouache-v1'))
  render(<MapThumbnail document={map} title="Glowworm · outdoors" scenePreview />)
  expect(await screen.findByRole('img', { name: 'Scene artwork preview: Glowworm · outdoors' })).toBeVisible()
  const drawing = vi.mocked(renderPaperMap).mock.calls.at(-1)!
  expect(drawing[1]).toEqual({ width: 240, height: 135 })
  expect(drawing[2].scale).toBeGreaterThan(0.125)
  expect(vi.mocked(loadPreviewArtwork).mock.calls.every(([, overview]) => overview === false)).toBe(true)
})

it('waits for four Alpine thumbnails sequentially and preserves finished pictures when module images are evicted', async () => {
  vi.mocked(loadPreviewArtwork).mockResolvedValue()
  const maps = ['alpine-rain', 'alpine-snow', 'alpine-storm', 'alpine-cliff'].map((themeId, index) => ({ ...blankThemeSheet('Alpine card ' + index, defaultThemeProfile('alpine-gouache-v1'), { width: 32, height: 18, tileSize: 32 }), themeId: themeId as 'alpine-rain' }))
  const view = render(<>{maps.map(map => <MapThumbnail key={map.title} document={map} title={map.title} />)}</>)
  await act(async () => {})
  expect(renderPaperMap).toHaveBeenCalledOnce()
  for (const map of maps) {
    expect(alpine.listeners.size).toBe(1)
    expect(screen.queryByRole('img', { name: 'Saved map preview: ' + map.title })).not.toBeInTheDocument()
    await act(async () => { alpine.ready.clear(); alpine.ready.add(map.title); for (const listener of [...alpine.listeners]) listener() })
    expect(screen.getByRole('img', { name: 'Saved map preview: ' + map.title })).toBeVisible()
  }
  expect(alpine.listeners.size).toBe(0)
  const completedDraws = vi.mocked(renderPaperMap).mock.calls.length
  await act(async () => { alpine.ready.clear(); for (const listener of [...alpine.listeners]) listener() })
  expect(renderPaperMap).toHaveBeenCalledTimes(completedDraws)
  for (const map of maps) expect(screen.getByRole('img', { name: 'Saved map preview: ' + map.title })).toBeVisible()
  view.unmount()
  expect(alpine.listeners.size).toBe(0)
})
