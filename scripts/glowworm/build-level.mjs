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
  const outdoor=index<6, width=[74,82,92,68,100,74,58,70,84,86,82,88,96,82,72,80,88,96,92,68,96,104,94,48][index],height=36;
  const d={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'glowworm-gouache-v1',title:`Glowworm · ${names[index]}`,dimensions:{width,height,tileSize:32},terrain:Array(width*height).fill('empty'),decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
  const floors=Array(width).fill(index===4?16:index===23?22:24);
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
  const down=(x,w,h)=>{const top=floors[x];add('slope',x,top,w,h,{risesRight:false});for(let i=x;i<width;i++)floors[i]=top+h;};
  const slide=(x,w)=>add('slideZone',x,Math.min(...floors.slice(x,x+w))-5,w,12,{}, {x,y:Math.min(...floors.slice(x,x+w))-5,width:w,height:12});
  const swarm=(x)=>add('lightSwarm',x,floors[x]-2,2,2,{travel:360,durationMs:24000,radius:320},{x:Math.max(0,x-5),y:floors[x]-5,width:Math.min(14,width-Math.max(0,x-5)),height:5});
  const silk=(x,length=3,clearance=0,y=18)=>add('glowThread',x,y,1,length,{clearance});
  const water=(x,w=6,force=900,period=6000)=>add('sideCurrent',x,floors[x]-2,w,2,{force,periodMs:period});
  const stone=(x)=>add('spikeUp',x,floors[x]-1,1,1);
  const arch=(x,w=6)=>{slide(x-6,w+12);add('lowArch',x,21,w,3);silk(x+2,5,18,19);};
  const crumble=(x,w,split=3)=>{gap(x,w);for(let i=0;i<w;i+=split)add('crumblingLedge',x+i,24,Math.min(split,w-i),1,{warningMs:1100});};
  if(!outdoor)add('headlamp',0,0,width,height,{durationMs:6000},{x:0,y:0,width,height});
  // Each reach has an authored encounter, not a repeated 128-cell template.
  switch(index) {
    case 0:
      ramp(8,12,3,true);gap(38,2);down(50,10,3);slide(47,23);gap(62,4);break;
    case 1:
      ramp(8,10,2,true);gap(23,2);ramp(32,8,3,true);gap(49,3);stone(64);break;
    case 2:
      ramp(8,12,3,true);ramp(34,10,3,true);gap(51,3);ramp(60,12,2,true);gap(82,3);break;
    case 3:
      ramp(8,12,3,true);gap(32,6);add('foldingBridge',32,21,6,1,{}, {x:28,y:19,width:4,height:2});down(48,12,3);break;
    case 4:
      down(10,18,4);slide(5,35);gap(34,5);down(50,14,4);slide(44,36);gap(73,5);break;
    case 5:
      ramp(8,12,3,true);gap(32,8);add('compassBridge',32,17,8,8,{}, {x:28,y:19,width:4,height:2});ramp(48,10,2,true);gap(63,3);break;
    case 6:
      add('fixedLamp',7,23,1,1,{radius:220});gap(22,2);gap(41,2);break;
    case 7:
      gap(24,3);gap(45,3);stone(58);break;
    case 8:
      water(18,7,650);gap(30,3);gap(48,3);water(58,7,900);gap(70,3);break;
    case 9:
      gap(24,8);for(const x of [24,29])for(let i=x;i<x+3;i++)d.terrain[24*width+i]='oneWay';
      ramp(38,9,2,true);down(65,9,2);stone(78);break;
    case 10:
      swarm(12);swarm(46);gap(28,3);silk(41,3,0,19);gap(60,3);silk(73,3,0,19);break;
    case 11:
      swarm(12);swarm(48);silk(26,3,0,20);stone(38);gap(55,3);silk(73,3,0,20);break;
    case 12:
      swarm(14);water(20,6,950);gap(29,3);ramp(39,8,2,true);swarm(48);gap(54,3);water(62,6,1150);swarm(69);gap(73,3);down(81,8,2);break;
    case 13:
      swarm(12);arch(30,7);swarm(47);gap(53,3);stone(68);break;
    case 14:
      swarm(17);crumble(26,6);gap(49,3);silk(60,3,0,19);break;
    case 15:
      swarm(16);gap(26,3);
      for(let x=42;x<46;x++)d.terrain[23*width+x]='oneWay';
      for(let x=46;x<50;x++)d.terrain[22*width+x]='oneWay';
      add('prismBridge',50,20,6,3,{target:220,tolerance:80,dwellMs:800},{x:46,y:20,width:4,height:2});
      for(let x=56;x<61;x++)d.terrain[22*width+x]='oneWay';
      for(let x=61;x<64;x++)d.terrain[23*width+x]='oneWay';
      add('fixedLamp',43,22,1,1,{radius:210});add('fixedLamp',58,21,1,1,{radius:240});break;
    case 16:
      swarm(14);gap(26,8);for(const x of [26,29,32])add('crumblingLedge',x,24,2,1,{warningMs:1100});stone(43);swarm(54);crumble(61,6);silk(78,3,0,19);break;
    case 17:
      swarm(13);water(20,5,900);gap(28,3);swarm(39);water(43,5,650,4500);gap(51,3);swarm(64);crumble(69,6);silk(84,3,0,18);break;
    case 18:
      swarm(12);arch(24,5);swarm(40);gap(46,3);stone(59);silk(72,3,0,20);gap(82,3);break;
    case 19:
      swarm(12);water(20,5,900);gap(29,3);arch(45,5);break;
    case 20:
      swarm(12);arch(26,6);gap(44,3);swarm(53);crumble(61,6);water(76,6,1050);stone(88);break;
    case 21:
      swarm(13);water(20,7,1050);gap(31,3);swarm(41);gap(47,8);for(const x of [47,50,53])add('crumblingLedge',x,24,2,1,{warningMs:1000});ramp(66,8,2,true);swarm(78);silk(87,3,0,17);gap(95,3);break;
    case 22:
      swarm(10);arch(22,6);swarm(36);crumble(43,6);water(58,6,1100);swarm(65);gap(70,3);silk(83,3,0,20);break;
    case 23:
      swarm(12);down(18,12,2);add('fixedLamp',38,23,1,1,{radius:200});break;
  }

  const cp=({2:1,6:2,10:3,14:4,19:5})[index]??null;
  add('playerSpawn',2,floors[2]-1);
  if(cp)add('checkpoint',5,floors[5]-1);
  add('goal',width-3,floors[width-3]-1);
  for(let x=0;x<width;x++)for(let y=floors[x];y<height;y++)d.terrain[y*width+x]='solid';
  // Slope triangles contain no rectangle tiles; renderer/collision use the actual slope.
  const asset=`glowworm-${String(index+1).padStart(2,'0')}.v2.json`;
  parseLevelV2(d,'playable');write(new URL(asset,root),JSON.stringify(d)+'\n');
  const hints = [
    'Climb the sheep trail. At the gold arrows, hold neutral briefly, then tilt right to slide and jump the gap.',
    'Climb the limestone steps. Jump over the pointed stone; leave room to land.',
    'Rest at the lantern, then climb three higher terraces toward the ridge.',
    'Stand on the gold shore. Hold neutral briefly, then tilt right and hold until the dovetail locks.',
    'Two descents, two slide jumps. Return to neutral before the second gold mark, then tilt right again.',
    'Stand at the compass ring. Turn away from N first, then return to magnetic north and hold until locked.',
    'Stay quiet for three seconds at the lantern. One short sound gives six seconds of warm headlamp light.',
    'Use short sounds before moving into darkness. Jump gaps and pointed stone; leave a quiet pause between sounds.',
    'Watch each stream weaken, then cross and jump before its edge. Do not let strong water carry you into the gap.',
    'Choose the next ledge before jumping. The path rises and falls through the echo shelves.',
    'Wake a nearby colony with a short sound. Its cool light reaches much farther than your headlamp.',
    'Walk below low silk; jump over stone only where the ceiling is clear.',
    'Wake the next colony before crossing the stream. Watch the high shelf and the second water outlet.',
    'At the gold arrows, hold neutral, then tilt right to slide under the low rock and silk. Stand before the jump.',
    'The cracked ledges hold briefly. Keep moving to firm ground, then pause and plan the next crossing.',
    'Two low steps lead to the optional mirror shelf. Rotate the phone to align the beam. The lower route stays open.',
    'Cross small crumbling islands with short controlled jumps. There is firm ground before the next crossing.',
    'The two outlets run at different rhythms. Find a quiet moment before each jump and a safe ledge afterward.',
    'Slide beneath silk, stand for the stone jump, then walk under the next low thread.',
    'Rest, wake the lights, then rehearse one stream and one low arch before the final challenge.',
    'Slide, jump, cross cracking stone, then watch the last stream. Reset your grip at each gold mark.',
    'Cross the stream, step between crumbling islands, then climb toward the next colony.',
    'Use each safe ledge: low passage, cracking crossing, water, then the final low silk.',
    'Follow the quiet slope to the warm shore lantern. The ferry is close.'
  ];
  const hint = hints[index];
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
const official={id:'glowworm-cavern',chapter:5,number:1,kind:'story',title:manifest.title,summary:'Climb a sheep trail, find light in the dark, and drift beneath living stars.',briefing:['Hold neutral before each marked passage, then tilt right to slide. Short sounds refresh a small warm headlamp and wake nearby guiding lights.','Avoid ceiling silk, watch the water cycle, and cross cracking ledges promptly. Six rest lanterns preserve progress.','Board the final ferry and tilt gently right. The ferryman takes over for a peaceful journey. Walk ashore to finish.'],asset:'glowworm-cavern.stage.json',contentHash:await canonicalHash(manifest)};
const index=campaign.levels.findIndex(l=>l.id===official.id);
if(index<0)campaign.levels.push(official);else campaign.levels[index]=official;
write(new URL('campaign.json',root),JSON.stringify(campaign,null,2)+'\n');
