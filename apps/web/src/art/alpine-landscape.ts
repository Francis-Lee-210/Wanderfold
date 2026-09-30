import type { LevelDocumentV2 } from '@journalocracy/contracts'
type View = {left:number;top:number;right:number;bottom:number}
function path(ctx:CanvasRenderingContext2D,points:number[][]){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath()}
// Ordinary slope material only. The official 5-2 mountains are not authorable.
export function alpineSnowSlopes(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,view:View,fill:(ctx:CanvasRenderingContext2D,view:View)=>void) {
  if(level.themeId==='alpine-rain')return
  for(const e of level.entities.filter(e=>e.kind==='slope')) {
    const left=e.x*32,right=(e.x+e.width)*32,high=e.y*32,low=(e.y+e.height)*32,ay=e.parameters.risesRight?low:high,by=e.parameters.risesRight?high:low
    if(high-5>view.bottom||low+110<view.top||left>view.right||right<view.left)continue
    ctx.save();path(ctx,[[left,ay],[right,by],[right,by+100],[left,ay+100]]);ctx.clip();fill(ctx,{left:Math.max(left,view.left),right:Math.min(right,view.right),top:Math.max(high-5,view.top),bottom:Math.min(low+110,view.bottom)});ctx.restore()
    ctx.save();ctx.strokeStyle='#f3f5f5';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(left,ay);ctx.lineTo(right,by);ctx.stroke();ctx.restore()
  }
}
