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
  const profile={...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack![document.assetPackId],slideZone:1}
  const old={...LOCAL_PLAYTEST_RUNTIME,componentsByAssetPack:{...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack,[document.assetPackId]:profile}}
  expect(validateSnapshotV2(document,old).filter(issue=>issue.code==='RUNTIME_COMPONENT')).toHaveLength(1)
  expect(()=>snapshotDocument(document,old)).toThrow('does not support')
  const v1=structuredClone(document),slide=v1.entities.find(e=>e.kind==='slideZone')!
  Object.assign(slide,{definitionVersion:1,parameters:{speed:slide.parameters.speed}})
  expect(validateSnapshotV2(v1,old)).toEqual([])
  expect(canonicalJson(document)).toBe(canonical)
 })
})
