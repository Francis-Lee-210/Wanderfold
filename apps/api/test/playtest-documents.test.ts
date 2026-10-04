import { expect, it } from 'vitest'
import { createLevelV2, createEmptyLevelV1, COMPONENTS, CHANNELS, componentDefaults, LEVEL_THEMES, type ComponentKind, type LevelDocumentV2 } from '@journalocracy/contracts'
import { credentialHash, newPlaytestPin, newPlaytestToken, pinLookup } from '../src/playtests/credentials.js'
import { snapshotDocument } from '../src/playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'

it('gates snapshots on playability and the actual local renderer, while preserving V1', () => {
  const level = createLevelV2('Playable map')
  expect(snapshotDocument(level, LOCAL_PLAYTEST_RUNTIME).schemaVersion).toBe(2)
  expect(snapshotDocument(createEmptyLevelV1(), LOCAL_PLAYTEST_RUNTIME).rulesVersion).toBe('legacy-1')
  expect(() => snapshotDocument({ ...level, entities: [] }, LOCAL_PLAYTEST_RUNTIME)).toThrow('Complete the map')
  expect(() => snapshotDocument({ ...level, assetPackId: 'pixel-ruins-v1' }, LOCAL_PLAYTEST_RUNTIME)).toThrow('does not support')
  expect(() => snapshotDocument(level, { ...LOCAL_PLAYTEST_RUNTIME, components: {}, componentsByAssetPack: {} })).toThrow('does not support')
})
it('admits all ordinary scenes and reviewed component versions, rejecting cross-theme imports and cameras', () => {
  for (const [themeId,theme] of Object.entries(LEVEL_THEMES)) {
    const base={...createLevelV2(),assetPackId:theme.assetPackId,themeId:themeId as LevelDocumentV2['themeId']}
    expect(snapshotDocument(base,LOCAL_PLAYTEST_RUNTIME).assetPackId).toBe(theme.assetPackId)
    const badKind:ComponentKind=theme.assetPackId==='glowworm-gouache-v1'?'rockfall':'fixedLamp'
    const def=COMPONENTS[badKind]
    expect(()=>snapshotDocument({...base,entities:[...base.entities,{id:'legacy',kind:badKind,x:4,y:4,width:def.width[2],height:def.height[2],rotation:0,definitionVersion:def.version,parameters:componentDefaults(badKind),binding:null,activation:null,track:[]}]},LOCAL_PLAYTEST_RUNTIME)).toThrow('does not support')
  }
  expect(LOCAL_PLAYTEST_RUNTIME.components.colourLens).toBeUndefined()
  expect(LOCAL_PLAYTEST_RUNTIME.components.shadowGate).toBeUndefined()
  const alpine={...createLevelV2(),assetPackId:'alpine-gouache-v1',themeId:'alpine-rain',alpineBackground:'mountain-modules-v1'}
  expect(snapshotDocument(alpine,LOCAL_PLAYTEST_RUNTIME).document).toHaveProperty('alpineBackground','mountain-modules-v1')
  expect(()=>snapshotDocument(alpine,{...LOCAL_PLAYTEST_RUNTIME,alpineBackgrounds:[]})).toThrow('does not support')
})
it('issues opaque credentials and uses a separate keyed lookup for low-entropy PINs', () => {
  const token = newPlaytestToken(); const other = newPlaytestToken()
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/); expect(token).not.toBe(other)
  expect(newPlaytestPin()).toMatch(/^\d{6}$/)
  expect(credentialHash(token)).toMatch(/^[a-f0-9]{64}$/)
  expect(pinLookup('000123', 'first secret')).not.toBe(pinLookup('000123', 'second secret'))
  expect(pinLookup('000123', 'first secret')).not.toBe(credentialHash('000123'))
})

it('supports reviewed rail, pressure and elevator versions while keeping unreviewed ferry publication closed', () => {
  for (const kind of ['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'] as const) {
    const level = createLevelV2('Moving platform')
    const definition = COMPONENTS[kind], source = definition.sources[0]!
    const document = {...level, channels: [{id: 'control', source, fallback: CHANNELS[source].fallback}],
      entities: [...level.entities, {id: 'platform', kind, definitionVersion: 2, x: 10, y: 10,
        width: 3, height: 1, rotation: 0, binding: 'control', activation: null,
        parameters: componentDefaults(kind), track: [{x: 10, y: 10}, {x: definition.track === 'horizontal' ? 16 : 10, y: definition.track === 'vertical' ? 4 : 10}]}]}
    if (kind === 'railPlatform' || kind === 'pressureLift' || kind === 'tiltElevator') expect(snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME).schemaVersion).toBe(2)
    else expect(() => snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)).toThrow('does not support')
  }
})
