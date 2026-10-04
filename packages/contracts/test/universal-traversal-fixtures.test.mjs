import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {canonicalHash,parseLevelV2,validateSnapshotV2,UNIVERSAL_TRAVERSAL_COMPONENTS,runtimeSupportForLevel} from '../dist/index.js';
const fixtures=JSON.parse(readFileSync(new URL('../fixtures/v2/theme-universal-components.json',import.meta.url)));
test('all nine ordinary scenes preserve universal traversal identity and support only rightward V1 slides',async()=>{
 assert.equal(fixtures.length,9);
 for(const {document,sha256} of fixtures) {
  assert.deepEqual(parseLevelV2(document),document);assert.equal(await canonicalHash(document),sha256);
  const support=runtimeSupportForLevel(document);
  assert.deepEqual(validateSnapshotV2(document,support),[]);
  assert.equal(document.entities.filter(e=>UNIVERSAL_TRAVERSAL_COMPONENTS.includes(e.kind)).length,9);
  const v1=structuredClone(document),slide=v1.entities.find(e=>e.kind==='slideZone');slide.definitionVersion=1;slide.parameters={speed:slide.parameters.speed};
  assert.deepEqual(parseLevelV2(v1),v1);assert.deepEqual(validateSnapshotV2(v1,support),[]);
  assert.equal(slide.definitionVersion,1);
  assert.deepEqual(Object.keys(slide.parameters),['speed']);
  const retired=structuredClone(document), old=retired.entities.find(e=>e.kind==='slideZone');
  old.definitionVersion=2;old.parameters.direction='both';
  assert.ok(validateSnapshotV2(retired,support).length>0);
 }
});
