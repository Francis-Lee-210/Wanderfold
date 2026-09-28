import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import type { TerrainTheme } from './gouache-pack'
import { drawGouacheTerrain, type TerrainArt } from './gouache-terrain'

interface Pack { files: Record<string, { file: string }>; sprites: Record<string, { asset: string; rect: [number, number, number, number] }>; terrainThemes: Record<string, TerrainTheme> }
let pack: Pack | null = null
let pending: Promise<void> | null = null
const images = new Map<string, HTMLImageElement>()
export function loadAlpinePack(): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve()
  return pending ??= fetch('/art/alpine/manifest.json').then(async response => {
    if (!response.ok) throw new Error('Alpine artwork unavailable')
    const metadata = await response.json() as Pack
    // Official-only scenic actors and plates do not belong to the editor.
    await Promise.all(Object.entries(metadata.files).filter(([id]) => !/camp|summit/.test(id)).map(([id, file]) => new Promise<void>((resolve, reject) => {
      const image = new Image(); image.onload = () => { images.set(id,image); resolve() }
      image.onerror = () => reject(new Error(`Artwork missing: ${id}`)); image.src = `/art/alpine/${file.file}`
    })))
    pack = metadata
  }).catch(error => { pending = null; throw error })
}
export function alpineSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number): boolean {
  const sprite = pack?.sprites[name], image = sprite && images.get(sprite.asset)
  if (!sprite || !image) return false
  ctx.drawImage(image,...sprite.rect,x,y,w,h); return true
}
const art: TerrainArt = { sprite: alpineSprite, source: name => pack?.sprites[name]?.rect, theme: name => pack?.terrainThemes[name] }
export const alpineMaterial = (level: LevelDocumentV2) => level.themeId === 'alpine-rain' ? 'wet-rock' : level.themeId === 'alpine-cliff' ? 'ice-rock' : 'snow-rock'
export function drawAlpineTerrain(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, view: {left:number;top:number;right:number;bottom:number}) {
  drawGouacheTerrain(ctx,level,alpineMaterial(level),view,art)
}
export function alpineEntity(ctx: CanvasRenderingContext2D, e: LevelEntity, state?: MechanismState, alpine?: DesktopState['alpine'], rainy = false): boolean {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
  const draw: typeof alpineSprite = (ctx, id, ...rect) => alpineSprite(ctx, rainy && ['bridge','mirror','receiver','rock','piton','lantern'].includes(id) ? `rain-${id}` : id, ...rect)
  switch(e.kind) {
    case 'slope': return true
    case 'playerSpawn': return draw(ctx,'hero-idle',x-12,y-22,57,57)
    case 'goal': case 'checkpoint': case 'fixedLamp': return draw(ctx,'lantern',x-4,y-22,40,54)
    case 'foldingBridge': case 'prismBridge': {
      const deck=e.kind==='prismBridge'?y+h-32:y
      const progress=e.kind==='foldingBridge'?(state?.foldProgress??0):(state?.materialized?1:state?.progress??0)
      ctx.save();ctx.translate(x,deck);ctx.rotate(-(1-progress)*Math.PI/2)
      draw(ctx,'bridge',-4,-7,w+8,30);ctx.restore()
      if(e.kind==='prismBridge') {
        draw(ctx,'mirror',x-25,y-3,32,65);draw(ctx,'receiver',x+w-5,y+11,29,50)
        ctx.strokeStyle='#ffedbd';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-8,y+17)
        ctx.lineTo(x+w+9,y+29+(state?.active?0:Math.sin(((state?.inputValue??0)-Number(e.parameters.target))/1000*.55)*95));ctx.stroke()
      }return true
    }
    case 'crumblingLedge': draw(ctx,'rock-fill',x,y,w,24);ctx.fillStyle='#e8e7df';ctx.fillRect(x,y,w,3);return true
    case 'piton':
      ctx.save();ctx.globalAlpha=alpine?.confirmed.includes(e.id)?1:.65;draw(ctx,'piton',x+7,y+5,20,27);ctx.restore();return true
    case 'climbWall':
      ctx.save();ctx.beginPath();ctx.rect(x+24,y,w+196,h);ctx.clip()
      for(let ry=y;ry<y+h;ry+=300)draw(ctx,'rock-fill',x+24,ry,450,300)
      ctx.restore();ctx.strokeStyle='#dbe1de';ctx.lineWidth=4
      for(let n=0;n<e.height;n++){ctx.beginPath();ctx.moveTo(x+15,y+h-n*32-12);ctx.lineTo(x+34,y+h-n*32-15);ctx.stroke()}return true
    case 'rockfall': case 'avalanche': case 'blizzard': case 'fallZone': case 'headlamp':
      if(!state){ctx.save();ctx.strokeStyle=e.kind==='fallZone'?'#bc6f59':'#d8caa6';ctx.setLineDash([6,8]);ctx.strokeRect(x,y,w,h);ctx.restore()}return true
    default:return false
  }
}

const outcropCache = new WeakMap<LevelDocumentV2, Map<string, HTMLCanvasElement>>()
export function alpineOutcrops(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, view: {left:number;top:number;right:number;bottom:number}) {
  if(!pack)return
  let cache=outcropCache.get(level);if(!cache){cache=new Map();outcropCache.set(level,cache)}
  const columns=level.dimensions.width
  for(let row=Math.max(0,Math.floor((view.top-420)/32));row<Math.min(level.dimensions.height,Math.ceil(view.bottom/32));row++) {
    let col=0
    while(col<columns) {
      if(level.terrain[row*columns+col]!=='solid'||row>0&&level.terrain[(row-1)*columns+col]==='solid'){col++;continue}
      const start=col;while(col<columns&&level.terrain[row*columns+col]==='solid')col++
      const l=start*32,r=col*32,t=row*32+20,d=350+row%3*24,key=`${row}/${start}/${col}`
      let tile=cache.get(key)
      if(!tile){
        tile=document.createElement('canvas');tile.width=r-l+44;tile.height=d+40
        const layer=tile.getContext('2d')!;layer.translate(-(l-16),-t)
        const points=[[l+3,t],[r-2,t],[r+10,t+57],[r-7,t+127],[r+28,t+d],[l+15,t+d+40],[l-13,t+119],[l+4,t+61]]
        layer.beginPath();layer.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))layer.lineTo(p[0],p[1]);layer.closePath();layer.clip()
        layer.fillStyle='#52636b';layer.fillRect(l-16,t,r-l+44,d+40);layer.globalAlpha=.72
        for(let y=Math.floor(t/342);y*342<t+d+40;y++)for(let x=Math.floor((l-16)/512);x*512<r+28;x++)alpineSprite(layer,'rock-fill',x*512,y*342,512,342)
        const fade=layer.createLinearGradient(0,t,0,t+d+40);fade.addColorStop(0,'white');fade.addColorStop(.45,'white');fade.addColorStop(1,'transparent')
        layer.globalAlpha=1;layer.globalCompositeOperation='destination-in';layer.fillStyle=fade;layer.fillRect(l-16,t,r-l+44,d+40);cache.set(key,tile)
      }
      ctx.drawImage(tile,l-16,t)
    }
  }
}
