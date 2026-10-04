import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root=new URL('../../',import.meta.url),pack=new URL('art/round-door-journey/production/',root),check=process.argv.includes('--check');
const sources=JSON.parse(readFileSync(new URL('sources.json',pack))),measure=JSON.parse(readFileSync(new URL('measurements.json',pack)));
const files={},sprites={},anchors={},inkBounds={};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
for (const row of sources) {
  const m = measure[row.id];
  if (hash(readFileSync(new URL(row.prompt, pack))) !== m.promptSha256) throw Error(`Changed prompt ${row.id}`);
  for (const [path, expected] of Object.entries(m.referenceHashes)) {
    if (hash(readFileSync(new URL(path, root))) !== expected) throw Error(`Changed reference ${path}`);
  }
}
for(const row of sources.filter(s=>s.status==='current')){const m=measure[row.id],bytes=readFileSync(new URL(`masters/${row.file}`,pack));
  if(createHash('sha256').update(bytes).digest('hex')!==m.sha256)throw Error(`Changed master ${row.id}`);
  files[row.id]={file:row.file,width:m.width,height:m.height,sha256:m.sha256,...(row.deferred?{deferred:true}:{})};
}
function cell(name,asset,index){const m=measure[asset].cells[index];sprites[name]={asset,rect:m.rect};anchors[name]={feet:m.feet,height:m.height,pivot:m.pivot,...sources.find(s=>s.id===asset).anchorOverrides?.[index]};inkBounds[name]=m.inkBounds;}
function rect(name,asset,bounds){sprites[name]={asset,rect:bounds};}
function ink(name,asset,index){const m=measure[asset].cells[index],b=m.inkBounds;rect(name,asset,[m.rect[0]+b[0],m.rect[1]+b[1],b[2]-b[0],b[3]-b[1]]);}
for(const row of sources.filter(s=>s.status==='current'))for(const [name,bounds] of Object.entries(row.sprites ?? {}))rect(name,row.id,bounds);
for(const row of sources.filter(s=>s.status==='current')) {
 Object.assign(anchors,row.anchors ?? {});Object.assign(inkBounds,row.inkBounds ?? {});
}
for(const outfit of ['bare','cloak'])['idle','walk-0','walk-1','walk-2','walk-3','jump','fall','sit'].forEach((name,i)=>cell(`hero-${outfit}-${name}`,`hero-${outfit}-v1`,i));
// Front-facing poses belong exclusively to story scenes.
cell('front-bare','hero-gifts-v1',0);cell('front-cloak','hero-gifts-v1',1);
['receive','inspect-brush'].forEach((name,i)=>cell(name,'hero-story-v2',i+2));
['toast','plate','floating-cloak','brush'].forEach((name,i)=>cell(name,'hero-story-v2',i+4));
for(let i=0;i<4;i++)cell(`brush-raise-${i}`,'hero-brush-raise-v2',i);
for(let i=0;i<4;i++)cell(`hero-cloak-walk-${i}`,'hero-motion-v2',i);
['unfold','thermal','glide','land'].forEach((name,i)=>cell(`hero-cloak-${name}`,'hero-motion-v2',i+4));
['idle','walk-0','walk-1','request','cast','offer','toast','rest'].forEach((name,i)=>cell(`wizard-${name}`,'grey-wizard-v5',i));
for(const [who,row] of [['brin',0],['tavi',1]])['idle','walk-0','walk-1','wave'].forEach((name,i)=>cell(`${who}-${name}`,'village-friends-v4',row*4+i));
['watch','run-0','run-1','leap','land','stop'].forEach((name,i)=>cell(`beast-${name}`,'cinder-beast-v3',i));
for(let i=0;i<6;i++)cell(`crumble-${i}`,'basalt-crumble-v2',i);
for(let i=0;i<6;i++)cell(`flame-${i}`,'flame-frames-v1',i);
cell('village-day','meadow-village-day-v2',0);
cell('village-night','meadow-village-night-v2',0);
cell('feast-cottage','feast-cottage-v1',0);
ink('gate-frame','rescue-gate-v1',0);
ink('gate-leaf','rescue-gate-v1',1);
// Shared editor gates reuse the approved rescue gate pixels and crops.
sprites['shared-gate-frame']={...sprites['gate-frame']};
sprites['shared-gate-leaf']={...sprites['gate-leaf']};
cell('lava-face','painted-fluids-v1',0);
cell('water-face','painted-fluids-v1',1);
ink('orchard-cellar','orchard-fittings-v1',0);
ink('checkpoint-lamp','orchard-fittings-v1',1);
cell('cinder-distance','mordor-distance-v1',0);
['waterwheel','sluice','float-deck','apple-barrel','apple-cart','orchard-exit'].forEach((name,i)=>ink(name,'village-props-v2',i));
// Explicit material windows avoid the transparent outskirts of atlas cells.
rect('grass-surface','terrain-props-v1',[25,238,462,198]);
rect('ash-surface','terrain-props-v1',[541,241,455,215]);
rect('grass-fill','terrain-props-v1',[120,318,250,110]);
rect('ash-fill','terrain-props-v1',[650,315,270,120]);
rect('bridge','volcanic-props-v2',[105,252,490,118]);
ink('bridge-control','volcanic-props-v2',1);
ink('trail-exit','volcanic-props-v2',3);
ink('basalt-rock','volcanic-props-v2',4);
ink('echo-stone','volcanic-props-v2',5);
ink('vent','volcanic-props-v2',2);
['idle','pressed'].forEach((state,i)=>ink(`pressure-plate-${state}`,'pressure-plate-v1',i));
rect('crumble','terrain-props-v1',[545,691,465,250]);
rect('mirror','terrain-props-v1',[1066,532,322,405]);
rect('receiver','terrain-props-v1',[1360,770,150,172]);
rect('door-closed','portal-feast-v1',[0,0,500,505]);
rect('door-open','portal-feast-v1',[510,0,455,505]);
ink('table','feast-table-v3',0);
['walk-0','walk-1','walk-2','walk-3','jump','fall'].forEach((pose,i)=>cell(`hero-brush-${pose}`,'hero-brush-motion-v1',i));
ink('threshold-mound','threshold-mound-v1',0);
ink('obsidian-portal','obsidian-portal-v1',0);
ink('volcanic-spikes','volcanic-spikes-v1',0);
rect('chair','portal-feast-v1',[118,574,300,397]);
rect('lanterns','portal-feast-v1',[570,517,363,470]);
rect('host-serve','portal-feast-v1',[1000,551,255,432]);
rect('host-toast','portal-feast-v1',[1260,548,265,428]);
for (const [name, sprite] of Object.entries(sprites)) {
  const [x, y, w, h] = sprite.rect, file = files[sprite.asset];
  if (!file || x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > file.width || y + h > file.height) throw Error(`Invalid crop ${name}`);
  const anchor = anchors[name];
  if (anchor && (anchor.height <= 0 || anchor.feet > h || anchor.pivot < 0 || anchor.pivot > w)) throw Error(`Invalid anchor ${name}`);
}
const terrain=(prefix,color)=>({fill:`${prefix}-fill`,baseColor:color,fillWidth:150,fillHeight:80,fillPattern:'staggered',ribbonScale:.4,ribbonDepth:70,ribbonRise:8,
  surfaces:Object.fromEntries(['flat','up','down'].map(s=>[s,{sprite:`${prefix}-surface`,baselineStart:prefix==='grass'?34:35,baselineEnd:prefix==='grass'?34:35}]))});
