import { ALPINE_BACKGROUND, alpineModuleLayout, type LevelDocumentV2 } from '@journalocracy/contracts'

export const MOUNTAIN_CACHE_BYTES = 24 * 1024 * 1024
type DecodedImage = CanvasImageSource & { width: number; height: number; close?: () => void }
export interface MountainFile { file: string; width: number; height: number }
interface ModulePack { id: string; density: number; width: number; files: Record<string, MountainFile>; sprites: Record<string, { asset: string; rect: [number, number, number, number] }> }
interface Entry { bytes: number; touched: number; abort: AbortController; image?: DecodedImage; settled: boolean; released: boolean }
type Decode = (file: MountainFile, signal: AbortSignal) => Promise<DecodedImage>

/** Byte reservations include in-flight decodes. Eviction releases bitmap handles. */
export class MountainImageCache {
  private entries = new Map<string, Entry>()
  private tick = 0
  private total = 0
  private decode: Decode
  private changed: (error?: Error) => void
  readonly budget: number
  constructor(decode: Decode, changed: (error?: Error) => void, budget = MOUNTAIN_CACHE_BYTES) { this.decode=decode; this.changed=changed; this.budget=budget }
  get bytes() { return this.total }
  get size() { return this.entries.size }
  peek(id: string) { return this.entries.get(id)?.image }
  get(id: string) { const entry = this.entries.get(id); if (entry) entry.touched = ++this.tick; return entry?.image }
  private release(entry: Entry) { if (!entry.released) { entry.released = true; this.total -= entry.bytes } }
  private remove(id: string) {
    const entry = this.entries.get(id)
    if (!entry) return
    this.entries.delete(id)
    entry.abort.abort(); entry.image?.close?.()
    // A decoder cannot always be interrupted after starting. Keep its byte
    // reservation until it settles, including during a rapid scene switch.
    if (entry.settled) this.release(entry)
  }
  ensure(wanted: ReadonlyMap<string, MountainFile>) {
    for (const [id, file] of wanted) {
      if (this.entries.has(id)) { this.get(id); continue }
      const bytes = file.width * file.height * 4
      if (bytes > this.budget) { this.changed(new Error('Mountain artwork exceeds the background cache budget.')); continue }
      while (this.total + bytes > this.budget) {
        const victim = [...this.entries].filter(([key]) => !wanted.has(key)).sort((a,b) => a[1].touched - b[1].touched)[0]
        if (!victim) break
        this.remove(victim[0])
      }
      if (this.total + bytes > this.budget) continue
      const entry: Entry = { bytes, touched: ++this.tick, abort: new AbortController(), settled: false, released: false }
      this.entries.set(id, entry); this.total += bytes
      void this.decode(file, entry.abort.signal).then(image => {
        entry.settled = true
        if (this.entries.get(id) !== entry) { image.close?.(); this.release(entry); this.changed(); return }
        if (image.width !== file.width || image.height !== file.height) { image.close?.(); throw new Error('Mountain artwork dimensions do not match its frozen manifest.') }
        entry.image = image; this.changed()
      }).catch(error => {
        entry.settled = true
        if (this.entries.get(id) !== entry) { this.release(entry); this.changed(); return }
        this.remove(id); this.changed(error instanceof Error ? error : new Error('Mountain artwork could not load.'))
      })
    }
  }
  dispose() { for (const id of [...this.entries.keys()]) this.remove(id) }
}

