import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
type Sprite = (ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number) => boolean
type View = {left:number;top:number;right:number;bottom:number}
type Shelf = {left:number;right:number;top:number}
const cache = new WeakMap<LevelDocumentV2, {top:Shelf;foot:Shelf;index:number}[]>()
// Same presentation-only mountain roots as AlpineLandscape in the shared client.
// One-way platforms retain their actual collision semantics.
function supports(level:LevelDocumentV2) {
  let result=cache.get(level);if(result)return result
  const shelves:Shelf[]=[],width=level.dimensions.width
  for(let row=0;row<level.dimensions.height;row++) {
    const edge=(x:number)=>level.terrain[row*width+x]==='oneWay'||level.terrain[row*width+x]==='solid'&&(row===0||level.terrain[(row-1)*width+x]!=='solid')
    let col=0;while(col<width){if(!edge(col)){col++;continue}const start=col;while(col<width&&edge(col))col++;shelves.push({left:start*32,right:col*32,top:row*32})}
  }
  result=shelves.map((top,index)=>{const bottom=level.dimensions.height*32+128,drift=(bottom-top.top)*.70*((top.left+top.right)/2<width*16?-1:1);return {top,index,foot:{left:top.left+drift-130,right:top.right+drift+130,top:bottom}}})
  cache.set(level,result);return result
}
function path(ctx:CanvasRenderingContext2D,points:number[][]){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath()}
export function alpineMountainRoots(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,view:View,fill:(ctx:CanvasRenderingContext2D,view:View)=>void) {
  for(const {top,foot} of [...supports(level)].reverse()) {
    if(top.top+7>view.bottom||foot.top<view.top||Math.min(top.left-70,foot.left)>view.right||Math.max(top.right+70,foot.right)<view.left)continue
    if(level.entities.some(e=>e.kind==='climbWall'&&e.y*32===top.top&&(top.right===e.x*32||top.left===(e.x+e.width)*32)))continue
    const bottom=foot.top,left=Math.min(top.left-70,foot.left),right=Math.max(top.right+70,foot.right),depth=bottom-top.top,sign=(foot.left+foot.right)<(top.left+top.right)?-1:1,shoulder=Math.min(110,depth*.25),flank=Math.min(300,depth*.6)
    ctx.save();path(ctx,[[top.left+4,top.top+7],[top.right-4,top.top+7],[top.right+sign*shoulder*.7+25,top.top+shoulder],[top.right+sign*flank*.7+65,top.top+flank],[foot.right,bottom],[foot.left,bottom],[top.left+sign*flank*.7-65,top.top+flank],[top.left+sign*shoulder*.7-25,top.top+shoulder]]);ctx.clip()
    fill(ctx,{left:Math.max(left,view.left),right:Math.min(right,view.right),top:Math.max(top.top+7,view.top),bottom:Math.min(bottom,view.bottom)})
    ctx.restore()
  }
}
export function alpineCliff(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,e:LevelEntity,sprite:Sprite,fill:(ctx:CanvasRenderingContext2D,view:View)=>void,view?:View) {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
  if(view&&(y-130>view.bottom||level.dimensions.height*32+128<view.top||x-420>view.right||x+w+420<view.left))return
  const left=e.x>0&&level.terrain[e.y*level.dimensions.width+e.x-1]==='solid',sign=left?1:-1,edge=left?x+18:x+w-18,outer=left?x-32:x+w+32,bottom=level.dimensions.height*32+100
  ctx.save();path(ctx,[[edge,bottom],[edge-sign*9,y+h-55],[edge+sign*6,y+h*.6],[edge-sign*4,y+70],[outer,y+3],[edge+sign*32,y-39],[edge+sign*74,y-18],[edge+sign*135,y+140],[edge+sign*250,y+Math.min(480,bottom-y-40)],[edge+sign*400,bottom]]);ctx.clip()
  fill(ctx,view??{left:edge-420,top:y-40,right:edge+420,bottom})
  ctx.restore()
  for(let n=0;n<e.height;n++){const py=y+h-n*32-12;if(view&&(py<view.top-40||py>view.bottom+40))continue;ctx.save();ctx.translate(edge+Math.sin(n*2.3)*7,py);ctx.scale(n%2===0?1:-1,1);sprite(ctx,`hold-${n%2}`,-14,-9,28+n%3*4,18+n%2*7);ctx.restore()}
  // A soft lower edge joins the painted peak to its continuous world-space root.
  const px=left?edge+12:edge-146
  for(let n=0;n<24;n++){ctx.save();ctx.beginPath();ctx.rect(px,y-115+n*470/24,138,470/24+.5);ctx.clip();ctx.globalAlpha*=Math.max(0,Math.min(1,1-(n*470/24-145)/325));sprite(ctx,`crag-${(e.x+e.y)%3}`,px,y-115,138,470);ctx.restore()}
}
export function alpineSnowSlopes(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,view:View,fill:(ctx:CanvasRenderingContext2D,view:View)=>void) {
  if(level.themeId==='alpine-rain')return
  for(const e of level.entities.filter(e=>e.kind==='slope')) {
    const left=e.x*32,right=(e.x+e.width)*32,high=e.y*32,low=(e.y+e.height)*32,ay=e.parameters.risesRight?low:high,by=e.parameters.risesRight?high:low
    if(high-5>view.bottom||low+110<view.top||left>view.right||right<view.left)continue
    ctx.save();path(ctx,[[left,ay],[right,by],[right,by+100],[left,ay+100]]);ctx.clip();fill(ctx,{left:Math.max(left,view.left),right:Math.min(right,view.right),top:Math.max(high-5,view.top),bottom:Math.min(low+110,view.bottom)});ctx.restore()
    ctx.save();ctx.strokeStyle='#f3f5f5';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(left,ay);ctx.lineTo(right,by);ctx.stroke();ctx.restore()
  }
}
