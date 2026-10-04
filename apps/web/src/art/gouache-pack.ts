import type { LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import { loadSharedMechanismImages, sharedMechanismAssets } from './themed-mechanism-assets'
import type { GateOpening } from './themed-mechanism-assets'
import type { SharedArtworkRequest } from './themed-mechanism-assets'
export interface TerrainSurface { sprite: string; baselineStart: number; baselineEnd: number; scale?: number; depth?: number }
export interface TerrainTheme { ledgeSprite?: string; fill: string; fillWidth: number; fillHeight: number; fillPattern?: 'mirrored' | 'staggered'; fillBlend?: number; baseColor: string; ribbonScale: number; ribbonDepth: number; ribbonRise?: number; surfaces: Record<'flat' | 'up' | 'down', TerrainSurface> }
interface Pack { files: Record<string, { file: string; deferred?: boolean }>; sprites: Record<string, { asset: string; rect: [number, number, number, number] }>; terrainThemes: Record<string, TerrainTheme>; sharedGateOpenings?: Record<string, GateOpening>; inkBounds?: Record<string, readonly [number, number, number, number]> }
let pack: Pack | null = null
const images = new Map<string, HTMLImageElement>()
let pending: Promise<void> | null = null
export function loadGouachePack(includeSharedMechanisms: SharedArtworkRequest = false): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  const base = pending ??= fetch('/art/glowworm/manifest.json').then(async response => {
    if (!response.ok) throw new Error('Gouache artwork unavailable')
    const metadata = await response.json() as Pack
    const supplemental = sharedMechanismAssets(metadata)
    await Promise.all(Object.entries(metadata.files).filter(([id]) => !supplemental.has(id)).map(([id, file]) => new Promise<void>((resolve, reject) => {
      const image = new Image(); image.onload = () => { images.set(id, image); resolve() }; image.onerror = () => reject(new Error(`Artwork missing: ${id}`)); image.src = `/art/glowworm/${file.file}`
    })))
    pack = metadata
  }).catch(error => { pending = null; throw error })
  return includeSharedMechanisms ? base.then(() => loadSharedMechanismImages(pack!, images, '/art/glowworm', includeSharedMechanisms)) : base
}
export function gouacheSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number): boolean {
  const sprite = pack?.sprites[name], image = sprite && images.get(sprite.asset)
  if (!sprite || !image) return false
  ctx.drawImage(image, ...sprite.rect, x, y, w, h); return true
}
export function gouacheTerrainTheme(name: string) { return pack?.terrainThemes[name] }
export function gouacheSource(name: string) { return pack?.sprites[name]?.rect }
export function gouacheGateOpening() { return pack?.sharedGateOpenings?.['shared-gate-frame'] }
export function gouacheInkSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, width: number, height: number): boolean {
  const s = pack?.sprites[name], b = pack?.inkBounds?.[name]
  if (!s || !b) return gouacheSprite(ctx, name, x, y, width, height)
  const sx = width / (b[2] - b[0]), sy = height / (b[3] - b[1])
  return gouacheSprite(ctx, name, x - b[0] * sx, y - b[1] * sy, s.rect[2] * sx, s.rect[3] * sy)
}
export function gouacheEntity(ctx: CanvasRenderingContext2D, e: Pick<LevelEntity, 'kind' | 'x' | 'y' | 'width' | 'height'> & Partial<Pick<LevelEntity, 'parameters'>>, state?: MechanismState): boolean {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32, p=e.parameters??{}
  switch(e.kind) {
    case 'spikeUp':
      ctx.save();ctx.translate(x+w/2,y+h);ctx.scale(1,-1);gouacheSprite(ctx,'stalactite',-w/2,0,w,h);ctx.restore();return true
    case 'slope':
      ctx.save();ctx.beginPath();ctx.moveTo(x,p.risesRight?y+h:y);ctx.lineTo(x+w,p.risesRight?y:y+h);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.clip();
      ctx.fillStyle='#465f54';ctx.fillRect(x,y,w,h);gouacheSprite(ctx,'grass-fill',x,y,w,h);ctx.restore();return true
    case 'slideZone': case 'headlamp':
      if (!state) {ctx.strokeStyle=e.kind==='slideZone'?'#e4c58c':'#f1d9ab';ctx.setLineDash([5,8]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([])}return true
    case 'fixedLamp': case 'checkpoint': case 'goal':
      return gouacheSprite(ctx,'lamp',x-8,y-36,36,68)
    case 'playerSpawn':return gouacheSprite(ctx,'hero-0',x,y-10,30,42)
    case 'glowThread':
      ctx.strokeStyle='#68cec6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+16,y+Number(p.inset??0));ctx.lineTo(x+16,y+h-Number(p.clearance??0));ctx.stroke();return true
    case 'sideCurrent':
      gouacheSprite(ctx,'rock-mouth',x-30,y-25,45,70);gouacheSprite(ctx,'current',x,y,w,h);return true
    case 'crumblingLedge':return gouacheSprite(ctx,'cracked',x,y,w,28)
    case 'lowArch':return gouacheSprite(ctx,'cave-fill',x,y,w,h-20)
    case 'lightSwarm':return gouacheSprite(ctx,'larvae',x,y,36,28)
    case 'foldingBridge':
      ctx.save();ctx.translate(x,y);ctx.rotate(-(1-(state?.foldProgress??0))*Math.PI/2);gouacheSprite(ctx,'bridge',0,-4,w,24);ctx.restore();gouacheSprite(ctx,'catch',x+w-8,y-4,24,24);return true
    case 'compassBridge':
      gouacheSprite(ctx,'ring',x,y,w,h);ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(state?.bridgeAngle??-Math.PI/2);gouacheSprite(ctx,'bridge',-w/2,-6,w,20);gouacheSprite(ctx,'pointer',-8,-h*.37,16,h*.37);ctx.restore();
      ctx.fillStyle='#eee7d7';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('N',x+w/2,y+18);ctx.fillText('S',x+w/2,y+h-8);ctx.fillText('W',x+12,y+h/2);ctx.fillText('E',x+w-12,y+h/2);return true
    case 'prismBridge':
      gouacheSprite(ctx,'mirror',x,y,32,64);gouacheSprite(ctx,'receiver',x+w-24,y,24,64);if(state?.active)gouacheSprite(ctx,'bridge',x,y+h-32,w,18);return true
    default:return false
  }
}
