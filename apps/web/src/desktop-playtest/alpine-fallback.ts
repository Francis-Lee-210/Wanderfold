import { hasThemeArtwork } from '../art/unavailable-art'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import type { DesktopState } from './types'
/** Older themes retain visible alpine physics after a non-destructive theme change. */
export function paintAlpineFallback(ctx: CanvasRenderingContext2D, level: LevelDocumentV2, state: DesktopState, options: { hazards?: boolean; climbWalls?: boolean } = {}) {
  const a=state.alpine;if(!a)return
  for(const e of level.entities){if(!hasThemeArtwork(level,e))continue;const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
    if(e.kind==='climbWall'&&options.climbWalls!==false){ctx.fillStyle='#698a9655';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#f0e6d2';ctx.lineWidth=3;for(let dy=12;dy<h;dy+=32){ctx.beginPath();ctx.moveTo(x+w/2-10,y+dy);ctx.lineTo(x+w/2+10,y+dy-3);ctx.stroke()}}
    else if(e.kind==='piton'){ctx.fillStyle=a.confirmed.includes(e.id)?'#ffcf6c':'#f0e6d2';ctx.beginPath();ctx.arc(x+16,y+16,6,0,Math.PI*2);ctx.fill()}
    else if(e.kind==='blizzard'&&options.hazards!==false){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#47566922';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#eef4f299';ctx.lineWidth=2;for(let i=0;i<40;i++){const px=x+((i*41+state.elapsedSeconds*(e.parameters.blowsLeft?-100:100))%w+w)%w,py=y+i*67%h;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+(e.parameters.blowsLeft?-18:18),py+3);ctx.stroke()}ctx.restore()}
  }
  for(const h of options.hazards===false?[]:a.hazards){const e=level.entities.find(e=>e.id===h.id)!
    if(h.phase==='warning'){ctx.fillStyle='#f8cf75';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc((e.x+e.width/2)*32+Math.sin(i*7)*18,e.y*32+(state.elapsedSeconds*35+i*9)%48,2,0,Math.PI*2);ctx.fill()}}
    if(h.front){const f=h.front;ctx.fillStyle=e.kind==='rockfall'?'#555663':'#e0e8ee';ctx.beginPath();ctx.roundRect(f.left,f.top,f.right-f.left,f.bottom-f.top,e.kind==='avalanche'?36:9);ctx.fill()}
  }
  if(a.anchor){ctx.strokeStyle='#d6a859';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.anchor.x,a.anchor.y);ctx.lineTo(state.player.x,state.player.y+4);ctx.stroke()}
}
