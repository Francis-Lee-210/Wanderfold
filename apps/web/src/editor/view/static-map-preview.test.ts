import { expect, it } from 'vitest'
import { blankThemeSheet, defaultThemeProfile } from '../authoring-policy'
import { previewIsOverview, staticPreviewView } from './static-map-preview'

it('fits the full saved sheet with small preview margins rather than editor margins', () => {
  const map = blankThemeSheet('Whole saved map')
  const size = { width: 288, height: 162 }, view = staticPreviewView(size, map)
  expect(view.x).toBeGreaterThanOrEqual(6)
  expect(view.y).toBeGreaterThanOrEqual(6)
  expect(view.x + map.dimensions.width * 32 * view.scale).toBeLessThanOrEqual(size.width - 6)
  expect(view.y + map.dimensions.height * 32 * view.scale).toBeLessThanOrEqual(size.height - 6)
  expect(previewIsOverview(size, map)).toBe(false)
})

it('retains the bounded whole-map overview for an extreme saved aspect ratio', () => {
  const map = blankThemeSheet('Tall saved map', defaultThemeProfile('alpine-gouache-v1'), { width: 32, height: 512, tileSize: 32 })
  expect(previewIsOverview({ width: 288, height: 162 }, map)).toBe(true)
})
