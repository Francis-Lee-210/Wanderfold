import type { DesktopState } from './types'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { traversalMaterial } from '../art/themed-traversal'
/** Works after any theme change; hazard state comes only from shared Dart. */
export function paintFlameVents(c:CanvasRenderingContext2D,state:DesktopState,level:LevelDocumentV2) {
  if(!state.flames?.length || !['glowworm-gouache-v1','alpine-gouache-v1','round-door-gouache-v1'].includes(level.assetPackId))return
  const material=traversalMaterial(level)
  for(const f of state.flames){
    const b=f.bounds,x=(b.left+b.right)/2,y=b.bottom
    c.save(); c.setLineDash([])
    material.sprite(c,'vent',b.left-4,y-10,b.right-b.left+8,22)
    if(f.phase==='active'){
      const drawn=material.sprite(c,`flame-${Math.floor(state.tick/7)%6}`,b.left,b.top,b.right-b.left,y-b.top)
      if (!drawn) {
        c.fillStyle='#ef803e';c.beginPath();c.moveTo(b.left,y);c.lineTo(x,b.top);c.lineTo(b.right,y);c.fill()
        c.fillStyle='#ffe5a3';c.fillRect(x-3,b.top+(y-b.top)*.3,6,(y-b.top)*.7)
      }
    }else if(f.phase==='warning'){
      c.fillStyle='#ffbd50';c.beginPath();c.ellipse(x,y-3,12,3,0,0,Math.PI*2);c.fill()
      c.strokeStyle='#ffbd50';c.lineWidth=2;c.beginPath();c.moveTo(x,y-24);c.lineTo(x,y-17);c.stroke();c.beginPath();c.arc(x,y-13,1.5,0,Math.PI*2);c.fill()
    }else if(f.phase==='cooling'){
      c.fillStyle='#9e949a66';c.beginPath();c.arc(x,y-8-f.progress*18,3+f.progress*4,0,Math.PI*2);c.fill()
    }
    c.restore()
  }
}
