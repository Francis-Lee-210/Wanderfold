import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson, COMPONENTS, componentDefaults, parseLevelV2 } from '../../packages/contracts/dist/index.js';
const root = new URL('../../', import.meta.url), check = process.argv.includes('--check');
const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const rows = [
 ['forest','Waipoua · Between the giants','walk','kiwi','Walk a little way. Interact beside the seed garden.','The forest remembers every small beginning.'],
 ['dunes','Te Paki · The sea beyond','sand','sand','Interact to board. Move right down the dunes; Interact at the beach to step off.'],
 ['beach','Abel Tasman · Carried by the tide','surf','wave','Interact to surf. Enjoy the wave, then put down the board beside the bench.'],
 ['geothermal','Rotorua · The earth breathes','walk','steam','Interact at the lookout and watch the steam reveal the colourful lake.','Listen: even the earth takes a breath.'],
 ['napier','Napier · A paper city at dusk','walk','confetti','Interact beside the musicians to join their evening song.','A city finds its evening rhythm.'],
 ['queenstown','Queenstown · Room to breathe','walk','mist','For a moment, there is nothing to finish.'],
 ['milford','Milford · Beneath the falls','row','waterfall','Interact to board, hold the phone comfortably, then tilt right to row.'],
 ['tekapo','Tekapo · A sky full of stories','walk','stars','Interact at the telescope, then at the church. After the aurora, walk right.','The same sky, seen with different eyes.','There is room for your story here.'],
 ['street','Auckland · The sky city','walk','light','Interact on the terrace. Count down with the city.','Colour above the roofs.'],
 ['tower','Sky Tower · All the roads','walk','leaves','Walk to the centre and Interact to look out across the harbour.','Every road has left a colour with you.'],
 ['orchard','The watermill orchard','walk','leaves','Follow the familiar path. The crowds fade; the next page is yours.'],
];
const widths = {forest:28,dunes:48,beach:36,geothermal:28,napier:28,queenstown:24,milford:48,tekapo:36,street:28,tower:28,orchard:28};
function output(path,value){const text=JSON.stringify(value,null,path.endsWith('campaign.json')?2:0)+'\n';const url=new URL(path,root);if(check){if(readFileSync(url,'utf8')!==text)throw Error(`Stale scenic asset: ${path}`);}else writeFileSync(url,text);}
const sections=rows.map(([zone,label,travel,transition,hint,...moments])=>{
 const width=widths[zone],height=18;
 const terrain=Array(width*height).fill('empty');
 for(let y=15;y<height;y++)for(let x=0;x<width;x++)terrain[y*width+x]='solid';
 for(let y=0;y<15;y++){terrain[y*width]='solid';terrain[y*width+width-1]='solid';}
 const d={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'paper-theatre-v1',title:`The Colours Along the Way · ${zone}`,dimensions:{width,height,tileSize:32},terrain,decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
 function entity(kind,id,x){const def=COMPONENTS[kind];d.entities.push({id,kind,definitionVersion:def.version,x,y:14,width:def.width[2],height:def.height[2],rotation:0,parameters:componentDefaults(kind),binding:null,activation:null,track:[]});}
 entity('playerSpawn','arrival',3);entity('goal','departure',width-4);
 // Landings and optional scenic anchors use ordinary, authored safe markers.
 for(const x of [...new Set([5,8,11,12,16,width-10,width-8,width-6])].sort((a,b)=>a-b))entity('checkpoint',`rest-${x}`,x);
 parseLevelV2(d,'playable');
 const asset=`assets/levels/scenic-${zone}.region.json`;output(`apps/mobile/${asset}`,d);
 return {zone,label,travel,transition,hint,moments,asset,sha256:hash(d)};
});
const stage={schemaVersion:1,id:'nz-scenic-journey',rulesVersion:'swaybound-1/scenic-2',assetPackId:'nz-scenic-gouache-v1',sections};
output('apps/mobile/assets/levels/nz-scenic-journey.stage.json',stage);
const campaign=JSON.parse(readFileSync(new URL('apps/mobile/assets/levels/campaign.json',root)));
const entry={id:stage.id,chapter:5,number:3,kind:'story',asset:'nz-scenic-journey.stage.json',title:'The Colours Along the Way',contentHash:hash(stage),summary:'A brief, safe gouache journey through New Zealand, from giant forests to a quiet watermill orchard.',briefing:['Walk with the arrows or A/D. Use Interact, E or Space to enjoy each scene; this scenic journey has no jumping or traps.','Performances finish naturally. Forest, geothermal, music and telescope moments can be enjoyed again.','Sandboard to the sea, surf with the tide, and tilt right to row at Milford. Painted transitions carry you onwards.','Only reaching the orchard exit alone completes 5-3 and unlocks 5-4, Beyond the Round Door.']};
const index=campaign.levels.findIndex(e=>e.id===stage.id);if(index<0)campaign.levels.push(entry);else campaign.levels[index]=entry;
output('apps/mobile/assets/levels/campaign.json',campaign);
console.log('Checked eleven short, safe scenic scenes and campaign identity.');
