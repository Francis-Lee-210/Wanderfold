import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { THEME_AUTHORING_COMPONENTS, TERRAIN_KINDS, LEVEL_THEMES, SHARED_THEME_COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS } from '@journalocracy/contracts'
import { MATERIAL_ICON_IDS, MaterialIcon, type MaterialIconId } from './material-icons'

function svg(id: MaterialIconId) {
  const markup = renderToStaticMarkup(<MaterialIcon id={id} />)
  const document = new DOMParser().parseFromString(markup, 'image/svg+xml')
  return { markup, root: document.documentElement }
}

describe('shared material palette icons', () => {
  it('uses self-contained theme artwork for shared mechanisms and universal traversal in every scene', () => {
    for (const [themeId, { assetPackId }] of Object.entries(LEVEL_THEMES)) {
      for (const kind of [...SHARED_THEME_COMPONENTS, ...UNIVERSAL_TRAVERSAL_COMPONENTS]) {
        const theme = { assetPackId, themeId } as Parameters<typeof MaterialIcon>[0]['theme']
        const markup = renderToStaticMarkup(<MaterialIcon id={`component:${kind}`} theme={theme} />)
        const root = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement
        expect(root.getAttribute('data-theme-icon')).toBe(themeId)
        expect(root.getAttribute('data-material-icon')).toBe(`component:${kind}`)
        expect(root.getAttribute('aria-hidden')).toBe('true')
        expect(root.querySelectorAll('path, circle').length).toBeGreaterThan(1)
        expect(root.querySelector('image, use, text, script, [href], [tabindex]')).toBeNull()
        expect(markup).not.toBe(svg(`component:${kind}`).markup)
      }
    }
    const theme = { assetPackId: 'alpine-gouache-v1' as const, themeId: 'alpine-snow' as const }
    expect(renderToStaticMarkup(<MaterialIcon id="component:goal" theme={theme} />)).toBe(svg('component:goal').markup)
  })
  it('exports only retained-theme and clearing symbols', () => {
    const expected = [
      ...[...new Set(Object.entries(THEME_AUTHORING_COMPONENTS).filter(([pack]) => pack !== 'paper-theatre-v1').flatMap(([, kinds]) => kinds))].map(kind => `component:${kind}`),
      ...TERRAIN_KINDS.map(kind => `terrain:${kind}`),
      'decoration:none',
    ]
    expect([...MATERIAL_ICON_IDS].sort()).toEqual(expected.sort())
    expect(new Set(MATERIAL_ICON_IDS).size).toBe(37)
    expect(MATERIAL_ICON_IDS).not.toContain('component:compassBeacon')
    expect(MATERIAL_ICON_IDS).toContain('component:ferryPlatform')
    expect(MATERIAL_ICON_IDS).toContain('terrain:empty')
    expect(MATERIAL_ICON_IDS).toContain('decoration:none')
  })

  it.each(['component:compassBeacon', 'component:quietCrystal', 'decoration:grass', 'decoration:star'] as const)('keeps %s neutral when inspecting legacy identifiers', id => {
    expect(svg(id).root.querySelector('rect[stroke-dasharray="4 4"]')).not.toBeNull()
    expect(svg(id).root.querySelectorAll('path')).toHaveLength(1)
  })

  it('serializes every icon as a complete decorative SVG without fonts, images or external references', () => {
    for (const id of MATERIAL_ICON_IDS) {
      const { root } = svg(id)
      expect(root.tagName, id).toBe('svg')
      expect(root.getAttribute('xmlns'), id).toBe('http://www.w3.org/2000/svg')
      expect(root.getAttribute('data-material-icon'), id).toBe(id)
      expect(root.getAttribute('viewBox'), id).toBe('0 0 40 40')
      expect(root.getAttribute('width'), id).toBe('32')
      expect(root.getAttribute('height'), id).toBe('32')
      expect(root.getAttribute('class'), id).toBe('material-icon')
      expect(root.getAttribute('aria-hidden'), id).toBe('true')
      expect(root.getAttribute('focusable'), id).toBe('false')
      expect(root.textContent, id).toBe('')
      expect(root.querySelector('text, image, use, foreignObject, style, script, [href], [tabindex], [id]'), id).toBeNull()
      expect(root.querySelectorAll('path, circle, rect').length, id).toBeGreaterThan(1)
      for (const element of [root, ...root.querySelectorAll('*')]) {
        for (const colour of ['fill', 'stroke']) {
          const value = element.getAttribute(colour)
          expect(value == null || value === 'none' || /^#[0-9a-f]{6}$/i.test(value), `${id}: ${colour}`).toBe(true)
        }
      }
    }
  })

  it('gives every material its own geometry, independent of its colour or accessible identifier', () => {
    const geometry = MATERIAL_ICON_IDS.map(id => {
      const { root } = svg(id)
      for (const element of [root, ...root.querySelectorAll('*')]) {
        for (const attribute of ['data-material-icon', 'fill', 'stroke']) element.removeAttribute(attribute)
      }
      return new XMLSerializer().serializeToString(root)
    })
    expect(new Set(geometry).size).toBe(MATERIAL_ICON_IDS.length)
  })

  it.each([
    ['component:spikeUp', 0], ['component:spikeDown', 180], ['component:spikeLeft', -90], ['component:spikeRight', 90],
  ] as const)('keeps %s teeth and their backing in the same correctly oriented group', (id, turn) => {
    const group = svg(id).root.querySelector('g')!, up = svg('component:spikeUp').root.querySelector('g')!
    expect(group.getAttribute('transform')).toBe(`rotate(${turn} 20 20)`)
    // A single rotation includes both the neutral support and the coral teeth.
    expect(group.innerHTML).toBe(up.innerHTML)
    expect(group.querySelector('path[fill="#f0e6d2"]')).not.toBeNull()
    expect(group.querySelector('path[fill="#aa5250"]')).not.toBeNull()
  })

  it('produces stable standalone atlas bytes without render-order IDs and preserves the base class', () => {
    const original = MATERIAL_ICON_IDS.map(id => svg(id).markup)
    for (const id of [...MATERIAL_ICON_IDS].reverse()) svg(id)
    expect(MATERIAL_ICON_IDS.map(id => svg(id).markup)).toEqual(original)
    const markup = renderToStaticMarkup(<MaterialIcon id="component:slideZone" className="atlas-preview" />)
    expect(markup).toContain('class="material-icon atlas-preview"')
    expect(markup).toContain('data-material-icon="component:slideZone"')
  })
})
