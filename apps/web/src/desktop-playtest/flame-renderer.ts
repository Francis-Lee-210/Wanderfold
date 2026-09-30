import type { DesktopState } from './types'
import { loadRoundDoorPack, roundActor, roundSprite } from '../art/round-door-pack'
/** Works after any theme change; hazard state comes only from shared Dart. */
export function paintFlameVents(c:CanvasRenderingContext2D,state:DesktopState) {
  if(!state.flames?.length)return
  void loadRoundDoorPack().catch(()=>{})
  for(const f of state.flames){
    const b=f.bounds,x=(b.left+b.right)/2,y=b.bottom
    if(!roundSprite(c,'vent',x-25,y-12,50,23)){c.fillStyle='#44343b';c.fillRect(b.left-4,y-6,b.right-b.left+8,8)}
    if(f.phase==='active'){
      c.save();c.beginPath();c.rect(b.left,b.top,b.right-b.left,y-b.top);c.clip()
      if (!roundActor(c,`flame-${1+Math.floor(state.tick/7)%4}`,x,y,y-b.top)) {
        c.fillStyle='#ef803e';c.beginPath();c.moveTo(b.left,y);c.lineTo(x,b.top);c.lineTo(b.right,y);c.fill()
        c.fillStyle='#ffe5a3';c.fillRect(x-3,b.top+(y-b.top)*.3,6,(y-b.top)*.7)
      }
      c.restore()
    }else if(f.phase==='warning'){
      c.fillStyle='#ffbd50';c.beginPath();c.ellipse(x,y-3,12,3,0,0,Math.PI*2);c.fill()
      c.font='bold 16px sans-serif';c.fillText('!',x-3,y-18)
    }else if(f.phase==='cooling'){
      c.fillStyle='#9e949a66';c.beginPath();c.arc(x,y-8-f.progress*18,3+f.progress*4,0,Math.PI*2);c.fill()
    }
  }
}
