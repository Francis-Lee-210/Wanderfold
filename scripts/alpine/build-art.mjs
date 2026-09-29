import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../../', import.meta.url), source = new URL('art/alpine-ascent/production/', root);
const check = process.argv.includes('--check');
const provenance = JSON.parse(readFileSync(new URL('sources.json', source)));
const files = {}, sprites = {};
for (const row of provenance) {
  const bytes = readFileSync(new URL(`masters/${row.file}`, source));
  files[row.id] = { file: row.file, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20),
    sha256: createHash('sha256').update(bytes).digest('hex') };
}
function sprite(name, asset, rect) { sprites[name] = { asset, rect }; }
function full(name, asset) { sprite(name, asset, [0,0,files[asset].width,files[asset].height]); }
for (const [name, asset] of [['rain-background','rain-mountains-v1'],['snow-background','snow-mountains-v1'],
    ['rock-fill','alpine-rock-fill-v1'],['camp-plate','camp-plate-v1'],['summit-plate','summit-plate-v1'],['summit-daylight','summit-daylight-v2'],['summit-sky','summit-sky-v1'],['avalanche-plume','avalanche-plume-v1']]) full(name,asset);
for (const [asset, names] of [
  ['traveller-ground-v1',['hero-idle','hero-walk-0','hero-walk-1','hero-walk-2','hero-jump','hero-fall']],
  ['traveller-alpine-v1',['hero-torch-idle','hero-torch-0','hero-torch-1','hero-climb-0','hero-climb-1','hero-hammer']],
  ['camp-hospitality-v1',['camp-handshake','camp-pour','camp-handoff','camp-sip','camp-walk','camp-point']],
  ['camp-movement-v1',['camp-step-0','camp-step-1','camp-step-2','npc-welcome','npc-point','npc-idle']],
]) names.forEach((name,i) => sprite(name,asset,[(i%3)*512,Math.floor(i/3)*512,512,512]));
// Revised scene frames use measured source bounds/foot anchors, not a shared
// square-cell baseline that makes seated characters float above the tent floor.
for (const [i,name] of ['summit-stand','summit-bend','summit-crouch','summit-sit','summit-point','summit-rest'].entries()) {
  sprite(name,'summit-traveller-v1',[(i%3)*512,i<3?0:560,512,i<3?560:464]);
}
for (const [i,name] of ['npc-wave','npc-rest','npc-wave-away'].entries()) sprite(name,'camp-movement-v2',[i*512,512,512,512]);
// Pair walking frames have hand-painted spacing; their bounds are measured below.
for (const [i,name] of ['camp-step-0','camp-step-1','camp-step-2'].entries()) sprite(name,'camp-movement-v2',[[0,0,536,504],[536,0,512,504],[1048,0,488,504]][i]);
// The source tool returned 1254px sheets; keep original pixels and measured pivots.
for (const who of ['hero','npc']) for(let i=0;i<4;i++) sprite(`camp-${who}-stride-${i}`,`camp-${who}-stride-v1`,[(i%2)*627,Math.floor(i/2)*627,627,627]);
for(let i=0;i<3;i++) {
  sprite(`crag-${i}`,'alpine-crags-v1',[i*512,0,512,1024]);
  sprite(`hero-storm-${i}`,'traveller-storm-birds-v1',[i*512,0,512,580]);
  sprite(`bird-${i}`,'traveller-storm-birds-v1',[i*512,580,512,444]);
}
sprite('rock-source','alpine-hazard-rock-v1',[0,0,720,765]);
sprite('loose-boulder','alpine-hazard-rock-v1',[730,120,524,600]);
sprite('hold-0','alpine-hazard-rock-v1',[0,790,770,450]);
sprite('hold-1','alpine-hazard-rock-v1',[800,750,450,495]);
for(const [name, rect] of Object.entries({ bridge:[30,175,650,195],mirror:[710,35,250,460],
  receiver:[1165,155,240,355],rock:[80,545,420,440],piton:[680,550,320,425],lantern:[1100,550,335,445]})) { sprite(name,'alpine-props-v1',rect); sprite(`rain-${name}`,'rain-props-v1',rect); }
sprite('rain-flat','rain-surfaces-v1',[0,115,1536,205]);
sprite('rain-up','rain-surfaces-v1',[0,390,1536,280]);
sprite('rain-down','rain-surfaces-v1',[0,680,1536,330]);
sprite('snow-flat','snow-surfaces-v1',[0,110,1536,215]);
sprite('snow-up','snow-surfaces-v1',[0,360,1536,305]);
sprite('snow-down','snow-surfaces-v1',[0,650,1536,345]);
// Canonical wardrobe: every camp pose and ordinary ground movement share these masters.
const groundFeet=[429,425,428,426,428,378,393,427], groundHeights=[413,409,412,410,410,366,352,414];
function cell(name,asset,index,columns,rows) {
  const w=Math.floor(files[asset].width/columns),h=Math.floor(files[asset].height/rows);
  sprite(name,asset,[(index%columns)*w,Math.floor(index/columns)*h,w,h]);
}
for(const [name,index] of Object.entries({'hero-idle':0,'hero-walk-0':1,'hero-walk-1':2,'hero-walk-2':3,'hero-walk-3':4,'hero-jump':5,'hero-fall':6})) cell(name,'traveller-ground-v3',index,4,2);
for(let i=0;i<4;i++) {cell(`camp-hero-stride-${i}`,'traveller-ground-v3',i+1,4,2);cell(`camp-npc-stride-${i}`,'camp-npc-v3',i+4,4,2);}
for(const [name,index] of Object.entries({'npc-rest':0,'npc-wave':1,'npc-point':2,'npc-idle':3}))cell(name,'camp-npc-v3',index,4,2);
for(const [i,name] of ['camp-handshake','camp-pour','camp-handoff','camp-sip'].entries())cell(name,'camp-hospitality-v4',i,2,2);
full('snow-fill','snow-slope-v1');
for(const name of ['rain','snow','cliff'])full(`stage-${name}-mountain`,`stage-${name}-mountain-v1`);
for(const name of ['rain','snow'])for(let i=0;i<3;i++)cell(`stage-${name}-buttress-${i}`,`stage-${name}-buttresses-v1`,i,3,1);
const terrain = (prefix, baselines) => ({ fill:'rock-fill',baseColor:'#343e48',fillWidth:512,fillHeight:342,
  fillPattern:'staggered',fillBlend:32,ribbonScale:.25,ribbonDepth:32,ribbonRise:7,
  surfaces:Object.fromEntries(['flat','up','down'].map((shape,i)=>[shape,{sprite:`${prefix}-${shape}`,baselineStart:baselines[i][0],baselineEnd:baselines[i][1]}])) });
