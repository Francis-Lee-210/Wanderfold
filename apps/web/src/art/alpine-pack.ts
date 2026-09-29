import { paperPrismBeam } from '../desktop-playtest/paper-prefabs'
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
export function alpineEntity(ctx: CanvasRenderingContext2D, e: LevelEntity, state?: MechanismState, alpine?: DesktopState['alpine'], rainy = false, level?: LevelDocumentV2): boolean {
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
      if(!state) {draw(ctx,'mirror',x+10,y+7,36,57);draw(ctx,'receiver',x+w-27,y+5,28,59);return true}
      const beam=paperPrismBeam(e,state,{x:x-500,y:y-500,width:w+1000,height:h+1000}),[mx,my]=beam.mirror,[rx,ry]=beam.receiver
      draw(ctx,'mirror',mx-18,y+7,36,57);draw(ctx,'receiver',rx-14,y+5,28,59)
      for(const [a,b] of [[beam.source,beam.mirror],[beam.mirror,beam.end]]) {
        ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle='#ffde9155';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#ffedbd';ctx.lineWidth=2;ctx.stroke()
      }
      ctx.save();ctx.translate(mx,my);ctx.rotate(beam.rotation);ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(13,0);ctx.strokeStyle='#253f4a';ctx.lineWidth=6;ctx.stroke();ctx.beginPath();ctx.moveTo(-12,-2);ctx.lineTo(12,-2);ctx.strokeStyle='#f6efd9';ctx.lineWidth=2;ctx.stroke();ctx.restore()
      ctx.beginPath();ctx.arc(rx,ry,13,-Math.PI/2,-Math.PI/2+state.progress*Math.PI*2);ctx.strokeStyle='#ffedbd';ctx.lineWidth=2;ctx.stroke()
      if(state.foldProgress>0){ctx.fillStyle='#eedca5';ctx.fillRect(x,y+h-32,w*state.foldProgress,12);ctx.fillStyle='#fff5cf';ctx.fillRect(x,y+h-33,w*state.foldProgress,3)}
      return true
    }
    case 'crumblingLedge': draw(ctx,'rock-fill',x,y,w,24);ctx.fillStyle='#e8e7df';ctx.fillRect(x,y,w,3);return true
    case 'piton':
      ctx.save();ctx.globalAlpha=alpine?.confirmed.includes(e.id)?1:.65;draw(ctx,'piton',x+7,y+5,20,27);ctx.restore();return true
    case 'climbWall': {
      const left=!!level&&e.x>0&&level.terrain[e.y*level.dimensions.width+e.x-1]==='solid',sign=left?1:-1,edge=left?x+18:x+w-18
      const points=[[edge,y+h+80],[edge-sign*10,y+h-80],[edge+sign*7,y+h*.63],[edge-sign*4,y+h*.3],[edge+sign*10,y+5],[edge+sign*45,y-30],[edge+sign*73,y-5],[edge+sign*110,y+180],[edge+sign*155,y+h+240]]
      ctx.save();ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.clip()
      for(let ry=y-35;ry<y+h+240;ry+=300)draw(ctx,'rock-fill',edge-180,ry,450,300)
      ctx.restore();ctx.strokeStyle='#e3e8e8';ctx.lineWidth=7;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...points[4] as [number,number]);for(const p of points.slice(5,7))ctx.lineTo(p[0],p[1]);ctx.stroke()
      ctx.strokeStyle='#dbe1de';ctx.lineWidth=4
      for(let n=0;n<e.height;n++){ctx.beginPath();ctx.moveTo(edge-7,y+h-n*32-12);ctx.lineTo(edge+12,y+h-n*32-15);ctx.stroke()}return true
    }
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
