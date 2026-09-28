import {readFileSync, writeFileSync} from 'node:fs';
import {COMPONENTS, CHANNELS, componentDefaults, canonicalHash, parseLevelV2} from '../../packages/contracts/dist/index.js';
const root = new URL('../../apps/mobile/assets/levels/', import.meta.url);
const checking = process.argv.includes('--check');
function write(url, text) {
  if (checking) {
    if (readFileSync(url, 'utf8') !== text) throw new Error(`Generated level drift: ${url.pathname}`);
  } else writeFileSync(url, text);
}
const names = ['The sheep trail','Limestone steps','The high ridge','The folded crossing','The windward descent','The north gate','A lantern at the threshold','Listen in the dark','The first stream','Echo shelves','The waking colony','Silk above the path','A river in the rock','The low passage','The resting ledge','The mirror alcove','Stone that remembers','The braided stream','A ceiling of silk','The last rest','The narrow run','Water and stone','The final crossing','A quieter shore'];
const sections=[];
async function section(index) {
  const outdoor=index<6, width=128,height=36;
  const d={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'glowworm-gouache-v1',title:`Glowworm · ${names[index]}`,dimensions:{width,height,tileSize:32},terrain:Array(width*height).fill('empty'),decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
  const floors=Array(width).fill(24);
  const add=(kind,x,y,w=COMPONENTS[kind].width[2],h=COMPONENTS[kind].height[2],parameters={},activation=null)=>{
    const def=COMPONENTS[kind],source=def.sources[0],binding=source?`ch-${source}`:null;
    if(source&&!d.channels.some(c=>c.id===binding)) d.channels.push({id:binding,source,fallback:CHANNELS[source].fallback});
    const entity={id:`${kind}-${d.entities.length}`,kind,definitionVersion:def.version,x,y,width:w,height:h,rotation:0,parameters:{...componentDefaults(kind),...parameters},binding,activation:source?(activation??{x,y:Math.max(0,y-2),width:Math.min(w,width-x),height:Math.min(h+2,height-Math.max(0,y-2))}):null,track:[]};
    d.entities.push(entity);return entity;
  };
  const gap=(x,w)=>{for(let i=x;i<x+w;i++)floors[i]=36;};
  const ramp=(x,w,h,rises)=>{const low=floors[x];const high=low-h;
    add('slope',x,high,w,h,{risesRight:rises});
    for(let i=x;i<x+w;i++) floors[i]=low;
    for(let i=x+w;i<width;i++)floors[i]=rises?high:low;
  };
  if(outdoor) {
    // Successive high terraces give a real climb, not a background-only hill.
    ramp(12 + (index % 3) * 2,12 + (index % 2) * 3,3,true);
    ramp(42 + (index % 3) * 2,12 + (index % 2) * 2,3,true);
    // Downhill shoulder leads into a readable slide jump.
    add('slope',80,18,12,3,{risesRight:false});
    for(let x=80;x<92;x++)floors[x]=21;
    for(let x=92;x<128;x++)floors[x]=21;
    gap(103,5);
    add('slideZone',88,14,30,12,{}, {x:88,y:14,width:30,height:12});
    if(index===3) {
      gap(64,6);add('foldingBridge',64,18,6,1,{}, {x:60,y:16,width:4,height:2});
    } else if(index===5) {
      // Full disc occupies an empty eight-by-eight footprint; the deck is at its centre.
      gap(64,8);add('compassBridge',64,14,8,8,{}, {x:60,y:16,width:4,height:2});
    } else {gap(67,3);}
  } else {
    add('headlamp',0,0,128,36,{durationMs:6000}, {x:0,y:0,width:128,height:36});
    const archX = index === 13 ? 82 : 80 + (index % 3) * 2;
    if(index>=13)add('slideZone',archX-4,18,15,8,{}, {x:archX-4,y:18,width:15,height:8});
    // First reach teaches small gaps before the later combined encounters.
    const gaps = index < 10
      ? [[28], [33,91], [27,65,101], [31,68,105]][index-6]
      : [26+(index%4)*2,64,99+(index%3)*2];
    for(const x of gaps)if(index!==15 || x!==64)gap(x,index<10?2:3);
    if(index>=8 && index!==15) {
      add('sideCurrent',44+(index%3)*2,22,6,2,{periodMs:5000+(index%3)*1000},null);gap(55,2);
    }
    if(index>=10) {
      for(const x of [18,57,92])add('lightSwarm',x,20,2,2,{travel:480}, {x:x-5,y:19,width:14,height:5});
      for(const [x,len] of [[38+(index%3),2+index%2],[74+(index%3),3],[111+(index%4),2]])add('glowThread',x,18,1,len,{clearance:0});
    }
    if(index>=13) {
      // This silk reaches to 18 px above the floor: slide under it, don't jump.
      add('glowThread',archX+3,19,1,5,{clearance:18});
      add('lowArch',archX,21,7,3);
    }
    if(index>=16) {
      gap(64,6);add('crumblingLedge',64,24,3,1);add('crumblingLedge',67,24,3,1);
    }
    if(index>=20) {
      add('sideCurrent',93,22,6,2,{force:1500});
      add('glowThread',96,18,1,3);
    }
    if(index===15) {
      // Optional side shelf sits just two tiles above the trail, with visible approach/return steps.
      for(let x=42;x<46;x++)d.terrain[23*width+x]='oneWay';
      for(let x=46;x<50;x++)d.terrain[22*width+x]='oneWay';
      add('prismBridge',50,20,6,3,{target:220,tolerance:80,dwellMs:800},{x:46,y:20,width:4,height:2});
      for(let x=56;x<61;x++)d.terrain[22*width+x]='oneWay';
      for(let x=61;x<64;x++)d.terrain[23*width+x]='oneWay';
      add('fixedLamp',58,21,1,1,{radius:220});
    }
  }
  const cp=({2:1,6:2,10:3,14:4,19:5})[index]??null;
  add('playerSpawn',2,floors[2]-1);
  if(cp)add('checkpoint',5,floors[5]-1);
  add('goal',125,floors[125]-1);
  for(let x=0;x<width;x++)for(let y=floors[x];y<height;y++)d.terrain[y*width+x]='solid';
  // Slope triangles contain no rectangle tiles; renderer/collision use the actual slope.
  const asset=`glowworm-${String(index+1).padStart(2,'0')}.v2.json`;
  parseLevelV2(d,'playable');write(new URL(asset,root),JSON.stringify(d)+'\n');
  let hint=outdoor?'Climb the limestone trail. Tilt right on the downhill marks to slide; jump before a gap.':index<10?'Make one short sound, then leave a quiet pause. The headlamp reveals only the next few steps.':index<14?'Wake nearby light colonies with a short sound. The ceiling larvae stay attached: their silk is dangerous.':index<20?'Tilt to slide beneath low arches. Cross cracking stone promptly and watch the stream weaken.':'Combine what you learned. Rest before moving; wake a colony before committing to the next crossing.';
  if(index===3)hint='Stand on the gold shore. Hold neutral briefly, then tilt right gently, align the deck with its dovetail catch and hold until locked.';
  if(index===5)hint='Stand at the compass ring. Turn away from N first, then face magnetic north and hold until the deck locks.';
  if(index===15)hint='Two low steps lead to an optional mirror shelf beside the main trail. Rotate your phone to aim its fixed beam; return to this path afterward.';
  sections.push({id:`reach-${index+1}`,asset,hash:await canonicalHash(d),zone:outdoor?'pasture':index===6?'entrance':index<10?'cave':index<19?'colony':'trial',label:names[index],hint,checkpoint:cp});
}
for(let i=0;i<24;i++)await section(i);
// One bounded final map: a manually controlled ferry, safe cinematic journey,
// then an ordinary on-foot exit. The cinematic trajectory is manifest-owned.
const width=128,height=36;
const ferry={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'glowworm-gouache-v1',title:'Glowworm · The starlit water',dimensions:{width,height,tileSize:32},terrain:Array(width*height).fill('empty'),decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
for(let x=0;x<128;x++)if(x<10||x>=117)for(let y=24;y<36;y++)ferry.terrain[y*128+x]='solid';
// A docked boat deck and short gangway meet the bank at the same height.
for(let x=111;x<117;x++)ferry.terrain[24*128+x]='oneWay';
for(const [kind,x,y] of [['playerSpawn',2,23],['checkpoint',5,23],['goal',126,23]])ferry.entities.push({id:kind,kind,definitionVersion:1,x,y,width:1,height:1,rotation:0,parameters:componentDefaults(kind),binding:null,activation:null,track:[]});
parseLevelV2(ferry,'playable');const asset='glowworm-ferry.v2.json';write(new URL(asset,root),JSON.stringify(ferry)+'\n');
sections.push({id:'starlit-water',asset,hash:await canonicalHash(ferry),zone:'ferry',label:'The starlit water',hint:'Walk onto the ferry, then tilt gently right. Stop by the waiting ferryman. Once he takes the helm, relax and watch the cave unfold.',checkpoint:6});
const manifest={schemaVersion:1,id:'glowworm-cavern',rulesVersion:'swaybound-1/cavern-1',assetPackId:'glowworm-gouache-v1',title:'5-1 · Glowworm Cavern',scenicSeconds:120,sections};
write(new URL('glowworm-cavern.stage.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(`Validated ${sections.length} sections; stage hash ${await canonicalHash(manifest)}`);

const campaign=JSON.parse(readFileSync(new URL('campaign.json',root)));
if(!campaign.chapters.some(c=>c.number===5))campaign.chapters.push({number:5,title:'Beneath the living stars'});
const official={id:'glowworm-cavern',chapter:5,number:1,kind:'story',title:manifest.title,summary:'Climb a sheep trail, find light in the dark, and drift beneath living stars.',briefing:['Tilt right on marked slopes to slide. Short sounds refresh a small warm headlamp and wake nearby guiding lights.','Avoid ceiling silk, watch the water cycle, and cross cracking ledges promptly. Six rest lanterns preserve progress.','Board the final ferry and tilt gently right. The ferryman takes over for a peaceful journey. Walk ashore to finish.'],asset:'glowworm-cavern.stage.json',contentHash:await canonicalHash(manifest)};
const index=campaign.levels.findIndex(l=>l.id===official.id);
if(index<0)campaign.levels.push(official);else campaign.levels[index]=official;
write(new URL('campaign.json',root),JSON.stringify(campaign,null,2)+'\n');
