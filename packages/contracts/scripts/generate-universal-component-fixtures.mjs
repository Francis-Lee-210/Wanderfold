import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {canonicalJson,CHANNELS,COMPONENTS,componentDefaults,LEVEL_THEMES,parseLevelV2,UNIVERSAL_TRAVERSAL_COMPONENTS} from '../dist/index.js';

// Additive, ordinary Workshop fixtures. Historical recipe files are not touched.
const target=new URL('../fixtures/v2/theme-universal-components.json',import.meta.url);
const width=64,height=24;
function entity(kind,x,y,w=COMPONENTS[kind].width[2],h=COMPONENTS[kind].height[2],options={}) {
 const source=COMPONENTS[kind].sources[0];
 return {id:'universal-'+kind,kind,definitionVersion:COMPONENTS[kind].version,x,y,width:w,height:h,rotation:0,
  parameters:componentDefaults(kind),binding:source?'universal-'+source:null,activation:source?{x,y,width:w,height:h}:null,track:[],...options};
}
const entities=[
 entity('playerSpawn',2,21),entity('goal',60,21),entity('checkpoint',59,21),
 entity('slideZone',1,18,18,4),entity('flameVent',20,19,1,3),
 entity('compassBridge',27,10,8,8,{activation:{x:27,y:19,width:8,height:3}}),
 entity('fallZone',51,10,8,12),entity('tiltElevator',43,21,3,1,{activation:null,track:[{x:43,y:21},{x:43,y:17},{x:43,y:13}]}),
 entity('spikeUp',22,15),entity('spikeDown',24,12),entity('spikeLeft',37,14),entity('spikeRight',40,14),
];
const terrain=Array(width*height).fill('empty');
for(let y=22;y<height;y++)for(let x=0;x<width;x++)terrain[y*width+x]='solid';
for(let x=21;x<=24;x++)terrain[16*width+x]='solid';
for(let x=23;x<=26;x++)terrain[11*width+x]='solid';
for(let y=12;y<=16;y++)for(const x of [38,39])terrain[y*width+x]='solid';
const channels=['tiltX','heading','tiltY'].map(source=>({id:'universal-'+source,source,fallback:CHANNELS[source].fallback}));
const scenes=[{assetPackId:'paper-theatre-v1'},...Object.entries(LEVEL_THEMES).map(([themeId,theme])=>({assetPackId:theme.assetPackId,themeId}))];
const fixtures=scenes.map(scene=>{
 const document=parseLevelV2({schemaVersion:2,rulesVersion:'swaybound-1',...scene,title:'Universal traversal · '+(scene.themeId??'Paper Theatre'),
  dimensions:{width,height,tileSize:32},terrain,decorations:{back:Array(width*height).fill('none'),front:Array(width*height).fill('none')},channels,entities,
  links:[{id:'universal-link',from:'universal-compassBridge',output:'active',to:'universal-tiltElevator',input:'enabled'}]});
 if(document.entities.filter(e=>UNIVERSAL_TRAVERSAL_COMPONENTS.includes(e.kind)).length!==9)throw Error('All nine traversal kinds required');
 return {document,sha256:createHash('sha256').update(canonicalJson(document)).digest('hex')};
});
// Row arrays stay readable without changing canonical identity.
const text=JSON.stringify(fixtures,null,2)+'\n';
if(process.argv.includes('--check')) {if(readFileSync(target,'utf8')!==text)throw Error('Stale universal component fixtures');}
else writeFileSync(target,text);
console.log(`${process.argv.includes('--check')?'Checked':'Generated'} nine ordinary Workshop scenes with nine traversal components, supported spikes and a typed compass/elevator link.`);
