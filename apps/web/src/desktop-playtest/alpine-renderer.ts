import { paintFlameVents } from './flame-renderer'
import { paintMovingMarkedShores } from './moving-shore'
import { alpineWeather } from '../art/alpine-weather'
import { drawPaperSprite } from '../art/paper-atlas'
import { decorationVisibility } from '../art/decoration-visibility'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'
import { alpineHero, alpineEntity, alpineSprite, drawAlpineTerrain, loadAlpinePack } from '../art/alpine-pack'
import { drawAlpineModules } from '../art/alpine-modules'
import { drawThemedMechanism, sharedMechanismRoles } from '../art/themed-mechanisms'
let artworkKey: string | null = null
export function renderAlpineRuntime(ctx:CanvasRenderingContext2D,size:{width:number;height:number},level:LevelDocumentV2,state:DesktopState, fallback: (e:LevelEntity,m:MechanismState,visible:{x:number;y:number;width:number;height:number}) => void) {
  const roles=sharedMechanismRoles(level,true),key=roles.join('|')
  if(artworkKey!==key){artworkKey=key;void loadAlpinePack(roles).catch(()=>{artworkKey=null})}
  const width=720,scale=size.width/width,height=size.height/scale,p=state.player
  const x=Math.max(0,Math.min(level.dimensions.width*32-width,p.x-width*.5))
  const y=Math.max(0,Math.min(level.dimensions.height*32-height,p.y-height*.72))
  const rain=level.themeId==='alpine-rain',a=state.alpine,t=state.elapsedSeconds
  ctx.save();ctx.clearRect(0,0,size.width,size.height);ctx.scale(scale,scale)
  ctx.fillStyle='#788c9c';ctx.fillRect(0,0,width,height)
  if (!level.alpineBackground) {
    alpineSprite(ctx,rain?'rain-background':'snow-background',0,-32-y/(level.dimensions.height*32)*40,width,Math.max(height+80,width*2/3))
    ctx.fillStyle='#7f97a825';ctx.fillRect(0,0,width,height)
  }
  ctx.translate(-x,-y)
  if (level.alpineBackground) drawAlpineModules(ctx,level,{top:y,bottom:y+height})
  const decorationPolicy=decorationVisibility(level)
  const decorations=(layer:'back'|'front')=>{
    for(let row=Math.max(0,Math.floor(y/32));row<Math.min(level.dimensions.height,Math.ceil((y+height)/32));row++)for(let col=Math.max(0,Math.floor(x/32));col<Math.min(level.dimensions.width,Math.ceil((x+width)/32));col++){const i=row*level.dimensions.width+col,kind=level.decorations[layer][i];if(kind!=='none'&&!decorationPolicy.hiddenReason(kind,i))drawPaperSprite(ctx,kind,col*32,row*32)}
  }
  decorations('back')
  for(const e of level.entities) {
    if(e.kind==='crumblingLedge'&&(state.cavern?.cracks[e.id]??0)<1)
      alpineEntity(ctx,e,state.mechanisms.find(m=>m.id===e.id),a,rain,state.cavern?.cracks[e.id]??0)
  }
  for(const h of a?.hazards??[]) {
    const e=level.entities.find(e=>e.id===h.id)!,b={x:e.x*32,y:e.y*32,w:e.width*32,h:e.height*32}
    if(b.y>y+height||b.y+b.h<y)continue
    if(e.kind==='avalanche'&&h.phase!=='falling'&&h.phase!=='clear') {
      const shake=h.phase==='warning'?Math.sin(t*24)*1.5:0
      alpineSprite(ctx,'snowball',b.x+b.w/2-36+shake,b.y-70,72,72)
    }
    if(e.kind==='rockfall'){
      const root=Math.floor(e.x+e.width/2)+1,rightRoot=root<level.dimensions.width&&level.terrain[e.y*level.dimensions.width+root]==='solid'
      ctx.save();ctx.translate(b.x+b.w/2,b.y-14);ctx.scale(rightRoot?-1:1,1);alpineSprite(ctx,'rock-source',-166,-118,210,226);ctx.restore()
      if(h.phase!=='falling')alpineSprite(ctx,'loose-boulder',b.x+b.w/2-22+(h.phase==='warning'?Math.sin(t*31)*1.2:0),b.y-36,44,44)
    }
    if(h.phase==='warning') {
      ctx.fillStyle=rain?'#d8c39e':'#f2f3ed';for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(b.x+b.w/2+Math.sin(i*7)*b.w*.33,Math.max(b.y,y+38)+(t*2+i*.17)%1*54,2,0,Math.PI*2);ctx.fill()}
      ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText(e.kind==='rockfall'?'Loose rock':'Falling snowball',b.x+b.w/2,Math.max(b.y,y+38)+62)
    }
    const f=h.front;if(!f)continue
    if(e.kind==='rockfall'){
      const travel=f.bottom-b.y;ctx.save();ctx.translate(b.x+b.w/2,f.bottom-14);ctx.rotate(travel/110);alpineSprite(ctx,'loose-boulder',-22,-22,44,44);ctx.restore()
      ctx.fillStyle='#c1b3a0';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(b.x+b.w/2+Math.sin(i*4)*14,f.bottom-28-i*7,1.5+i%2,0,Math.PI*2);ctx.fill()}
    }
    else {
      ctx.save();ctx.translate(b.x+b.w/2,f.bottom-36);ctx.rotate((f.bottom-b.y)/100)
      alpineSprite(ctx,'snowball',-36,-36,72,72);ctx.restore()
      ctx.fillStyle='#ecf1f5';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(b.x+b.w/2+Math.sin(i*4.1)*18,f.top-6-i*9,1.5+i%2,0,Math.PI*2);ctx.fill()}
    }
  }
  drawAlpineTerrain(ctx,level,{left:x,top:y,right:x+width,bottom:y+height})
  decorations('front')
  for(const e of level.entities) {
    if(e.kind==='playerSpawn'||e.kind==='slope'||e.kind==='crumblingLedge')continue
    const m=state.mechanisms.find(m=>m.id===e.id)
    if(!drawThemedMechanism(ctx,level,e,{mechanism:m,runtime:state,elapsedSeconds:t,view:{left:x,top:y,right:x+width,bottom:y+height}})
      &&!alpineEntity(ctx,e,m,a,rain,state.cavern?.cracks[e.id]??0)&&m)fallback(e,m,{x,y,width,height})
  }
  if(a?.anchor){ctx.strokeStyle='#d6a859';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.anchor.x,a.anchor.y);ctx.quadraticCurveTo((a.anchor.x+p.x)/2-8,(a.anchor.y+p.y)/2+(a.ropeTaut?0:12),p.x,p.y+4);ctx.stroke()}
  const torch=!rain&&!!state.cavern,walking=p.grounded&&Math.abs(p.velocityX)>8
  const sliding=state.phase==='playing'&&state.cavern?.sliding===true
  const pose=a?.storm?(a.resisting?`hero-storm-${Math.floor(Math.abs(p.x)/20)%2}`:'hero-storm-2'):a?.climbing?(a.hammerSeconds>0?'hero-hammer':`hero-climb-${Math.floor(t*3)%2}`)
    :!p.grounded?(p.velocityY<0?'hero-jump':'hero-fall'):torch?(walking?`hero-torch-${Math.floor(t*6)%2}`:'hero-torch-idle'):walking?`hero-walk-${Math.floor(t*8)%4}`:'hero-idle'
  ctx.save();ctx.translate(p.x,p.y+(sliding?8:14));ctx.scale(sliding?state.cavern!.facing:a?.storm?(level.entities.find(e=>e.id===a.storm)?.parameters.blowsLeft?1:-1):state.cavern?.facing??(p.velocityX<0?-1:1),1)
  if(sliding)alpineSprite(ctx,`${rain?'rain-':''}shared-slide-hero`,-18,-24,36,24)
  else alpineHero(ctx,pose)
  if(torch&&(state.cavern?.lampSeconds??0)>0&&!a?.climbing&&!a?.storm&&p.grounded){ctx.fillStyle='#ffd087';ctx.beginPath();ctx.moveTo(13,-37);ctx.quadraticCurveTo(9,-44,17,-54-Math.sin(t*19));ctx.quadraticCurveTo(23,-42,18,-37);ctx.fill()}
  ctx.restore()
  alpineWeather(ctx,level,state,{x,y,width,height})
  if(torch){const glow=ctx.createRadialGradient(p.x+15,p.y-25,0,p.x+15,p.y-25,240);glow.addColorStop(.22,'#1f304300');glow.addColorStop(1,(state.cavern?.lampSeconds??0)>0?'#1f30431a':'#1f30434d');ctx.fillStyle=glow;ctx.fillRect(x,y,width,height)}
  paintMovingMarkedShores(ctx,level,state)
  paintFlameVents(ctx,state,level)
  ctx.restore()
}
