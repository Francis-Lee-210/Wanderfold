import {readFileSync, writeFileSync, copyFileSync} from 'node:fs';

const root = new URL('../../', import.meta.url);
const draft = new URL('art/alpine-ascent/painted-edges-v1/baked/', root);
const production = new URL('art/alpine-ascent/production/', root);
const landscapes = JSON.parse(readFileSync(new URL('landscapes.json', draft)));
const audit = JSON.parse(readFileSync(new URL('composition-audit.json', draft)));
const regions = ['foothills', 'snowline', 'upper', 'cliff'];
if (Object.keys(landscapes).length !== regions.length || regions.some(zone =>
  landscapes[zone]?.rows?.length !== 17 || audit[zone]?.paintedEdges?.length !== 12)) {
  throw new Error('Register only a complete four-region bake, never a rain sample.');
}
const sources = JSON.parse(readFileSync(new URL('sources.json', production)))
  .filter(row => !/^stage-painted-.*-v1-(preview|row-\d+)$/.test(row.id));
for (const [zone, landscape] of Object.entries(landscapes)) {
  for (const id of [landscape.preview, ...landscape.rows.map(row => row.asset)]) {
    const file = `${id}.png`;
    copyFileSync(new URL(file, draft), new URL(`masters/${file}`, production));
    sources.push({id, file,
      source: 'art/alpine-ascent/painted-edges-v1/composition.json',
      refs: [...audit[zone].materials.map(id => `art/alpine-ascent/production/masters/${id}.png`),
        ...audit[zone].newInteriorVariants.map(id => `art/alpine-ascent/painted-edges-v1/originals/${id}.png`),
        ...audit[zone].paintedEdges.map(edge => `art/alpine-ascent/painted-edges-v1/originals/${edge.source}.png`)],
      shapeOnly: audit[zone].shapeOnly,
      transparent: true, date: '2026-09-30',
      tool: 'Offline contour-specific rim and varied interior painting composition; no super-resolution',
      derived: true, deferred: id !== landscape.preview,
      recipe: 'scripts/alpine/bake-painted-edges.dart',
    });
  }
}
writeFileSync(new URL('../composition.json', draft), JSON.stringify(audit,null,2)+'\n');
writeFileSync(new URL('sources.json', production), JSON.stringify(sources,null,2)+'\n');
writeFileSync(new URL('landscapes.json', production), JSON.stringify(landscapes,null,2)+'\n');
console.log('Registered contour-specific rim paintings and varied mountain interiors.');
