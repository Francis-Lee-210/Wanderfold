import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

const root = new URL('../../', import.meta.url);
const art = new URL('art/alpine-ascent/mountain-modules-v1/', root);
const check = process.argv.includes('--check'), prototype = process.argv.includes('--prototype');
const themes = prototype ? ['rain'] : ['rain', 'snow', 'storm', 'cliff'];
const rows = { top: 4, bottom: 4, 'middle-a': 8, 'middle-b': 8, connector: 1 };
const records = JSON.parse(readFileSync(new URL('sources.json', art)));
const files = {}, sprites = {}, provenance = [];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Decode tracked RGBA PNGs to verify opacity, identical seam rows and bleed.
// No imaging dependency is needed for normal CI/export checks.
function pixels(bytes) {
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (bytes[24] !== 8 || bytes[25] !== 6 || bytes[28] !== 0) throw Error('Expected non-interlaced RGBA PNG');
  const chunks = [];
  for (let offset = 8; offset < bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    if (bytes.toString('ascii', offset + 4, offset + 8) === 'IDAT') chunks.push(bytes.subarray(offset + 8, offset + 8 + size));
    offset += size + 12;
  }
  const packed = inflateSync(Buffer.concat(chunks)), stride = width * 4, out = Buffer.alloc(stride * height);
  const paeth = (a,b,c) => { const p=a+b-c, x=Math.abs(p-a), y=Math.abs(p-b), z=Math.abs(p-c); return x<=y&&x<=z?a:y<=z?b:c; };
  for (let y=0; y<height; y++) {
    const filter=packed[y*(stride+1)];
    for(let x=0; x<stride; x++) {
      const at=y*stride+x, a=x>=4?out[at-4]:0, b=y?out[at-stride]:0, c=y&&x>=4?out[at-stride-4]:0;
      const predictor=[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter];
      if(predictor===undefined)throw Error('Invalid PNG filter');
      out[at]=(packed[y*(stride+1)+1+x]+predictor)&255;
    }
  }
  return {width,height,stride,out};
}
for (const theme of themes) for (const [role,heightRows] of Object.entries(rows)) {
  const record=records.find(r=>r.theme===theme&&r.role===role);
  if (!record?.export || record.generator!=='built-in image_gen') throw Error(`Missing generated source ${theme}/${role}`);
  const id=`${theme}-${role}`, file=`${id}-v1.png`, bytes=readFileSync(new URL(`frames/${file}`, art));
  const {width,height,stride,out}=pixels(bytes);
  if(width!==2050||height!==heightRows*64+2)throw Error(`Invalid frame bounds ${id}`);
  for(let i=3;i<out.length;i+=4)if(out[i]!==255)throw Error(`Transparent background ${id}`);
  const first=out.subarray(stride,stride*2), last=out.subarray((height-2)*stride,(height-1)*stride);
  if(!first.equals(last)||!first.equals(out.subarray(0,stride))||!last.equals(out.subarray((height-1)*stride)))throw Error(`Unsafe module seam ${id}`);
  for(let y=0;y<height;y++)if(!out.subarray(y*stride,y*stride+4).equals(out.subarray(y*stride+4,y*stride+8))||!out.subarray((y+1)*stride-4,(y+1)*stride).equals(out.subarray((y+1)*stride-8,(y+1)*stride-4)))throw Error(`Unsafe horizontal bleed ${id}`);
  const seam=Array.from(first.subarray(4,7));
  if(JSON.stringify(seam)!==JSON.stringify(record.export.fog))throw Error(`Fog mismatch ${id}`);
  // Repeated one-row connectors must stay low contrast throughout their
  // interior as well as at their edges, avoiding horizontal stripes.
  if(role==='connector')for(let i=0;i<out.length;i+=4)for(let c=0;c<3;c++)
    if(Math.abs(out[i+c]-seam[c])>Math.ceil(255*.12))throw Error(`Connector contrast over budget ${id}`);
  files[id]={file,width,height,sha256:hash(bytes),deferred:true};
  sprites[id]={asset:id,rect:[1,1,2048,heightRows*64]};
  provenance.push({...record,sourceSha256:hash(readFileSync(new URL(record.source,art))),frameSha256:hash(bytes),promptSha256:hash(readFileSync(new URL(record.prompt,art)))});
}
for(const theme of themes) {
  const selected=Object.keys(rows).map(role=>files[`${theme}-${role}`]);
  if(selected.reduce((n,f)=>n+f.width*f.height*4,0)>24*1024*1024)throw Error(`Decoded theme over budget: ${theme}`);
}
const manifest={schemaVersion:1,id:'mountain-modules-v1',density:2,width:1024,cacheBytes:24*1024*1024,
  roles:Object.fromEntries(Object.entries(rows).map(([role,height])=>[role,{height}])),files,sprites};
function output(url,data){if(check){if(!readFileSync(url).equals(Buffer.from(data)))throw Error(`Stale mountain modules: ${url}`);}else writeFileSync(url,data);}
output(new URL('manifest.json',art),JSON.stringify(manifest,null,2)+'\n');
output(new URL('provenance.json',art),JSON.stringify(provenance,null,2)+'\n');
for(const target of ['apps/web/public/art/alpine-mountain-modules/','apps/mobile/assets/art/alpine-mountain-modules/']) {
  const dir=new URL(target,root);if(!check)mkdirSync(dir,{recursive:true});
  for(const file of Object.values(files))output(new URL(file.file,dir),readFileSync(new URL(`frames/${file.file}`,art)));
  output(new URL('manifest.json',dir),JSON.stringify(manifest,null,2)+'\n');
}
console.log(`${check?'Checked':'Exported'} ${Object.keys(files).length} frozen mountain modules; opaque seams and decoded budgets verified.`);
