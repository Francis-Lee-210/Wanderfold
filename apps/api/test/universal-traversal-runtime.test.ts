import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {canonicalJson,validateSnapshotV2} from '@journalocracy/contracts'
import type {LevelDocumentV2} from '@journalocracy/contracts'
import {LOCAL_PLAYTEST_RUNTIME} from '../src/playtests/runtime.js'
import {snapshotDocument} from '../src/playtests/documents.js'

const fixtures=JSON.parse(readFileSync(new URL('../../../packages/contracts/fixtures/v2/theme-universal-components.json',import.meta.url),'utf8')) as {document:LevelDocumentV2;sha256:string}[]
describe('universal traversal fixed snapshots',()=>{
 it.each(fixtures)('accepts nine components in $document.title with stable bytes',({document,sha256})=>{
  const canonical=canonicalJson(document),snapshot=snapshotDocument(document,LOCAL_PLAYTEST_RUNTIME)
  expect(snapshot.contentHash).toBe(sha256);expect(canonicalJson(snapshot.document)).toBe(canonical)
  expect(snapshot.document).toEqual(document)
  const profile={...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack![document.assetPackId]}
  expect(profile.slideZone).toBe(1)
  delete profile.slideZone
  const unsupported={...LOCAL_PLAYTEST_RUNTIME,componentsByAssetPack:{...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack,[document.assetPackId]:profile}}
  expect(validateSnapshotV2(document,unsupported).filter(issue=>issue.code==='RUNTIME_COMPONENT')).toHaveLength(1)
  expect(()=>snapshotDocument(document,unsupported)).toThrow('does not support')
  const retired=structuredClone(document),slide=retired.entities.find(e=>e.kind==='slideZone')!
  expect(slide.definitionVersion).toBe(1)
  expect(Object.keys(slide.parameters)).toEqual(['speed'])
  Object.assign(slide,{definitionVersion:2,parameters:{speed:slide.parameters.speed,direction:'both'}})
  const retiredBytes=canonicalJson(retired)
  expect(validateSnapshotV2(retired,LOCAL_PLAYTEST_RUNTIME).length).toBeGreaterThan(0)
  expect(()=>snapshotDocument(retired,LOCAL_PLAYTEST_RUNTIME)).toThrow()
  expect(canonicalJson(retired)).toBe(retiredBytes)
  expect(canonicalJson(document)).toBe(canonical)
 })
})
