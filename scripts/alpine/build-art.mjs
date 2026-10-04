import { readFileSync, writeFileSync, mkdirSync, unlinkSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../../', import.meta.url), source = new URL('art/alpine-ascent/production/', root);
const check = process.argv.includes('--check');
const provenance = JSON.parse(readFileSync(new URL('sources.json', source)));
const files = {}, sprites = {};
for (const row of provenance) {
  const bytes = readFileSync(new URL(`masters/${row.file}`, source));
  if(row.sha256 && (createHash('sha256').update(bytes).digest('hex')!==row.sha256 || bytes.readUInt32BE(16)!==row.width || bytes.readUInt32BE(20)!==row.height))throw Error(`Changed alpine master ${row.id}`);
  if(row.promptSha256 && createHash('sha256').update(readFileSync(new URL(row.prompt,source))).digest('hex')!==row.promptSha256)throw Error(`Changed alpine prompt ${row.id}`);
  for(const [path,expected] of Object.entries(row.referenceHashes ?? {}))if(createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex')!==expected)throw Error(`Changed alpine reference ${path}`);
  files[row.id] = { file: row.file, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20),
    sha256: createHash('sha256').update(bytes).digest('hex'), ...(row.deferred ? {deferred:true} : {}) };
}
function sprite(name, asset, rect) { sprites[name] = { asset, rect }; }
function full(name, asset) { sprite(name, asset, [0,0,files[asset].width,files[asset].height]); }
for(const row of provenance)for(const [name,rect] of Object.entries(row.sprites ?? {}))sprite(name,row.id,rect);
['hero-torch-idle','hero-torch-0','hero-torch-1','hero-climb-0','hero-climb-1','hero-hammer'].forEach((name,i) =>
  sprite(name,'traveller-alpine-v1',[(i%3)*512,Math.floor(i/3)*512,512,512]));
for (const [name, asset] of [['rain-background','rain-mountains-v1'],['snow-background','snow-mountains-v1'],
    ['rock-fill','alpine-rock-fill-v1'],['camp-plate','camp-plate-v1'],['summit-plate','summit-plate-v1'],['summit-daylight','summit-daylight-v2'],['summit-sky','summit-sky-v1'],['snowball','alpine-snowball-v1']]) full(name,asset);
// Revised scene frames use measured source bounds/foot anchors, not a shared
// square-cell baseline that makes seated characters float above the tent floor.
for (const [i,name] of ['summit-stand','summit-bend','summit-crouch','summit-sit','summit-point','summit-rest'].entries()) {
  sprite(name,'summit-traveller-v1',[(i%3)*512,i<3?0:560,512,i<3?560:464]);
}
for(let i=0;i<3;i++) {
  sprite(`hero-storm-${i}`,'traveller-storm-birds-v1',[i*512,0,512,580]);
  sprite(`bird-${i}`,'traveller-storm-birds-v1',[i*512,580,512,444]);
}
sprite('rock-source','alpine-hazard-rock-v1',[0,0,720,765]);
sprite('rain-loose-boulder','alpine-loose-rocks-v2',[10,190,790,740]);
sprite('loose-boulder','alpine-loose-rocks-v2',[825,190,700,750]);
sprite('hold-0','alpine-hazard-rock-v1',[0,790,770,450]);
sprite('hold-1','alpine-hazard-rock-v1',[800,750,450,495]);
for(const [name, rect] of Object.entries({ bridge:[20,150,710,225],mirror:[740,30,245,490],
  receiver:[1140,145,305,360],rock:[60,535,480,455],piton:[640,535,375,450],lantern:[1070,530,400,470]})) { sprite(name,'alpine-props-v2',rect); sprite(`rain-${name}`,'rain-props-v2',rect); }
sprite('rain-rock-flat','alpine-footholds-v2',[0,180,1536,310]);
sprite('rain-flat','alpine-boardwalk-v1',[20,230,1496,160]);
sprite('rain-up','rain-surfaces-v1',[0,390,1536,280]);
sprite('rain-down','rain-surfaces-v1',[0,680,1536,330]);
sprite('snow-rock-flat','alpine-footholds-v2',[0,610,1536,310]);
sprite('snow-flat','alpine-boardwalk-v1',[20,580,1496,180]);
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
const landscapes = JSON.parse(readFileSync(new URL('landscapes.json', source)));
for (const landscape of Object.values(landscapes)) full(landscape.preview, landscape.preview);
// Measured row baselines keep the remaining top of the shelf fixed as its
// underside breaks apart. Original PNG pixels and alpha stay untouched.
for(const weather of ['rain','snow'])for(let i=0;i<6;i++) {
  const row=Math.floor(i/3)+(weather==='snow'?2:0);
  sprite(`${weather}-crumble-${i}`,'alpine-crumble-frames-v1',[(i%3)*362,[110,432,807,1133][row],362,300]);
}
const terrain = (prefix, baselines) => ({ fill:'rock-fill',baseColor:'#343e48',fillWidth:512,fillHeight:342,
  fillPattern:'staggered',fillBlend:32,ribbonScale:.25,ribbonDepth:32,ribbonRise:7,
  surfaces:Object.fromEntries(['flat','up','down'].map((shape,i)=>[shape,{sprite:`${prefix}-${shape}`,baselineStart:i===0?(prefix==='rain'?13:22):baselines[i][0],baselineEnd:i===0?(prefix==='rain'?13:22):baselines[i][1],...(i===0?{scale:.2,depth:32}: {})}])) });
const sharedGateOpenings=Object.assign({},...provenance.map(row=>row.sharedGateOpenings ?? {}));
const manifest = { schemaVersion:1,id:'alpine-gouache-v1',files,sprites,landscapes,sharedGateOpenings,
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
// Supplemental traversal artwork uses measured native crops. Keep existing
// story anchors intact while sharing flame and crouch metadata with both clients.
manifest.anchors=Object.assign({},...provenance.map(row=>row.anchors ?? {}));
manifest.inkBounds=Object.assign({},...provenance.map(row=>row.inkBounds ?? {}));
for(const [name,anchor] of Object.entries(manifest.anchors)) {
 manifest.sceneFeet[name]=anchor.feet;manifest.sceneHeights[name]=anchor.height;manifest.scenePivots[name]=anchor.pivot;
}
function output(url, bytes) {
  const data = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (check) { if (!readFileSync(url).equals(data)) throw Error(`Stale alpine artwork: ${url}`); }
  else writeFileSync(url,data);
}
for(const [id,s] of Object.entries(sprites)) {
  const f=files[s.asset],[x,y,w,h]=s.rect;
  if(!f||[x,y,w,h].some(v=>!Number.isInteger(v))||x<0||y<0||w<1||h<1||x+w>f.width||y+h>f.height) throw Error(`Invalid alpine sprite ${id}`);
}
for(const [id,opening] of Object.entries(sharedGateOpenings)) {
 const [x,y,w,h]=opening;
 if(!sprites[id] || opening.length!==4 || !opening.every(Number.isFinite) || x<0 || y<0 || w<=0 || h<=0 || x+w>1 || y+h>1)throw Error(`Invalid alpine gate opening ${id}`);
}
for (const [zone, landscape] of Object.entries(landscapes)) {
  if (JSON.stringify(landscape.bounds)!=='[0,0,1024,2176]' || landscape.density!==3 ||
      landscape.rowHeight!==128 || landscape.rows.length!==17) throw Error(`Invalid whole landscape ${zone}`);
  const hashes = new Set();
  landscape.rows.forEach((row, index) => {
    const f=files[row.asset], top=Math.max(0,index*384-1), bottom=Math.min(6528,(index+1)*384+1);
    if (!f?.deferred || f.width!==3072 || f.height!==bottom-top ||
        JSON.stringify(row.rect)!==JSON.stringify([0,top/3,1024,(bottom-top)/3]) ||
        hashes.has(f.sha256)) throw Error(`Invalid or repeated panorama row ${zone}/${index}`);
    hashes.add(f.sha256);
  });
}
const manifestText=JSON.stringify(manifest,null,2)+'\n';
output(new URL('manifest.json',source),manifestText);
for(const target of ['apps/mobile/assets/art/alpine/','apps/web/public/art/alpine/']) {
  const dir=new URL(target,root); if(!check)mkdirSync(dir,{recursive:true});
  const web=target.startsWith('apps/web');
  // Retain current masters and inputs required for mountain regeneration.
  // Campaign-only scenery never ships in the editor.
  const currentSprites=Object.fromEntries(Object.entries(sprites).filter(([,s])=>
    !web || !/^(stage-|camp-|summit-)/.test(s.asset)));
  const used=new Set(Object.values(currentSprites).map(s=>s.asset));
  if (!web) for (const landscape of Object.values(landscapes)) {
    for (const row of landscape.rows) used.add(row.asset);
  }
  const exportedFiles=Object.fromEntries(Object.entries(files).filter(([id])=>used.has(id)));
  const exportedSprites=Object.fromEntries(Object.entries(currentSprites).filter(([,s])=>s.asset in exportedFiles));
  const selectedNames = new Set(Object.values(exportedFiles).map(f => f.file));
  for(const name of readdirSync(dir)) {
    if (name.endsWith('.png') && !selectedNames.has(name)) {
      const stale=new URL(name,dir);
      if(check)throw Error(`Retired alpine runtime asset: ${stale}`);
      unlinkSync(stale);
    }
  }
  for(const f of Object.values(exportedFiles)) output(new URL(f.file,dir),readFileSync(new URL(`masters/${f.file}`,source)));
  const anchors=Object.fromEntries(['sceneFeet','sceneHeights','scenePivots'].map(key=>
    [key,Object.fromEntries(Object.entries(manifest[key]).filter(([id])=>id in exportedSprites))]));
  const {landscapes: officialLandscapes, ...sharedManifest} = manifest;
  output(new URL('manifest.json',dir),JSON.stringify({...sharedManifest,...(!web?{landscapes:officialLandscapes}:{}),...anchors,files:exportedFiles,sprites:exportedSprites},null,2)+'\n');
  console.log(`${target}: ${Object.keys(exportedFiles).length} masters / ${Object.keys(exportedSprites).length} frames`);
}
console.log(`${check?'Checked':'Exported'} ${Object.keys(files).length} alpine masters and ${Object.keys(sprites).length} source frames; only current assets and composition inputs are retained.`);
