import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson, COMPONENTS, CHANNELS, componentDefaults, parseLevelV2 } from '../../packages/contracts/dist/index.js';
const root = new URL('../../', import.meta.url), check = process.argv.includes('--check');
const hash = d => createHash('sha256').update(canonicalJson(d)).digest('hex');
function output(path,d,pretty=false) {
  const url=new URL(path,root),text=JSON.stringify(d,null,pretty?2:0)+'\n';
  if(check){if(readFileSync(url,'utf8')!==text)throw Error(`Stale round-door file: ${path}`);}
  else {mkdirSync(new URL('.',url),{recursive:true});writeFileSync(url,text);}
}
function map(zone,width=64,pastoral=false) {
  const height=18;
  const d={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'round-door-gouache-v1',themeId:`round-door-${pastoral?'pastoral':'volcanic'}`,
    title:`Beyond the Round Door · ${zone}`,dimensions:{width,height,tileSize:32},terrain:Array(width*height).fill('empty'),
    decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
  const floor=(a,b,y=15)=>{for(let x=a;x<b;x++)for(let row=y;row<height;row++)d.terrain[row*width+x]='solid';};
  const e=(kind,id,x,y,options={})=>{
    const def=COMPONENTS[kind],source=def.sources[0],binding=source?`ch-${source}`:null;
    if(source&&!d.channels.some(c=>c.id===binding))d.channels.push({id:binding,source,fallback:CHANNELS[source].fallback});
    d.entities.push({id,kind,definitionVersion:def.version,x,y,width:options.width??def.width[2],height:options.height??def.height[2],rotation:0,
      parameters:{...componentDefaults(kind),...options.parameters},binding,activation:source?options.activation:null,track:options.track??[]});
  };
  const vent=(x,phaseMs=0)=>e('flameVent',`vent-${x}`,x,12,{parameters:{phaseMs}});
  const rest=(x,y=14)=>e('checkpoint',`rest-${x}`,x,y);
  const finish=(spawn=3,goal=width-4,goalY=14)=>{e('playerSpawn','spawn',spawn,14);e('goal','exit',goal,goalY);parseLevelV2(d,'playable');return d;};
  return {d,floor,e,vent,rest,finish};
}
const maps=[];
let m=map('village',72,true);
m.floor(0,12);m.floor(18,24,13);m.floor(24,26,14);m.floor(26,36);m.floor(39,50);m.floor(53,72);m.floor(32,33,14);m.floor(57,58,14);
m.e('tiltElevator','mill-float',12,16,{width:6,activation:{x:10,y:10,width:10,height:8},track:[{x:12,y:16},{x:12,y:15}],parameters:{speed:96}});
m.rest(8);m.rest(28);m.rest(54);maps.push(m.finish());
m=map('threshold',32,true);m.floor(0,32);m.floor(21,23,14);m.floor(23,32,13);m.rest(7);m.rest(20);maps.push(m.finish(3,29,12));
m=map('ash',96);m.floor(0,25);m.floor(34,96);m.rest(10);m.rest(37);m.rest(60);m.rest(82);m.vent(15);m.vent(43);m.vent(49,1400);
m.e('rockfall','ash-rockfall',70,2,{width:2,height:13,parameters:{warningMs:1400,speed:260,periodMs:5500}});maps.push(m.finish());
m=map('causeway',128);m.floor(0,18);m.floor(24,43);m.floor(49,65);m.floor(69,128);
m.floor(69,73,13);m.floor(76,78,13);m.floor(81,83,13);m.floor(86,88,13);m.floor(91,95,13);
m.e('foldingBridge','fold',18,15,{width:6,activation:{x:15,y:13,width:3,height:2},parameters:{target:650,dwellMs:500}});
m.e('prismBridge','prism',43,13,{width:6,activation:{x:40,y:13,width:3,height:2},parameters:{target:-250,tolerance:120,dwellMs:700}});
m.e('crumblingLedge','crumble',65,15,{width:4});m.rest(26);m.rest(51);m.rest(70,12);m.rest(91,12);m.vent(100);
m.e('rockfall','causeway-rockfall',112,2,{width:2,height:13,parameters:{warningMs:1400,speed:260,periodMs:5500}});maps.push(m.finish());
m=map('companions',128);
m.floor(0,18);m.floor(24,43);m.floor(46,57);m.floor(60,72);m.floor(75,86);m.floor(89,105);m.floor(113,128);
for(const x of [32,50,66,82])m.floor(x,x+1,14);
// Travellers can step up and cross above the floor-level fire.
m.d.terrain[14*128+93]='oneWay';
for(let x=94;x<98;x++)m.d.terrain[13*128+x]='oneWay';
m.e('foldingBridge','cooperative-crossing',18,15,{width:6,activation:{x:15,y:13,width:3,height:2},parameters:{target:650,dwellMs:500}});
m.e('foldingBridge','aid-crossing',105,15,{width:8,activation:{x:103,y:13,width:2,height:2},parameters:{target:650,dwellMs:500}});
m.e('gate','entry-grate',7,11,{height:4});
m.e('flameVent','protective-fire',92,14,{width:2,height:1});
m.e('gate','safe-exit',123,11,{height:4});
m.e('crumblingLedge','chase-crumble',57,15,{width:3,parameters:{warningMs:900}});
for(const x of [54,84])m.e('rockfall',`chase-rock-${x}`,x,2,{width:2,height:13,parameters:{warningMs:1400,speed:260,periodMs:5500}});
m.vent(38,700);m.vent(80,1200);m.rest(11);m.rest(61);m.rest(115);m.rest(119);maps.push(m.finish(10,126));
m=map('return',48);m.floor(0,18);m.floor(21,48);m.rest(6);m.vent(28,600);maps.push(m.finish());
m=map('feast',32,true);m.floor(0,32);m.rest(6);m.rest(20);maps.push(m.finish(3,26));
const copy=[
 ['village','The watermill orchard','At the sluice, hold neutral then tilt forward to raise the water and float. Jump across; watch for orchard deliveries.',false],
 ['threshold','Before the round door','Meet Orren beside the green door. A small kindness begins a long journey.',true],
 ['ash','The ash road','Watch the vents. Jump into rising ash and hold Jump to unfold your cloak; release to descend. A stone plate seals one vent and diverts pressure to the next.',false],
 ['causeway','The broken causeway','Tilt to lower obsidian bridges. Rotate the mirror to align its beam. Keep moving across cracking shelves; landing on the first island starts the rising lava, so cross all three shelves without stopping. Watch falling-rock warnings.',false],
 ['companions','A passage for friends','Join both counterweights and tilt. Clap or make a short sound to call the beast back to the opposite bank. Cross the upper shelf above the ground fire. Lower the final bridge, cross together, then tilt left at its far-bank crank to close it.',true],
 ['return','A light in the stone','The warm round door is ahead. Cross the final vent and reach its threshold.',false],
 ['feast','Home among the lanterns','Join the feast. Orren has one more gift for the traveller.',true],
];
const courseFor = zone => ({rescue:zone==='companions'?{
 coopBridge:'cooperative-crossing',rescueBridge:'aid-crossing',entryGate:'entry-grate',protectionVent:'protective-fire',exitGate:'safe-exit',
 plates:[416,464],farControl:[3632,432,3760,484],echoes:[848,1540,2450],echoTargets:[480,1320,2240],fireShelf:[3008,416,3136,432],midCheckpoint:1968,afterScene:3824,
 hops:[[1000,1080,56],[1350,1490,90],[1560,1660,56],[1810,1940,72],[2070,2170,56],[2280,2420,90],[2580,2680,56],[2740,2870,90]],
}:null,thermals:zone==='ash'?[[704,270,880,500]]:[],
 pressure:zone==='ash'?{plate:[1248,452,1372,482],sealed:'vent-43',redirected:'vent-49'}:null,
 tide:zone==='causeway'?{bounds:[2336,400,2912,576],trigger:[2432,416,2496,432],high:416,low:526,periodMs:12000}:null,
 watermill:zone==='village'?'mill-float':null, deliveries:zone==='village'?[
 {id:'orchard-barrel',kind:'barrel',left:850,right:1100,feet:480,periodMs:4200,phaseMs:0},
 {id:'delivery-cart',kind:'cart',left:1320,right:1560,feet:480,periodMs:5000,phaseMs:1200},
]:[]});
const sections=maps.map((d,i)=>{const [zone,label,hint,scenic]=copy[i],asset=`assets/levels/round-door-${zone}.region.json`;output(`apps/mobile/${asset}`,d);return {id:`round-door-${zone}`,zone,label,hint,scenic,asset,sha256:hash(d),course:courseFor(zone)};});
const stage={schemaVersion:1,id:'round-door-journey',rulesVersion:'swaybound-1/round-door-2',assetPackId:'round-door-gouache-v1',sections};
output('apps/mobile/assets/levels/round-door-journey.stage.json',stage);
const campaign=JSON.parse(readFileSync(new URL('apps/mobile/assets/levels/campaign.json',root)));
const entry={id:stage.id,chapter:5,number:3,kind:'story',asset:'round-door-journey.stage.json',title:'Beyond the Round Door',contentHash:hash(stage),
 summary:'Accept Orren’s cloak, help Brin and Tavi, escape the cave beast and return to a lantern-lit feast.',
 briefing:['Begin in Willowmead without a cloak. Raise the watermill float and cross the orchard deliveries. Meet Orren and enter the round door after his gift.',
 'Vents cycle through a clear mouth, warning sparks, active flames and cooling. Watch from safe ground, then cross. Lanterns save your latest safe position.',
 'Tilt to unfold obsidian bridges and rotate to align the mirror bridge. Help both companions balance their crossing as the beast approaches. Call to echo stones, lower the rescue bridge and close it from the far bank once everyone is safe.',
 'Return through the warm door, share the feast and receive a magic gouache paintbrush. Raise the brush, then walk into the final round door to complete this stage.']};
const index=campaign.levels.findIndex(e=>e.id===stage.id);if(index<0)campaign.levels.push(entry);else campaign.levels[index]=entry;
output('apps/mobile/assets/levels/campaign.json',campaign,true);
// Ordinary bounded, horizontal workshop examples contain no named story actors.
for(const pastoral of [true,false]){m=map('workshop',48,pastoral);m.floor(0,18);m.floor(24,48);m.e('foldingBridge','crossing',18,15,{width:6,activation:{x:15,y:13,width:3,height:2}});m.rest(27);m.vent(34);output(`apps/web/public/levels/round-door-${pastoral?'pastoral':'volcanic'}.horizontal.json`,m.finish());}
console.log(`${check?'Checked':'Built'} seven bounded round-door regions, two workshop examples and Chapter 5-3.`);
