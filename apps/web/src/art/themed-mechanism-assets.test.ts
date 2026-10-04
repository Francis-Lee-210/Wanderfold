import { afterEach, expect, it, vi } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEVEL_THEMES } from '@journalocracy/contracts'
import { loadSharedMechanismImages, sharedMechanismAssets } from './themed-mechanism-assets'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
const packs = ['glowworm', 'alpine', 'round-door'] as const
async function loader(name: typeof packs[number]) {
  if (name === 'glowworm') return (await import('./gouache-pack')).loadGouachePack
  if (name === 'alpine') return (await import('./alpine-pack')).loadAlpinePack
  return (await import('./round-door-pack')).loadRoundDoorPack
}
function transport(failFirstSupplement = false) {
  const paths: string[] = [], metadata = { files: { 'terrain-props-v1': { file: 'base.png' }, 'shared-mechanisms-v1': { file: 'shared.png', deferred: true } },
    sprites: { 'shared-deck': { asset: 'shared-mechanisms-v1', rect: [0, 0, 32, 24] } }, terrainThemes: {}, sceneFeet: {}, scenePivots: {}, anchors: {}, inkBounds: {} }
  const fetch = vi.fn(async () => ({ ok: true, json: async () => metadata }))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(path: string) {
      paths.push(path)
      queueMicrotask(() => {
        if (failFirstSupplement && path.endsWith('/shared.png')) { failFirstSupplement = false; this.onerror?.() }
        else this.onload?.()
      })
    }
  })
  return { paths, fetch }
}

it.each(packs)('loads %s supplemental art only on demand, including after the base pack is warm', async name => {
  const t = transport(), load = await loader(name)
  await load()
  expect(t.paths).toEqual([`/art/${name}/base.png`])
  await Promise.all([load(true), load(true)])
  expect(t.paths).toEqual([`/art/${name}/base.png`, `/art/${name}/shared.png`])
  await load(true)
  expect(t.paths).toHaveLength(2)
  expect(t.fetch).toHaveBeenCalledOnce()
})

it.each(packs)('retries failed %s supplemental decoding without reacquiring base textures', async name => {
  const t = transport(true), load = await loader(name)
  await load()
  await expect(load(true)).rejects.toThrow('Artwork missing: shared-mechanisms-v1')
  await load(true)
  expect(t.paths.filter(path => path.endsWith('/base.png'))).toHaveLength(1)
  expect(t.paths.filter(path => path.endsWith('/shared.png'))).toHaveLength(2)
  expect(t.fetch).toHaveBeenCalledOnce()
})

it('keeps aliases of existing Round Door gate art in the base pack', () => {
  expect([...sharedMechanismAssets({ files: { 'rescue-gate-v1': { file: 'gate.png' }, 'shared-mechanisms-v1': { file: 'shared.png', deferred: true } },
    sprites: { 'shared-gate-frame': { asset: 'rescue-gate-v1' }, 'shared-gate-leaf': { asset: 'rescue-gate-v1' }, 'shared-deck': { asset: 'shared-mechanisms-v1' } } })]).toEqual(['shared-mechanisms-v1'])
})

it.each(Object.entries(LEVEL_THEMES))('has exported artwork for every renderer role in %s', (scene, theme) => {
  const folder = theme.assetPackId === 'glowworm-gouache-v1' ? 'glowworm' : theme.assetPackId === 'alpine-gouache-v1' ? 'alpine' : 'round-door'
  const directory = join(process.cwd(), 'public/art', folder)
  const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8')) as {
    files: Record<string, { file: string; width: number; height: number; deferred?: boolean }>
    sprites: Record<string, { asset: string; rect: [number, number, number, number] }>
  }
  const prefix = scene === 'alpine-rain' ? 'rain-' : scene === 'round-door-volcanic' ? 'volcanic-' : ''
  const roles = ['ferry-left', 'ferry-middle', 'ferry-right', 'ferry-dock', 'deck', 'resonance', 'rhythm', 'rail-fitting', 'vent', 'compass-ring', 'spike', 'slide-hero', ...Array.from({ length: 6 }, (_, i) => `flame-${i}`)].map(role => `${prefix}shared-${role}`)
  roles.push(...(folder === 'round-door' ? ['gate-frame', 'gate-leaf'] : [`${prefix}shared-gate-frame`, `${prefix}shared-gate-leaf`]))
  for (const role of roles) {
    const sprite = manifest.sprites[role]
    expect(sprite, role).toBeDefined()
    const file = manifest.files[sprite.asset], [x, y, width, height] = sprite.rect
    expect(file, role).toBeDefined()
    expect(existsSync(join(directory, file.file)), role).toBe(true)
    expect(width, role).toBeGreaterThan(0); expect(height, role).toBeGreaterThan(0)
    expect(x, role).toBeGreaterThanOrEqual(0); expect(y, role).toBeGreaterThanOrEqual(0)
    expect(x + width, role).toBeLessThanOrEqual(file.width); expect(y + height, role).toBeLessThanOrEqual(file.height)
  }
  expect([...sharedMechanismAssets(manifest)].sort()).toEqual(['shared-mechanisms-v1', `universal-components-v${folder === 'alpine' ? 2 : 1}`, 'universal-flames-v1', ...(folder === 'glowworm' ? [] : ['ordinary-ferries-v1'])].sort())
})