const manifest={schemaVersion:1,id:'round-door-gouache-v1',files,sprites,anchors,inkBounds,terrainThemes:{'grass-earth':terrain('grass','#695339'),'ash-basalt':terrain('ash','#30303a')}};
function output(url,bytes){const data=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);if(check){if(!readFileSync(url).equals(data))throw Error(`Stale art ${url}`);}else writeFileSync(url,data);}
output(new URL('manifest.json',pack),JSON.stringify(manifest,null,2)+'\n');
for(const target of ['apps/mobile/assets/art/round-door/','apps/web/public/art/round-door/']){
  const dir=new URL(target,root);if(!check)mkdirSync(dir,{recursive:true});
  const web=target.startsWith('apps/web'),shared=new Set(['hero-cloak-v1','hero-motion-v2','terrain-props-v1','volcanic-props-v2','basalt-crumble-v2','flame-frames-v1','mordor-distance-v1',
    'hero-bare-v1','meadow-village-day-v2','village-props-v2','rescue-gate-v1','volcanic-spikes-v1','orchard-fittings-v1','shared-mechanisms-v1','universal-components-v1','universal-flames-v1','ordinary-ferries-v1']);
  const chosen=Object.fromEntries(Object.entries(files).filter(([id])=>!web||shared.has(id)));
  // Remove only previously exported pack files, never unrelated workspace files.
  const priorPath=new URL('manifest.json',dir);
  if(existsSync(priorPath))for(const [id,f] of Object.entries(JSON.parse(readFileSync(priorPath)).files)) {
    if(!(id in chosen)&&existsSync(new URL(f.file,dir))) {
      if(check)throw Error(`Obsolete runtime art ${f.file}`);
      rmSync(new URL(f.file,dir));
    }
  }
  const ss=Object.fromEntries(Object.entries(sprites).filter(([,s])=>s.asset in chosen));
  for(const f of Object.values(chosen))output(new URL(f.file,dir),readFileSync(new URL(`masters/${f.file}`,pack)));
  output(new URL('manifest.json',dir),JSON.stringify({...manifest,files:chosen,sprites:ss,inkBounds:Object.fromEntries(Object.entries(inkBounds).filter(([id])=>id in ss)),anchors:Object.fromEntries(Object.entries(anchors).filter(([id])=>id in ss))},null,2)+'\n');
  console.log(`${target}: ${Object.keys(chosen).length} masters / ${Object.keys(ss).length} sprites`);
}
