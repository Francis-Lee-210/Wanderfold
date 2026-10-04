import { alpineSnowSlopes } from './alpine-landscape'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import type { TerrainTheme } from './gouache-pack'
import { drawGouacheTerrain, drawGouacheFill, type TerrainArt } from './gouache-terrain'
import { loadSharedMechanismImages, sharedMechanismAssets } from './themed-mechanism-assets'
import type { GateOpening } from './themed-mechanism-assets'
import type { SharedArtworkRequest } from './themed-mechanism-assets'

interface Pack { sceneFeet: Record<string,number>; scenePivots: Record<string,number>; files: Record<string, { file: string; deferred?: boolean }>; sprites: Record<string, { asset: string; rect: [number, number, number, number] }>; terrainThemes: Record<string, TerrainTheme>; sharedGateOpenings?: Record<string, GateOpening>; inkBounds?: Record<string, readonly [number, number, number, number]> }
let pack: Pack | null = null
let pending: Promise<void> | null = null
const images = new Map<string, HTMLImageElement>()
let rockSource: HTMLCanvasElement | null = null
export function loadAlpinePack(includeSharedMechanisms: SharedArtworkRequest = false): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  const base = pending ??= fetch('/art/alpine/manifest.json').then(async response => {
    if (!response.ok) throw new Error('Alpine artwork unavailable')
    const metadata = await response.json() as Pack
    // Official-only scenic actors and plates do not belong to the editor.
    const supplemental = sharedMechanismAssets(metadata)
    await Promise.all(Object.entries(metadata.files).filter(([id]) => !supplemental.has(id) && !/camp|summit|^stage-/.test(id)).map(([id, file]) => new Promise<void>((resolve, reject) => {
      const image = new Image(); image.onload = () => { images.set(id,image); resolve() }
      image.onerror = () => reject(new Error(`Artwork missing: ${id}`)); image.src = `/art/alpine/${file.file}`
    })))
    pack = metadata
  }).catch(error => { pending = null; throw error })
  return includeSharedMechanisms ? base.then(() => loadSharedMechanismImages(pack!, images, '/art/alpine', includeSharedMechanisms)) : base
}
export function alpineSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number): boolean {
  const sprite = pack?.sprites[name], image = sprite && images.get(sprite.asset)
  if (!sprite || !image) return false
  if(name==='rock-source') {
    if(!rockSource){
      rockSource=document.createElement('canvas');rockSource.width=630;rockSource.height=678
      const layer=rockSource.getContext('2d')!;layer.drawImage(image,...sprite.rect,0,0,630,678)
      const bottom=layer.createLinearGradient(0,468,0,678);bottom.addColorStop(0,'white');bottom.addColorStop(1,'transparent')
      layer.globalCompositeOperation='destination-in';layer.fillStyle=bottom;layer.fillRect(0,0,630,678)
      const edge=layer.createLinearGradient(0,0,120,0);edge.addColorStop(0,'transparent');edge.addColorStop(1,'white');layer.fillStyle=edge;layer.fillRect(0,0,630,678)
    }
    ctx.drawImage(rockSource,x,y,w,h)
  } else ctx.drawImage(image,...sprite.rect,x,y,w,h)
  return true
}
export function alpineHero(ctx:CanvasRenderingContext2D,pose:string) {
  const r=pack?.sprites[pose]?.rect;if(!r)return
  const unit=57.344/r[2],feet=pack?.sceneFeet[pose]??(pose.includes('torch')||pose.includes('climb')||pose.includes('hammer')?494:484),pivot=pack?.scenePivots[pose]??r[2]/2
  alpineSprite(ctx,pose,-pivot*unit,-feet*unit,r[2]*unit,r[3]*unit)
}
export function alpineGateOpening(rainy = false) { return pack?.sharedGateOpenings?.[`${rainy ? 'rain-' : ''}shared-gate-frame`] }
export function alpineInkSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, width: number, height: number): boolean {
  const s = pack?.sprites[name], b = pack?.inkBounds?.[name]
  if (!s || !b) return alpineSprite(ctx, name, x, y, width, height)
  const sx = width / (b[2] - b[0]), sy = height / (b[3] - b[1])
  return alpineSprite(ctx, name, x - b[0] * sx, y - b[1] * sy, s.rect[2] * sx, s.rect[3] * sy)
}
const art: TerrainArt = { sprite: alpineSprite, source: name => pack?.sprites[name]?.rect, theme: name => pack?.terrainThemes[name] }
export const alpineMaterial = (level: LevelDocumentV2) => level.themeId === 'alpine-rain' ? 'wet-rock' : level.themeId === 'alpine-cliff' ? 'ice-rock' : 'snow-rock'
export function drawAlpineTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, view: {left:number;top:number;right:number;bottom:number}) {
  drawGouacheTerrain(ctx,level,alpineMaterial(level),view,art)
  const snow=pack?.terrainThemes['snow-slope'];if(snow)alpineSnowSlopes(ctx,level,view,(c,v)=>drawGouacheFill(c,snow,v,art))
}
export function alpineEntity(ctx: CanvasRenderingContext2D, e: LevelEntity, state?: MechanismState, alpine?: DesktopState['alpine'], rainy = false, crackFraction = 0): boolean {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
  const draw: typeof alpineSprite = (ctx, id, ...rect) => alpineSprite(ctx, rainy && ['bridge','mirror','receiver','rock','piton','lantern'].includes(id) ? `rain-${id}` : id, ...rect)
  switch(e.kind) {
    case 'slope': return true
    case 'playerSpawn': return draw(ctx,'hero-idle',x-12,y-22,57,57)
    case 'goal': case 'checkpoint': case 'fixedLamp': return draw(ctx,'lantern',x-4,y-22,40,54)
    case 'foldingBridge': {
      ctx.save();ctx.translate(x,y);ctx.rotate(-(1-(state?.foldProgress??0))*Math.PI/2)
      draw(ctx,'bridge',-4,-7,w+8,30);ctx.restore();return true
    }
    case 'prismBridge': {
      // Exact 5-1 gouache station composition; Alpine substitutes the rock deck.
      draw(ctx,'mirror',x-38,y,32,64);draw(ctx,'receiver',x+w+6,y,24,64)
      const difference=(state?.inputValue??0)-Number(e.parameters.target??0),fullCircle=e.definitionVersion>=2
      const delta=fullCircle?((difference+1000)%2000+2000)%2000-1000:difference
      const angle=state?.active?0:fullCircle?delta*Math.PI/1000:Math.max(-Math.PI*.38,Math.min(Math.PI*.38,delta*Math.PI/1000))
      ctx.strokeStyle='#f1d9ab';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-18,y+22);ctx.lineTo(x-18+Math.cos(angle)*(w+35),y+22+Math.sin(angle)*(w+35));ctx.stroke()
      if(state){ctx.font='600 11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#f3eddc';ctx.fillText(state.active?'CROSS':state.inputValue===null?'Stand on the gold mark':`ALIGN · ${Math.round(state.progress*100)}%`,x-76,y-18)}
      const progress=state?.foldProgress??.4
      if(progress>0){ctx.save();ctx.beginPath();ctx.rect(x,y+h-35,w*progress,18);ctx.clip();draw(ctx,rainy?'rain-rock-flat':'snow-rock-flat',x,y+h-35,w,22);ctx.restore()}
      if(e.activation){ctx.fillStyle='#e4c58c';ctx.fillRect(e.activation.x*32,(e.activation.y+e.activation.height)*32-3,e.activation.width*32,3)}
      return true
    }
    case 'crumblingLedge':
      if(crackFraction<1)draw(ctx,`${rainy?'rain':'snow'}-crumble-${Math.min(5,Math.floor(Math.max(0,crackFraction)*6))}`,x-8,y-14,w+16,88)
      return true
    case 'piton':
      ctx.save();ctx.globalAlpha=alpine?.confirmed.includes(e.id)?1:.65;draw(ctx,'piton',x+7,y+5,20,27);ctx.restore();return true
    case 'climbWall':
      draw(ctx,'rock-fill',x,y,w,h);
      for(let n=0;n<e.height;n++)draw(ctx,`hold-${n%2}`,x+w/2-14,y+n*32,28,22)
      return true
    case 'rockfall': case 'avalanche': case 'blizzard': case 'fallZone': case 'headlamp':
      if(!state){ctx.save();ctx.strokeStyle=e.kind==='fallZone'?'#bc6f59':'#d8caa6';ctx.setLineDash([6,8]);ctx.strokeRect(x,y,w,h);ctx.restore()}return true
    default:return false
  }
}