it('decodes only requested role sheets and can extend an already warm request', async () => {
  const paths: string[] = []
  vi.stubGlobal('Image', class { onload: (() => void) | null = null; set src(path: string) { paths.push(path); queueMicrotask(() => this.onload?.()) } })
  const pack = { files: { old: { file: 'old.png', deferred: true }, traversal: { file: 'traversal.png', deferred: true }, flames: { file: 'flames.png', deferred: true } },
    sprites: { 'shared-deck': { asset: 'old' }, 'shared-vent': { asset: 'traversal' }, 'shared-spike': { asset: 'traversal' }, 'shared-flame-0': { asset: 'flames' } } }
  const images = new Map<string, HTMLImageElement>()
  await loadSharedMechanismImages(pack, images, '/art/example', ['shared-deck'])
  expect(paths).toEqual(['/art/example/old.png'])
  await Promise.all([loadSharedMechanismImages(pack, images, '/art/example', ['shared-vent']), loadSharedMechanismImages(pack, images, '/art/example', ['shared-spike'])])
  expect(paths).toEqual(['/art/example/old.png', '/art/example/traversal.png'])
  await loadSharedMechanismImages(pack, images, '/art/example', ['shared-flame-0'])
  expect(paths).toEqual(['/art/example/old.png', '/art/example/traversal.png', '/art/example/flames.png'])
})

it('loads Paper flame pixels without acquiring the Round Door map or story assets', async () => {
  const paths: string[] = [], metadata = { files: { 'flame-frames-v1': { file: 'flames.png' }, 'hero-bare-v1': { file: 'hero.png' }, 'terrain-props-v1': { file: 'terrain.png' } },
    sprites: { 'flame-1': { asset: 'flame-frames-v1', rect: [0, 0, 32, 32] } }, terrainThemes: {}, inkBounds: {}, anchors: {} }
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => metadata })))
  vi.stubGlobal('Image', class { onload: (() => void) | null = null; set src(path: string) { paths.push(path); queueMicrotask(() => this.onload?.()) } })
  const { loadRoundDoorFlames } = await import('./round-door-pack')
  await Promise.all([loadRoundDoorFlames(), loadRoundDoorFlames()])
  expect(paths).toEqual(['/art/round-door/flames.png'])
})

it.each(packs)('loads only the actual %s ferry sheet after warming the base pack', async name => {
  const directory = join(process.cwd(), 'public/art', name), metadata = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'))
  const paths: string[] = []
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => metadata })))
  vi.stubGlobal('Image', class { onload: (() => void) | null = null; set src(path: string) { paths.push(path); queueMicrotask(() => this.onload?.()) } })
  const load = await loader(name); await load()
  const before = [...paths], roles = ['ferry-left', 'ferry-middle', 'ferry-right', 'ferry-dock'].map(role => `shared-${role}`)
  await Promise.all([load(roles), load(roles)])
  const expected = [...new Set(roles.map(role => metadata.sprites[role].asset))].filter(asset => !before.includes(`/art/${name}/${metadata.files[String(asset)].file}`))
  expect(paths.slice(before.length)).toEqual(expected.map(asset => `/art/${name}/${metadata.files[String(asset)].file}`))
  expect(paths.slice(before.length).every(path => !/universal-(?:components|flames)|shared-mechanisms/.test(path))).toBe(true)
  await load(roles); expect(paths).toHaveLength(before.length + expected.length)
})
