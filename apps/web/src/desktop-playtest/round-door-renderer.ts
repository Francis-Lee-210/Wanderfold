import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'
import { loadRoundDoorPack, roundActor, roundEntity, roundSprite, roundTerrain } from '../art/round-door-pack'
import { paintFlameVents } from './flame-renderer'
import { decorationVisibility } from '../art/decoration-visibility'
import { drawPaperSprite } from '../art/paper-atlas'
import { paintAlpineFallback } from './alpine-fallback'
import { paintMovingMarkedShores } from './moving-shore'
import { drawThemedMechanism, sharedMechanismRoles } from '../art/themed-mechanisms'
export function renderRoundDoorRuntime(c:CanvasRenderingContext2D,size:{width:number;height:number},d:LevelDocumentV2,s:DesktopState,fallback:(e:LevelEntity,m:MechanismState,v:{x:number;y:number;width:number;height:number})=>void){
  void loadRoundDoorPack(sharedMechanismRoles(d,true)).catch(()=>{})
  const width=800,scale=size.width/width,height=size.height/scale,p=s.player
  const x=Math.max(0,Math.min(d.dimensions.width*32-width,p.x-width*.42)),y=Math.max(0,Math.min(d.dimensions.height*32-height,p.y-height*.7)),pastoral=d.themeId==='round-door-pastoral'
  c.save();c.clearRect(0,0,size.width,size.height);c.scale(scale,scale);c.fillStyle=pastoral?'#8ba9ab':'#6b6477';c.fillRect(0,0,width,height)
  roundSprite(c,pastoral?'village-day':'cinder-distance',0,0,width,height)
  c.translate(-x,-y)
  const policy=decorationVisibility(d)
  const decorations=(layer:'back'|'front')=>{
    for(let row=Math.max(0,Math.floor(y/32));row<Math.min(d.dimensions.height,Math.ceil((y+height)/32));row++)for(let col=Math.max(0,Math.floor(x/32));col<Math.min(d.dimensions.width,Math.ceil((x+width)/32));col++){
      const i=row*d.dimensions.width+col,kind=d.decorations[layer][i]
      if(kind!=='none'&&!policy.hiddenReason(kind,i))drawPaperSprite(c,kind,col*32,row*32)
    }
  }
  decorations('back');roundTerrain(c,d,{left:x,top:y,right:x+width,bottom:y+height})
  paintAlpineFallback(c,d,s)
  for(const e of d.entities){if(e.kind==='playerSpawn')continue;const m=s.mechanisms.find(m=>m.id===e.id)
    const themed=drawThemedMechanism(c,d,e,{mechanism:m,runtime:s,elapsedSeconds:s.elapsedSeconds,view:{left:x,top:y,right:x+width,bottom:y+height}})
    if(!themed&&!roundEntity(c,e,m,s.cavern?.cracks[e.id]??0)&&m)fallback(e,m,{x,y,width,height})
    if(!themed&&e.activation){const a=e.activation;c.fillStyle=m?.active?'#b9d5ad':'#f6c76e';c.fillRect(a.x*32,(a.y+a.height)*32-4,a.width*32,4)}
  }
  decorations('front')
  paintMovingMarkedShores(c,d,s)
  const pose=!p.grounded?(p.velocityY<0?'jump':'fall'):Math.abs(p.velocityX)>8?`walk-${Math.floor(Math.abs(p.x)/14)%4}`:'idle'
  const sliding=s.phase==='playing'&&s.cavern?.sliding===true
  c.save();c.translate(p.x,p.y+(sliding?8:14));c.scale(s.cavern?.facing??(p.velocityX<0?-1:1),1)
  if(sliding)roundSprite(c,`${pastoral?'':'volcanic-'}shared-slide-hero`,-18,-24,36,24)
  else roundActor(c,`hero-bare-${pose}`,0,0,52)
  c.restore();paintFlameVents(c,s,d);c.restore()
}
