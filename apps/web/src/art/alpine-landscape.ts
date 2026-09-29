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
  const center=(s:Shelf)=>(s.left+s.right)/2
  result=shelves.map((top,index)=>({top,index,foot:shelves.filter(s=>s.top>top.top&&s.top-top.top<=128&&Math.abs(center(s)-center(top))<=150).sort((a,b)=>Math.abs(center(a)-center(top))+a.top-Math.abs(center(b)-center(top))-b.top)[0]??{left:top.left-28,right:top.right+28,top:level.dimensions.height*32+80}}))
  cache.set(level,result);return result
}
function path(ctx:CanvasRenderingContext2D,points:number[][]){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath()}
export function alpineMountainRoots(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,view:View,sprite:Sprite,fill:(ctx:CanvasRenderingContext2D,view:View)=>void) {
  for(const {top,foot,index} of [...supports(level)].reverse()) {
    if(top.top>view.bottom||foot.top+80<view.top)continue
    if(level.entities.some(e=>e.kind==='climbWall'&&e.y*32===top.top&&(top.right===e.x*32||top.left===(e.x+e.width)*32)))continue
    const bottom=foot.top+80,left=Math.min(top.left,foot.left)-20,right=Math.max(top.right,foot.right)+20
    ctx.save();path(ctx,[[top.left+4,top.top+7],[top.right-4,top.top+7],[top.right+12,top.top+48],[foot.right+18,bottom],[foot.left-18,bottom],[top.left-12,top.top+60]]);ctx.clip()
    fill(ctx,{left:Math.max(left,view.left),right:Math.min(right,view.right),top:Math.max(top.top+7,view.top),bottom:Math.min(bottom,view.bottom)})
    ctx.restore()
    if(index%5===1&&level.themeId!=='alpine-rain'){ctx.save();ctx.globalAlpha=.78;sprite(ctx,`crag-${index%3}`,(top.left+top.right)/2<level.dimensions.width*16?top.left-148:top.right-34,top.top-70,180,Math.max(620,bottom-top.top+100));ctx.restore()}
  }
}
export function alpineCliff(ctx:CanvasRenderingContext2D,level:LevelDocumentV2,e:LevelEntity,sprite:Sprite,fill:(ctx:CanvasRenderingContext2D,view:View)=>void,view?:View) {
  const x=e.x*32,y=e.y*32,w=e.width*32,h=e.height*32
  if(view&&(y-130>view.bottom||y+h+130<view.top||x-130>view.right||x+w+130<view.left))return
  const left=e.x>0&&level.terrain[e.y*level.dimensions.width+e.x-1]==='solid',sign=left?1:-1,edge=left?x+18:x+w-18,outer=left?x-32:x+w+32,bottom=level.dimensions.height*32+100
  ctx.save();path(ctx,[[edge,bottom],[edge-sign*9,y+h-55],[edge+sign*6,y+h*.6],[edge-sign*4,y+70],[outer,y+3],[edge+sign*32,y-39],[edge+sign*74,y-18],[edge+sign*135,y+140],[edge+sign*205,bottom]]);ctx.clip()
  fill(ctx,view??{left:edge-210,top:y-40,right:edge+240,bottom})
  ctx.restore()
  for(let n=0;n<e.height;n++){const py=y+h-n*32-12;if(view&&(py<view.top-40||py>view.bottom+40))continue;ctx.save();ctx.translate(edge+Math.sin(n*2.3)*7,py);ctx.scale(n%2===0?1:-1,1);sprite(ctx,`hold-${n%2}`,-14,-9,28+n%3*4,18+n%2*7);ctx.restore()}
  const px=left?edge+12:edge-146;ctx.save();ctx.beginPath();ctx.rect(px,y-125,138,225);ctx.clip();sprite(ctx,`crag-${(e.x+e.y)%3}`,px,y-115,138,470);ctx.restore()
}
