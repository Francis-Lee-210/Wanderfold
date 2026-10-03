import { afterEach, expect, it, vi } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEVEL_THEMES } from '@journalocracy/contracts'
import { sharedMechanismAssets } from './themed-mechanism-assets'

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
  const roles = ['deck', 'resonance', 'rhythm', 'rail-fitting'].map(role => `${prefix}shared-${role}`)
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
  expect([...sharedMechanismAssets(manifest)]).toEqual(['shared-mechanisms-v1'])
})
