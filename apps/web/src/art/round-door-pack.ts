import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import type { TerrainTheme } from './gouache-pack'
import { drawGouacheTerrain, type TerrainArt } from './gouache-terrain'
import { loadSharedMechanismImages, sharedMechanismAssets } from './themed-mechanism-assets'
import type { SharedArtworkRequest } from './themed-mechanism-assets'

interface Pack { inkBounds: Record<string,[number,number,number,number]>; files: Record<string,{file:string;deferred?:boolean}>; sprites: Record<string,{asset:string;rect:[number,number,number,number]}>; anchors: Record<string,{feet:number;height:number;pivot:number}>; terrainThemes: Record<string,TerrainTheme> }
let pack: Pack | null = null, pending: Promise<void> | null = null, metadataPending: Promise<Pack> | null = null
const images = new Map<string,HTMLImageElement>()
// Ordinary map rendering reuses the same curated assets as Mobile. Historical
// cloak frames stay exported without acquiring unused story textures here.
const mapAssets=new Set(['hero-bare-v1','meadow-village-day-v2','village-props-v2','rescue-gate-v1','volcanic-spikes-v1','orchard-fittings-v1',
  'terrain-props-v1','volcanic-props-v2','basalt-crumble-v2','mordor-distance-v1'])
function metadata(): Promise<Pack> {
  return metadataPending ??= fetch('/art/round-door/manifest.json').then(async r => {
    if (!r.ok) throw Error('Round-door artwork unavailable')
    const p = await r.json() as Pack; pack = p; return p
  }).catch(error => { metadataPending = null; throw error })
}
/** Paper fire borrows only the original flame sheet, without loading the village. */
export function loadRoundDoorFlames(): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  return metadata().then(p => loadSharedMechanismImages(p, images, '/art/round-door', ['flame-1', 'flame-2', 'flame-3', 'flame-4']))
}
export function loadRoundDoorPack(includeSharedMechanisms: SharedArtworkRequest = false): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  const base = pending ??= metadata().then(async p => {
    const supplemental = sharedMechanismAssets(p)
    await Promise.all(Object.entries(p.files).filter(([id])=>mapAssets.has(id) && !supplemental.has(id)).map(([id,f]) => new Promise<void>((resolve,reject) => {
      const image = new Image(); image.onload = () => { images.set(id,image); resolve() }; image.onerror = () => reject(Error(`Artwork missing: ${id}`)); image.src = `/art/round-door/${f.file}`
    })))
    pack = p
  }).catch(e => { pending = null; throw e })
  return includeSharedMechanisms ? base.then(() => loadSharedMechanismImages(pack!, images, '/art/round-door', includeSharedMechanisms)) : base
}
export function roundSprite(c:CanvasRenderingContext2D,name:string,x:number,y:number,w:number,h:number):boolean {
  const s = pack?.sprites[name], image = s && images.get(s.asset)
  if (!s || !image) return false
  c.drawImage(image,...s.rect,x,y,w,h); return true
}
export function roundActor(c:CanvasRenderingContext2D,name:string,x:number,feet:number,height:number) {
  const s = pack?.sprites[name], a = pack?.anchors[name]; if (!s || !a) return false
  const unit = height/a.height
  return roundSprite(c,name,x-a.pivot*unit,feet-a.feet*unit,s.rect[2]*unit,s.rect[3]*unit)
}
/** Fit painted ink, including its tip and root, without atlas-margin clipping. */
export function roundInkSprite(c:CanvasRenderingContext2D,name:string,x:number,y:number,w:number,h:number):boolean {
  const s=pack?.sprites[name],b=pack?.inkBounds?.[name]
  if(!s)return false
  if(!b)return roundSprite(c,name,x,y,w,h)
  const sx=w/(b[2]-b[0]),sy=h/(b[3]-b[1])
  return roundSprite(c,name,x-b[0]*sx,y-b[1]*sy,s.rect[2]*sx,s.rect[3]*sy)
}
const art: TerrainArt = { sprite:roundSprite, source:name => pack?.sprites[name]?.rect, theme:name => pack?.terrainThemes[name] }
export function roundTerrain(c:CanvasRenderingContext2D,d:LevelDocumentV2,view:{left:number;top:number;right:number;bottom:number}) {
  drawGouacheTerrain(c,d,d.themeId==='round-door-pastoral'?'grass-earth':'ash-basalt',view,art)
}
export function roundEntity(c:CanvasRenderingContext2D,e:LevelEntity,m?:MechanismState,crack=0):boolean {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
  switch(e.kind) {
    case 'spikeUp': return roundSprite(c,'volcanic-spikes',x,y,w,h)
    case 'slope': return true
    case 'playerSpawn': return roundActor(c,'hero-bare-idle',x+16,y+32,52)
    case 'checkpoint': case 'goal':
      if(roundSprite(c,e.kind==='goal'?'trail-exit':'checkpoint-lamp',x+w/2-(e.kind==='goal'?28:15.5),y+h-(e.kind==='goal'?62:50),e.kind==='goal'?56:31,e.kind==='goal'?62:50))return true
      c.strokeStyle='#d2ab66';c.lineWidth=3;c.beginPath();c.moveTo(x+16,y+32);c.lineTo(x+16,y-18);c.stroke();c.fillStyle='#ffe29f';c.beginPath();c.arc(x+16,y-12,7,0,Math.PI*2);c.fill();return true
    case 'gate': {
      const frame=roundSprite(c,'gate-frame',x+w/2-48,y+h-150,96,150)
      if(!m?.active)roundSprite(c,'gate-leaf',x,y,w,h)
      return frame
    }
    case 'tiltElevator': return roundSprite(c,'float-deck',m?.x??x,(m?.y??y)-8,w,40)
    case 'flameVent':
      roundSprite(c,'vent',x+w/2-25,y+h-12,50,23)
      if(!m){c.save();c.strokeStyle='#e7b170';c.setLineDash([4,5]);c.strokeRect(x+3,y,w-6,h);c.restore()}return true
    case 'crumblingLedge': if(crack<1)roundSprite(c,`crumble-${Math.min(5,Math.floor(crack*6))}`,x,y-30*w/512,w,370*w/512);return true
    case 'foldingBridge': c.save();c.translate(x,y);c.rotate(-(1-(m?.foldProgress??0))*Math.PI/2);roundSprite(c,'bridge',0,-3,w,34);c.restore();return true
    case 'prismBridge': {
      roundSprite(c,'mirror',x-38,y,32,64);roundSprite(c,'receiver',x+w+6,y,24,64)
      const difference=(m?.inputValue??0)-Number(e.parameters.target),delta=((difference+1000)%2000+2000)%2000-1000,angle=m?.active?0:delta*Math.PI/1000
      c.strokeStyle='#f1d9ab';c.lineWidth=2;c.beginPath();c.moveTo(x-18,y+22);c.lineTo(x-18+Math.cos(angle)*(w+35),y+22+Math.sin(angle)*(w+35));c.stroke()
      if((m?.foldProgress??0)>0)roundSprite(c,'bridge',x,y+h-32,w*m!.foldProgress,20);return true
    }
    default:return false
  }
}
