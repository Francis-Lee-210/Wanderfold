import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson, COMPONENTS, componentDefaults, parseLevelV2 } from '../../packages/contracts/dist/index.js';
const root = new URL('../../', import.meta.url), check = process.argv.includes('--check');
const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const rows = [
 ['forest','Waipoua · Between the giants','walk','kiwi','Follow the raised boardwalk. Pause beside the seed garden and watch the forest wake.','The forest remembers every small beginning.','A little seed, a little light.'],
 ['dunes','Te Paki · The sea beyond','sand','sand','Approach the board and choose Board. Right builds speed; release to coast, left brakes. You can always turn back.','Beyond this dune, the sea.','The wind draws another line in the sand.'],
 ['beach','Abel Tasman · Carried by the tide','surf','wave','Board at the waterline. Right catches a gentle wave; left slows or returns. The whole bay is safe.','A wave carries you, then sets you down.','Small lights along a golden bay.'],
 ['geothermal','Rotorua · The earth breathes','walk','steam','Walk the safe boardwalk. Steam and bubbling pools are scenery; stop to see the lake emerge.','Listen: even the earth takes a breath.','Colour waits behind the steam.'],
 ['napier','Napier · A paper city at dusk','walk','confetti','Follow the promenade and stop beside the open-air stage to join the evening music.','A city finds its evening rhythm.','One more song before the lights go out.'],
 ['queenstown','Queenstown · Room to breathe','walk','mist','Follow the lakeside path. Sit at a lookout and take in the mountains.','For a moment, there is nothing to finish.','The mountains leave room for a smaller story.'],
 ['milford','Milford · Beneath the falls','row','waterfall','Board the rowing boat at the landing. Right rows forward, release lets it glide, left rows back.','A paddle, a ripple, a wall of green.','The falls speak; the sound answers.'],
 ['tekapo','Tekapo · A sky full of stories','walk','stars','Walk beside the lake and the Church of the Good Shepherd. Look up when you reach the telescope.','The same sky, seen with different eyes.','There is room for your story here.'],
 ['street','Auckland · A familiar city','walk','light','Follow the city street beneath the Sky Tower. Stop for the fireworks, then continue to the observation deck.','A familiar street feels different tonight.','Colour above the roofs.'],
 ['tower','Sky Tower · All the roads','walk','leaves','Enjoy the city and harbour from inside the deck. Continue through the painted green hills toward the round door.','Every road has left a colour with you.','The next page is waiting beyond the hills.'],
];
function output(path,value){const text=JSON.stringify(value,null,path.endsWith('campaign.json')?2:0)+'\n';const url=new URL(path,root);if(check){if(readFileSync(url,'utf8')!==text)throw Error(`Stale scenic asset: ${path}`);}else writeFileSync(url,text);}
const sections=rows.map(([zone,label,travel,transition,hint,...moments])=>{
 const width=384,height=18;
 const terrain=Array(width*height).fill('empty');
 for(let y=15;y<height;y++)for(let x=0;x<width;x++)terrain[y*width+x]='solid';
 for(let y=0;y<15;y++){terrain[y*width]='solid';terrain[y*width+width-1]='solid';}
 const d={schemaVersion:2,rulesVersion:'swaybound-1',assetPackId:'paper-theatre-v1',title:`The Colours Along the Way · ${zone}`,dimensions:{width,height,tileSize:32},terrain,decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels:[],entities:[],links:[]};
 function entity(kind,id,x){const def=COMPONENTS[kind];d.entities.push({id,kind,definitionVersion:def.version,x,y:14,width:def.width[2],height:def.height[2],rotation:0,parameters:componentDefaults(kind),binding:null,activation:null,track:[]});}
 entity('playerSpawn','arrival',3);entity('goal','departure',width-4);
 // Landings and optional scenic anchors use ordinary, authored safe markers.
 for(const x of [5,18,22,40,80,115,117,120,160,200,240,280,282,320,358,360,362])entity('checkpoint',`rest-${x}`,x);
 parseLevelV2(d,'playable');
 const asset=`assets/levels/scenic-${zone}.region.json`;output(`apps/mobile/${asset}`,d);
 return {zone,label,travel,transition,hint,moments,asset,sha256:hash(d)};
});
const stage={schemaVersion:1,id:'nz-scenic-journey',rulesVersion:'swaybound-1/scenic-1',assetPackId:'nz-scenic-gouache-v1',sections};
output('apps/mobile/assets/levels/nz-scenic-journey.stage.json',stage);
const campaign=JSON.parse(readFileSync(new URL('apps/mobile/assets/levels/campaign.json',root)));
const entry={id:stage.id,chapter:5,number:3,kind:'story',asset:'nz-scenic-journey.stage.json',title:'The Colours Along the Way',contentHash:hash(stage),summary:'A safe gouache journey through nine New Zealand inspirations: walk, sandboard, surf and row toward the next page.',briefing:['Take your time. There are no traps, deaths or required sensor inputs. Touch or keyboard controls complete the journey.','Board at a marked landing. Right moves forward, release coasts, left brakes and returns. Disembark beside either landing.','Optional moments can be enjoyed or skipped. Painted waves, sand and kiwi hide each change of scenery.','Only the final green-hill exit completes 5-3. Continue to 5-4, Beyond the Round Door.']};
const index=campaign.levels.findIndex(e=>e.id===stage.id);if(index<0)campaign.levels.push(entry);else campaign.levels[index]=entry;
output('apps/mobile/assets/levels/campaign.json',campaign);
console.log('Checked ten ordinary bounded V2 maps, nine regions and scenic campaign identity.');
