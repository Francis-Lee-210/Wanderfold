import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const source=new URL('art/glowworm-cavern/production/',root);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',source)));
const check=process.argv.includes('--check');
const targets=['apps/mobile/assets/art/glowworm/','apps/web/public/art/glowworm/'];
function output(path,bytes){if(check){if(!readFileSync(path).equals(bytes))throw Error(`Stale asset: ${path}`);}else writeFileSync(path,bytes);}
// Supplemental editor mechanics remain a declarative source input. Regenerate
// manifest metadata and copy native master bytes without repainting pixels.
const shared=JSON.parse(readFileSync(new URL('shared-mechanisms.json',source)));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const master=readFileSync(new URL('masters/'+shared.file,source));
if(hash(master)!==shared.sha256 || master.readUInt32BE(16)!==shared.width || master.readUInt32BE(20)!==shared.height)throw Error(`Changed master: ${shared.id}`);
if(hash(readFileSync(new URL(shared.prompt,source)))!==shared.promptSha256)throw Error(`Changed prompt: ${shared.id}`);
for(const [path,expected] of Object.entries(shared.referenceHashes))if(hash(readFileSync(new URL(path,root)))!==expected)throw Error(`Changed reference: ${path}`);
manifest.files[shared.id]={file:shared.file,width:shared.width,height:shared.height,sha256:shared.sha256,deferred:true};
for(const [name,sprite] of Object.entries(manifest.sprites))if(sprite.asset===shared.id)delete manifest.sprites[name];
for(const [name,rect] of Object.entries(shared.sprites))manifest.sprites[name]={asset:shared.id,rect};
manifest.sharedGateOpenings=shared.sharedGateOpenings;
const manifestText=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
output(new URL('manifest.json',source),manifestText);
for(const target of targets){
 const dir=new URL(target,root);if(!check)mkdirSync(dir,{recursive:true});
 for(const [id,f] of Object.entries(manifest.files)){
  const bytes=readFileSync(new URL('masters/'+f.file,source));
  if(createHash('sha256').update(bytes).digest('hex')!==f.sha256 || bytes.readUInt32BE(16)!==f.width || bytes.readUInt32BE(20)!==f.height)throw Error(`Changed master: ${id}`);
  output(new URL(f.file,dir),bytes);
 }
 output(new URL('manifest.json',dir),manifestText);
}
for(const [id,s] of Object.entries(manifest.sprites)){
 const f=manifest.files[s.asset], [x,y,w,h]=s.rect;
 if(!f || [x,y,w,h].some(v=>!Number.isInteger(v))||x<0||y<0||w<1||h<1||x+w>f.width||y+h>f.height)throw Error(`Invalid source rectangle ${id}`);
}
for(const [id,opening] of Object.entries(manifest.sharedGateOpenings)){
 const [x,y,w,h]=opening;
 if(!manifest.sprites[id] || opening.length!==4 || !opening.every(Number.isFinite) || x<0 || y<0 || w<=0 || h<=0 || x+w>1 || y+h>1)throw Error(`Invalid gate opening ${id}`);
}
for (const [id, theme] of Object.entries(manifest.terrainThemes ?? {})) {
 if (theme.ribbonRise !== undefined && (!Number.isFinite(theme.ribbonRise) || theme.ribbonRise < 0 || theme.ribbonRise > 48)) throw Error(`Invalid terrain ribbon rise ${id}`);
 if (theme.fillPattern !== undefined && !['mirrored','staggered'].includes(theme.fillPattern)) throw Error(`Invalid terrain pattern ${id}`);
 if (theme.fillBlend !== undefined && (!Number.isFinite(theme.fillBlend) || theme.fillBlend < 0 || theme.fillBlend > theme.fillHeight / 2 || theme.fillPattern !== 'staggered')) throw Error(`Invalid terrain blend ${id}`);
 if (!manifest.sprites[theme.fill] || !/^#[0-9a-f]{6}$/i.test(theme.baseColor) ||
     ![theme.fillWidth, theme.fillHeight, theme.ribbonScale, theme.ribbonDepth].every(n => Number.isFinite(n) && n > 0)) throw Error(`Invalid terrain theme ${id}`);
 for (const shape of ['flat','up','down']) {
  const surface = theme.surfaces?.[shape], sprite = manifest.sprites[surface?.sprite];
  if (!sprite || ![surface.baselineStart,surface.baselineEnd].every(n => Number.isFinite(n) && n >= 0 && n <= sprite.rect[3])) throw Error(`Invalid terrain surface ${id}/${shape}`);
 }
}
console.log(`${check?'Checked':'Exported'} ${Object.keys(manifest.files).length} gouache images and ${Object.keys(manifest.sprites).length} sprite rectangles to both clients.`);
