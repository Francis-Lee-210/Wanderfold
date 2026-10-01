import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'
import { loadRoundDoorPack, roundActor, roundEntity, roundSprite, roundTerrain } from '../art/round-door-pack'
import { paintFlameVents } from './flame-renderer'
export function renderRoundDoorRuntime(c:CanvasRenderingContext2D,size:{width:number;height:number},d:LevelDocumentV2,s:DesktopState,fallback:(e:LevelEntity,m:MechanismState,v:{x:number;y:number;width:number;height:number})=>void){
  void loadRoundDoorPack().catch(()=>{})
  const width=800,scale=size.width/width,height=size.height/scale,p=s.player
  const x=Math.max(0,Math.min(d.dimensions.width*32-width,p.x-width*.42)),y=Math.max(0,Math.min(d.dimensions.height*32-height,p.y-height*.7)),pastoral=d.themeId==='round-door-pastoral'
  c.save();c.clearRect(0,0,size.width,size.height);c.scale(scale,scale);c.fillStyle=pastoral?'#8ba9ab':'#6b6477';c.fillRect(0,0,width,height)
  if(!pastoral)roundSprite(c,'cinder-distance',0,0,width,Math.max(height,450))
  c.translate(-x,-y);roundTerrain(c,d,{left:x,top:y,right:x+width,bottom:y+height})
  for(const e of d.entities){if(e.kind==='playerSpawn')continue;const m=s.mechanisms.find(m=>m.id===e.id)
    if(!roundEntity(c,e,m,s.cavern?.cracks[e.id]??0)&&m)fallback(e,m,{x,y,width,height})
    if(e.activation){const a=e.activation;c.fillStyle=m?.active?'#b9d5ad':'#f6c76e';c.fillRect(a.x*32,(a.y+a.height)*32-4,a.width*32,4)}
  }
  const pose=!p.grounded?(p.velocityY<0?'jump':'fall'):Math.abs(p.velocityX)>8?`walk-${Math.floor(Math.abs(p.x)/14)%4}`:'idle'
  c.save();c.translate(p.x,p.y+14);c.scale(p.velocityX<0?-1:1,1);roundActor(c,`hero-cloak-${pose}`,0,0,52);c.restore();paintFlameVents(c,s);c.restore()
}
