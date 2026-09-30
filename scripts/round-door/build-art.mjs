import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root=new URL('../../',import.meta.url),pack=new URL('art/round-door-journey/production/',root),check=process.argv.includes('--check');
const sources=JSON.parse(readFileSync(new URL('sources.json',pack))),measure=JSON.parse(readFileSync(new URL('measurements.json',pack)));
const files={},sprites={},anchors={};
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
  files[row.id]={file:row.file,width:m.width,height:m.height,sha256:m.sha256};
}
function cell(name,asset,index){const m=measure[asset].cells[index];sprites[name]={asset,rect:m.rect};anchors[name]={feet:m.feet,height:m.height,pivot:m.pivot};}
function rect(name,asset,bounds){sprites[name]={asset,rect:bounds};}
for(const outfit of ['bare','cloak'])['idle','walk-0','walk-1','walk-2','walk-3','jump','fall','sit'].forEach((name,i)=>cell(`hero-${outfit}-${name}`,`hero-${outfit}-v1`,i));
['front-bare','front-cloak','front-brush','front-brush-raised','toast','plate','floating-cloak','brush'].forEach((name,i)=>cell(name,'hero-gifts-v1',i));
['idle','walk-0','walk-1','request','unused-cast','offer','toast','rest'].forEach((name,i)=>cell(`gandalf-${name}`,'gandalf-v1',i));
cell('gandalf-cast','gandalf-cast-v1',0);
for(const [who,row] of [['frodo',0],['sam',1]])['idle','walk-0','walk-1','wave'].forEach((name,i)=>cell(`${who}-${name}`,'companions-v1',row*4+i));
['watch','run-0','run-1','leap','land','stop'].forEach((name,i)=>cell(`gollum-${name}`,'gollum-v2',i));
for(let i=0;i<6;i++)cell(`flame-${i}`,'flame-frames-v1',i);
for(const id of ['hobbiton-day-v1','hobbiton-night-v1','mordor-distance-v1'])cell(id.replace('-v1',''),id,0);
// Explicit material windows avoid the transparent outskirts of atlas cells.
rect('grass-surface','terrain-props-v1',[25,238,462,198]);
rect('ash-surface','terrain-props-v1',[541,241,455,215]);
rect('grass-fill','terrain-props-v1',[120,318,250,110]);
rect('ash-fill','terrain-props-v1',[650,315,270,120]);
rect('bridge','terrain-props-v1',[1040,254,480,171]);
rect('vent','terrain-props-v1',[10,750,500,205]);
rect('crumble','terrain-props-v1',[545,691,465,250]);
rect('mirror','terrain-props-v1',[1066,532,322,405]);
rect('receiver','terrain-props-v1',[1360,770,150,172]);
rect('door-closed','portal-feast-v1',[0,0,500,505]);
rect('door-open','portal-feast-v1',[510,0,455,505]);
rect('table','portal-feast-v1',[965,175,560,330]);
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
const manifest={schemaVersion:1,id:'round-door-gouache-v1',files,sprites,anchors,terrainThemes:{'grass-earth':terrain('grass','#695339'),'ash-basalt':terrain('ash','#30303a')}};
function output(url,bytes){const data=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);if(check){if(!readFileSync(url).equals(data))throw Error(`Stale art ${url}`);}else writeFileSync(url,data);}
output(new URL('manifest.json',pack),JSON.stringify(manifest,null,2)+'\n');
for(const target of ['apps/mobile/assets/art/round-door/','apps/web/public/art/round-door/']){
  const dir=new URL(target,root);if(!check)mkdirSync(dir,{recursive:true});
  const web=target.startsWith('apps/web'),shared=new Set(['hero-cloak-v1','terrain-props-v1','flame-frames-v1','mordor-distance-v1']);
  const chosen=Object.fromEntries(Object.entries(files).filter(([id])=>!web||shared.has(id)));
  const ss=Object.fromEntries(Object.entries(sprites).filter(([,s])=>s.asset in chosen));
  for(const f of Object.values(chosen))output(new URL(f.file,dir),readFileSync(new URL(`masters/${f.file}`,pack)));
  output(new URL('manifest.json',dir),JSON.stringify({...manifest,files:chosen,sprites:ss,anchors:Object.fromEntries(Object.entries(anchors).filter(([id])=>id in ss))},null,2)+'\n');
  console.log(`${target}: ${Object.keys(chosen).length} masters / ${Object.keys(ss).length} sprites`);
}
