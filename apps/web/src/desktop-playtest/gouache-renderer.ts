import { paintFlameVents } from './flame-renderer'
import { paintMovingMarkedShores } from './moving-shore'
import { paintAlpineFallback } from './alpine-fallback'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { gouacheEntity, gouacheSprite, loadGouachePack } from '../art/gouache-pack'
import type { DesktopState } from './types'
import { drawGouacheTerrain } from '../art/gouache-terrain'
import { isCaveScene } from '../art/cave-scene'
import { drawPaperSprite } from '../art/paper-atlas'
import { decorationVisibility } from '../art/decoration-visibility'
import { drawThemedMechanism, drawThemedMechanismFeedback, sharedMechanismRoles, isThemedMechanismKind } from '../art/themed-mechanisms'
let artworkKey: string | null = null
let lightLayer: HTMLCanvasElement | null = null
export function renderGouacheRuntime(ctx: CanvasRenderingContext2D, size: {width: number; height: number}, level: LevelDocumentV2, state: DesktopState) {
  const roles = sharedMechanismRoles(level, true), key = roles.join('|')
  if (artworkKey !== key) { artworkKey = key; void loadGouachePack(roles).catch(() => { artworkKey = null }) }
  const scale=size.width/800, height=size.height/scale
  const cameraX=Math.max(0,Math.min(level.dimensions.width*32-800,state.player.x-280))
  const cameraY=Math.max(0,Math.min(level.dimensions.height*32-height,state.player.y-height*.63))
  const cave=isCaveScene(level), darkness = cave && !!state.cavern && level.entities.some(e => e.kind === 'headlamp')
  ctx.save();ctx.clearRect(0,0,size.width,size.height);ctx.scale(scale,scale)
  ctx.fillStyle=cave?'#101b2d':'#718791';ctx.fillRect(0,0,800,height)
  gouacheSprite(ctx,cave?'cave-background':'pasture-background',0,0,800,height)
  ctx.translate(-cameraX,-cameraY)
  const view = { left: cameraX, top: cameraY, right: cameraX+800, bottom: cameraY+height }
  const policy=decorationVisibility(level)
  const decorations=(layer:'back'|'front')=>{
    for(let row=Math.max(0,Math.floor(cameraY/32));row<Math.min(level.dimensions.height,Math.ceil((cameraY+height)/32));row++)for(let col=Math.max(0,Math.floor(cameraX/32));col<Math.min(level.dimensions.width,Math.ceil((cameraX+800)/32));col++){
      const i=row*level.dimensions.width+col,kind=level.decorations[layer][i]
      if(kind!=='none'&&!policy.hiddenReason(kind,i))drawPaperSprite(ctx,kind,col*32,row*32)
    }
  }
  decorations('back')
  drawGouacheTerrain(ctx,level,cave?'limestone':'pasture',{left:cameraX,top:cameraY,right:cameraX+800,bottom:cameraY+height})
  paintAlpineFallback(ctx,level,state)
  for(const e of level.entities) {
    if((!isThemedMechanismKind(e.kind)&&(e.x*32>cameraX+1050||(e.x+e.width)*32<cameraX-250))||e.kind==='playerSpawn'||e.kind==='slope')continue
    if(e.kind==='lightSwarm'&&state.cavern)continue
    if(e.kind==='crumblingLedge'&&(state.cavern?.cracks[e.id]??0)>=1)continue
    if (darkness && (e.kind === 'slideZone' || e.kind === 'fallZone')) continue
    const mechanism = state.mechanisms.find(v=>v.id===e.id)
    if (!drawThemedMechanism(ctx,level,e,{mechanism,runtime:state,view,elapsedSeconds:state.elapsedSeconds,feedback:false})) gouacheEntity(ctx,e,mechanism)
  }
  const c=state.cavern
  for(const swarm of c?.swarms??[]) {
    for(let i=0;i<9;i++) {ctx.fillStyle='#d4f3db';ctx.beginPath();ctx.arc(swarm.x+Math.sin(i*2.1+state.elapsedSeconds)*14,swarm.y+Math.cos(i*1.7+state.elapsedSeconds*.6)*12,2,0,Math.PI*2);ctx.fill()}
  }
  decorations('front')
  const sliding=state.phase==='playing'&&c?.sliding===true
  const frame=!state.player.grounded?(state.player.velocityY<0?5:6):Math.abs(state.player.velocityX)>5?1+Math.floor(state.elapsedSeconds*9)%4:0
  ctx.save();ctx.translate(state.player.x,state.player.y+(sliding?8:14));ctx.scale(c?.facing??1,1)
  gouacheSprite(ctx,sliding?'shared-slide-hero':`hero-${frame}`,-18,sliding?-24:-42,36,sliding?24:42);ctx.restore()
  if(darkness&&c) {
    // Subtract each source on a separate layer: overlapping lights form a union.
    lightLayer ??= document.createElement('canvas')
    lightLayer.width=800;lightLayer.height=Math.ceil(height)
    const light=lightLayer.getContext('2d')!
    light.translate(-cameraX,-cameraY);light.fillStyle='#101b2df5';light.fillRect(cameraX,cameraY,800,height)
    light.globalCompositeOperation='destination-out'

    function hole(x:number,y:number,radius:number,direction?:number) {
      const mask=new Path2D()
      const full=direction===undefined,count=full?64:32,start=full?0:direction!-.42,extent=full?Math.PI*2:.84
      if(!full)mask.moveTo(x,y)
      for(let i=0;i<=count;i++) {
        const a=start+extent*i/count,dx=Math.cos(a),dy=Math.sin(a);let d=12
        for(;d<radius;d+=12){
          const px=x+dx*d,py=y+dy*d,gx=Math.floor(px/32),gy=Math.floor(py/32)
          if(gx<0||gy<0||gx>=level.dimensions.width||gy>=level.dimensions.height||level.terrain[gy*level.dimensions.width+gx]==='solid'||level.entities.some(e=>e.kind==='lowArch'&&px>=e.x*32&&px<(e.x+e.width)*32&&py>=e.y*32&&py<(e.y+e.height)*32-20))break
        }
        const px=x+dx*Math.min(d,radius),py=y+dy*Math.min(d,radius)
        if(i===0&&full)mask.moveTo(px,py);else mask.lineTo(px,py)
      }mask.closePath()
      light.save();light.clip(mask)
      const gradient=light.createRadialGradient(x,y,0,x,y,radius)
      gradient.addColorStop(0,'#fff');gradient.addColorStop(.6,'#ffffffcc');gradient.addColorStop(1,'#ffffff00')
      light.fillStyle=gradient;light.beginPath();light.arc(x,y,radius,0,Math.PI*2);light.fill();light.restore()

    }
    hole(state.player.x,state.player.y,34)
    if(c.lampSeconds>0)hole(state.player.x,state.player.y-18,c.lampRadius,c.facing===1?0:Math.PI)
    for(const s of c.swarms)hole(s.x,s.y,s.remaining>0?s.radius:50)
    for(const e of level.entities)if(e.kind==='fixedLamp'||e.kind==='checkpoint')hole((e.x+.5)*32,e.y*32-12,Number(e.parameters.radius??200))
    ctx.drawImage(lightLayer,cameraX,cameraY,800,height)
  }
  // Status markings remain readable through darkness; they do not illuminate terrain.
  for (const e of level.entities) if (isThemedMechanismKind(e.kind)) {
    const mechanism = state.mechanisms.find(v=>v.id===e.id)
    if (mechanism) drawThemedMechanismFeedback(ctx,level,e,mechanism,view)
    if (darkness && (e.kind === 'slideZone' || e.kind === 'fallZone')) drawThemedMechanism(ctx,level,e,{mechanism,runtime:state,view,feedback:false})
  }
  paintMovingMarkedShores(ctx,level,state)
  paintFlameVents(ctx,state,level)
  ctx.restore()
}
