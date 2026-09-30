import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import type { TerrainTheme } from './gouache-pack'
import { drawGouacheTerrain, type TerrainArt } from './gouache-terrain'

interface Pack { inkBounds: Record<string,[number,number,number,number]>; files: Record<string,{file:string}>; sprites: Record<string,{asset:string;rect:[number,number,number,number]}>; anchors: Record<string,{feet:number;height:number;pivot:number}>; terrainThemes: Record<string,TerrainTheme> }
let pack: Pack | null = null, pending: Promise<void> | null = null
const images = new Map<string,HTMLImageElement>()
export function loadRoundDoorPack(): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  return pending ??= fetch('/art/round-door/manifest.json').then(async r => {
    if (!r.ok) throw Error('Round-door artwork unavailable')
    const p = await r.json() as Pack
    await Promise.all(Object.entries(p.files).map(([id,f]) => new Promise<void>((resolve,reject) => {
      const image = new Image(); image.onload = () => { images.set(id,image); resolve() }; image.onerror = () => reject(Error(`Artwork missing: ${id}`)); image.src = `/art/round-door/${f.file}`
    })))
    pack = p
  }).catch(e => { pending = null; throw e })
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
  const s=pack?.sprites[name],b=pack?.inkBounds[name]
  if(!s||!b)return false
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
    case 'slope': return true
    case 'playerSpawn': roundActor(c,'hero-cloak-idle',x+16,y+32,52);return true
    case 'checkpoint': case 'goal':
      c.strokeStyle='#d2ab66';c.lineWidth=3;c.beginPath();c.moveTo(x+16,y+32);c.lineTo(x+16,y-18);c.stroke();c.fillStyle='#ffe29f';c.beginPath();c.arc(x+16,y-12,7,0,Math.PI*2);c.fill();return true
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