const manifest = { schemaVersion:1,id:'alpine-gouache-v1',files,sprites,
  terrainThemes:{'wet-rock':terrain('rain',[[42,42],[220,44],[40,275]]),
    'snow-rock':terrain('snow',[[43,43],[220,38],[40,288]]),
    'ice-rock':terrain('snow',[[43,43],[220,38],[40,288]]),
    'snow-slope':{...terrain('snow',[[43,43],[220,38],[40,288]]),fill:'snow-fill',baseColor:'#e8edf2'}},
  sceneFeet:{'camp-handshake':488,'camp-pour':472,'camp-handoff':475,'camp-sip':434,'camp-point':442,'camp-step-0':485,'camp-step-1':484,'camp-step-2':482,'npc-wave':456,'npc-rest':457,'npc-point':460,'summit-stand':535,'summit-bend':535,'summit-crouch':535,'summit-sit':430,'summit-point':430,'summit-rest':430,
    ...Object.fromEntries([['hero',[589,597,565,574]],['npc',[621,621,586,590]]].flatMap(([who,feet])=>feet.map((y,i)=>[`camp-${who}-stride-${i}`,y]))),
    'hero-storm-0':546,'hero-storm-1':546,'hero-storm-2':536},
  scenePivots: {'camp-hero-stride-0':350,'camp-hero-stride-1':335,'camp-hero-stride-2':352,'camp-hero-stride-3':345,'camp-npc-stride-0':335,'camp-npc-stride-1':328,'camp-npc-stride-2':333,'camp-npc-stride-3':330},
  animation:{groundFeet:484,alpineFeet:494,cellSize:512,worldScale:.112},
};
Object.assign(manifest.sceneFeet,{'camp-handshake':582,'camp-pour':580,'camp-handoff':528,'camp-sip':530,'npc-rest':439,'npc-wave':438,'npc-point':439,'npc-idle':438});
manifest.sceneHeights={'npc-rest':427,'npc-wave':424,'npc-point':425,'npc-idle':425};
for(const [name,index] of Object.entries({'hero-idle':0,'hero-walk-0':1,'hero-walk-1':2,'hero-walk-2':3,'hero-walk-3':4,'hero-jump':5,'hero-fall':6})) {
 manifest.sceneFeet[name]=groundFeet[index];manifest.sceneHeights[name]=groundHeights[index];manifest.scenePivots[name]=[242,240,237,231,244,230,222,216][index];
}
for(let i=0;i<4;i++) {
 const hero=`camp-hero-stride-${i}`,npc=`camp-npc-stride-${i}`;
 manifest.sceneFeet[hero]=groundFeet[i+1];manifest.sceneHeights[hero]=groundHeights[i+1];manifest.scenePivots[hero]=[240,237,231,244][i];
 manifest.sceneFeet[npc]=412;manifest.sceneHeights[npc]=[403,401,403,400][i];manifest.scenePivots[npc]=[230,218,216,236][i];
}
Object.assign(manifest.scenePivots,{'npc-rest':210,'npc-wave':216,'npc-point':218,'npc-idle':228});
function output(url, bytes) {
  const data = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (check) { if (!readFileSync(url).equals(data)) throw Error(`Stale alpine artwork: ${url}`); }
  else writeFileSync(url,data);
}
for(const [id,s] of Object.entries(sprites)) {
  const f=files[s.asset],[x,y,w,h]=s.rect;
  if(!f||[x,y,w,h].some(v=>!Number.isInteger(v))||x<0||y<0||w<1||h<1||x+w>f.width||y+h>f.height) throw Error(`Invalid alpine sprite ${id}`);
}
const manifestText=JSON.stringify(manifest,null,2)+'\n';
output(new URL('manifest.json',source),manifestText);
for(const target of ['apps/mobile/assets/art/alpine/','apps/web/public/art/alpine/']) {
  const dir=new URL(target,root); if(!check)mkdirSync(dir,{recursive:true});
  const web=target.startsWith('apps/web');
  const exportedFiles=Object.fromEntries(Object.entries(files).filter(([id])=>!web||!id.startsWith('stage-')));
  const exportedSprites=Object.fromEntries(Object.entries(sprites).filter(([,s])=>s.asset in exportedFiles));
  for(const f of Object.values(exportedFiles)) output(new URL(f.file,dir),readFileSync(new URL(`masters/${f.file}`,source)));
  output(new URL('manifest.json',dir),JSON.stringify({...manifest,files:exportedFiles,sprites:exportedSprites},null,2)+'\n');
}
console.log(`${check?'Checked':'Exported'} ${Object.keys(files).length} alpine masters and ${Object.keys(sprites).length} frames; shared material bytes match, official mountain mattes stay in Mobile.`);
