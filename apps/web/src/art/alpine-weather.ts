import type { LevelDocumentV2 } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'
const mod=(x:number,n:number)=>((x%n)+n)%n
/** Layered snow sheets, curls and fine streaks shared across reusable Alpine maps. */
export function alpineWeather(ctx:CanvasRenderingContext2D, level:LevelDocumentV2, state:DesktopState, view:{x:number;y:number;width:number;height:number}) {
  const {x,y,width,height}=view,t=state.elapsedSeconds,rain=level.themeId==='alpine-rain',p=state.player
  let strength=state.alpine?.storm?1:0,direction=-1
  for(const e of level.entities.filter(e=>e.kind==='blizzard')){
    const dx=Math.max(e.x*32-p.x,0,p.x-(e.x+e.width)*32),dy=Math.max(e.y*32-p.y,0,p.y-(e.y+e.height)*32),proximity=Math.max(0,1-Math.hypot(dx,dy)/128)
    if(proximity>=strength){strength=proximity;direction=e.parameters.blowsLeft?-1:1}
  }
  ctx.save();ctx.strokeStyle=rain?'#eef4f24d':'#eef4f2a6';ctx.fillStyle='#eef4f2a6';ctx.lineWidth=rain?1:1.8;ctx.lineCap='round'
  for(let i=0;i<(rain?90:65);i++){const px=x+mod(i*137.37+t*(rain?-65:18),width),py=y+mod(i*97.13+t*(rain?360:40),height)
    if(rain){ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-5,py+17);ctx.stroke()}else{ctx.beginPath();ctx.arc(px,py,.8+i%3*.45,0,Math.PI*2);ctx.fill()}}
  if(strength===0){ctx.restore();return}
  const gust=.78+.22*Math.sin(t*1.7);ctx.fillStyle=`rgba(207,224,234,${strength*.12})`;ctx.fillRect(x,y,width,height)
  for(let i=0;i<4;i++){const py=y+mod(i*113+t*36,height);ctx.beginPath();ctx.moveTo(x-60,py);ctx.quadraticCurveTo(x+width/2,py-45,x+width+60,py+80);ctx.lineTo(x+width+60,py+110);ctx.quadraticCurveTo(x+width/2,py+8,x-60,py+28);ctx.closePath();ctx.fillStyle=`rgba(224,237,242,${strength*gust*.045})`;ctx.fill()}
  for(let i=0;i<185;i++){const depth=i%3,speed=170+depth*120,px=x+mod(i*89.73+direction*t*speed,width),py=y+mod(i*53.19+t*(75+depth*38)+Math.sin(t+i)*9,height),length=(10+depth*15+i%5)*strength*gust
    ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+direction*length*.55,py+length*.13,px+direction*length,py+length*.43);ctx.strokeStyle=`rgba(245,248,245,${strength*(.22+depth*.15)})`;ctx.lineWidth=.7+depth*.6;ctx.stroke()
    if(i%4===0){ctx.beginPath();ctx.ellipse(px,py,(3+depth*1.5)/2,.75,0,0,Math.PI*2);ctx.fillStyle=`rgba(249,249,242,${strength*.7})`;ctx.fill()}}
  ctx.restore()
}
