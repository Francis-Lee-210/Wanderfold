export type GateOpening = readonly [number, number, number, number]
interface MechanismPack { files: Record<string, { file: string; deferred?: boolean }>; sprites: Record<string, { asset: string }> }

/** Supplemental textures are identified by their roles, independently of file names. */
export function sharedMechanismAssets(pack: MechanismPack): ReadonlySet<string> {
  return new Set(Object.entries(pack.sprites).filter(([role, sprite]) => /^(?:rain-|volcanic-)?shared-/.test(role) && pack.files[sprite.asset]?.deferred).map(([, sprite]) => sprite.asset))
}

const pending = new WeakMap<Map<string, HTMLImageElement>, Promise<void>>()
export function loadSharedMechanismImages(pack: MechanismPack, images: Map<string, HTMLImageElement>, path: string): Promise<void> {
  const previous = pending.get(images)
  if (previous) return previous
  const assets = sharedMechanismAssets(pack)
  const request = Promise.all(Object.entries(pack.files).filter(([id]) => assets.has(id) && !images.has(id)).map(([id, file]) => new Promise<void>((resolve, reject) => {
    const image = new Image()
    image.onload = () => { images.set(id, image); resolve() }
    image.onerror = () => reject(new Error(`Artwork missing: ${id}`))
    image.src = `${path}/${file.file}`
  }))).then(() => undefined).catch(error => { pending.delete(images); throw error })
  pending.set(images, request)
  return request
}
