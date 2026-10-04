export type GateOpening = readonly [number, number, number, number]
interface MechanismPack { files: Record<string, { file: string; deferred?: boolean }>; sprites: Record<string, { asset: string }> }

/** Supplemental textures are identified by their roles, independently of file names. */
export function sharedMechanismAssets(pack: MechanismPack): ReadonlySet<string> {
  return new Set(Object.entries(pack.sprites).filter(([role, sprite]) => /^(?:rain-|volcanic-)?shared-/.test(role) && pack.files[sprite.asset]?.deferred).map(([, sprite]) => sprite.asset))
}

export type SharedArtworkRequest = boolean | readonly string[]
const pending = new WeakMap<Map<string, HTMLImageElement>, Map<string, Promise<void>>>()
/** Deduplicate by asset, so a later new component loads only its missing sheet. */
export function loadSharedMechanismImages(pack: MechanismPack, images: Map<string, HTMLImageElement>, path: string, roles: SharedArtworkRequest = true): Promise<void> {
  const assets = roles === true ? sharedMechanismAssets(pack) : new Set((roles || []).flatMap(role => pack.sprites[role] ? [pack.sprites[role].asset] : []))
  let requests = pending.get(images)
  if (!requests) { requests = new Map(); pending.set(images, requests) }
  return Promise.all(Object.entries(pack.files).filter(([id]) => assets.has(id) && !images.has(id)).map(([id, file]) => {
    const previous = requests!.get(id); if (previous) return previous
    const request = new Promise<void>((resolve, reject) => {
    const image = new Image()
    image.onload = () => { images.set(id, image); resolve() }
    image.onerror = () => reject(new Error(`Artwork missing: ${id}`))
    image.src = `${path}/${file.file}`
    }).catch(error => { requests!.delete(id); throw error })
    requests!.set(id, request); return request
  })).then(() => undefined)
}