const listeners = new Set<(error?: Error) => void>()
const changed = (error?: Error) => { for (const listener of listeners) listener(error) }
export function subscribeAlpineModules(listener: (error?: Error) => void) { listeners.add(listener); return () => { listeners.delete(listener) } }
const cache = new MountainImageCache(async (file, signal) => {
  const response = await fetch(`/art/alpine-mountain-modules/${file.file}`, { signal })
  if (!response.ok) throw new Error('Mountain artwork unavailable. Reload to retry.')
  const blob = await response.blob()
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob)
  // Safari versions without createImageBitmap still share the bounded cache.
  const url = URL.createObjectURL(blob)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      const cancel = () => { image.src = ''; reject(new DOMException('Cancelled', 'AbortError')) }
      signal.addEventListener('abort', cancel, { once: true })
      image.onload = () => { signal.removeEventListener('abort', cancel); resolve(image) }
      image.onerror = () => { signal.removeEventListener('abort', cancel); reject(new Error('Mountain artwork could not decode.')) }
      if (signal.aborted) cancel(); else image.src = url
    })
  } finally { URL.revokeObjectURL(url) }
}, changed)
let pack: ModulePack | null = null, pending: Promise<void> | null = null
const roleNames = { top: 'top', bottom: 'bottom', middleA: 'middle-a', middleB: 'middle-b', connector: 'connector' }
export const alpineModuleTheme = (level: LevelDocumentV2) => level.themeId === 'alpine-rain' ? 'rain' : level.themeId === 'alpine-storm' ? 'storm' : level.themeId === 'alpine-cliff' ? 'cliff' : 'snow'

/** Read-only readiness for a full-map static illustration; no LRU touches. */
export function alpineModulesReady(level: LevelDocumentV2) {
  if (level.alpineBackground !== ALPINE_BACKGROUND) return true
  if (!pack) return false
  const theme = alpineModuleTheme(level)
  return alpineModuleLayout(level.dimensions.height).every(module => {
    const sprite = pack!.sprites[`${theme}-${roleNames[module.role]}`]
    return !!sprite && !!cache.peek(sprite.asset)
  })
}

function load() {
  return pending ??= fetch('/art/alpine-mountain-modules/manifest.json').then(async response => {
    if (!response.ok) throw new Error('Mountain background manifest unavailable. Reload to retry.')
    const metadata = await response.json() as ModulePack
    if (metadata.id !== ALPINE_BACKGROUND || metadata.density !== 2 || metadata.width !== 1024) throw new Error('Mountain background version is unsupported. Update this client.')
    for (const theme of ['rain', 'snow', 'storm', 'cliff']) for (const [role, rows] of Object.entries({top:4,bottom:4,'middle-a':8,'middle-b':8,connector:1})) {
      const id = `${theme}-${role}`, sprite = metadata.sprites[id], file = sprite && metadata.files[sprite.asset]
      if (!file || !/^[a-z-]+-v1\.png$/.test(file.file) || file.width !== 2050 || file.height !== rows*64+2 || JSON.stringify(sprite.rect) !== JSON.stringify([1,1,2048,rows*64])) throw new Error('Mountain background manifest is inconsistent.')
    }
    pack = metadata; changed()
  }).catch(error => { pending = null; changed(error instanceof Error ? error : new Error('Mountain background could not load.')) })
}

/** Map-space paint, shared by the editor and desktop runtime; no collision work. */
export function drawAlpineModules(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, view: {top: number; bottom: number}) {
  if (level.alpineBackground !== ALPINE_BACKGROUND) return
  const theme = alpineModuleTheme(level)
  ctx.fillStyle = {rain:'#9baebd',snow:'#c5d2df',storm:'#8395ad',cliff:'#a8bdcf'}[theme]
  ctx.fillRect(0, Math.max(0,view.top), 1024, Math.min(level.dimensions.height*32,view.bottom)-Math.max(0,view.top))
  if (!pack) { if (typeof Image !== 'undefined') void load(); return }
  const layout = alpineModuleLayout(level.dimensions.height)
  const indices = layout.map((module,index) => module.y*32 < view.bottom && (module.y+module.height)*32 > view.top ? index : -1).filter(index => index >= 0)
  const wanted = new Map<string, MountainFile>()
  for (const index of indices) for (const nearby of [index-1,index,index+1]) {
    const module = layout[nearby]; if (!module) continue
    const sprite = pack.sprites[`${theme}-${roleNames[module.role]}`]!
    wanted.set(sprite.asset, pack.files[sprite.asset]!)
  }
  cache.ensure(wanted)
  for (const index of indices) {
    const module=layout[index]!, sprite=pack.sprites[`${theme}-${roleNames[module.role]}`]!, image=cache.get(sprite.asset)
    if (image) ctx.drawImage(image, ...sprite.rect, 0, module.y*32, 1024, module.height*32)
  }
}
