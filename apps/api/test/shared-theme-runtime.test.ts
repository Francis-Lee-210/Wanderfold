import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canonicalJson, SHARED_THEME_COMPONENTS, validateSnapshotV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'
import { snapshotDocument } from '../src/playtests/documents.js'

const fixtures = JSON.parse(readFileSync(new URL('../../../packages/contracts/fixtures/v2/theme-shared-mechanisms.json', import.meta.url), 'utf8')) as { document: LevelDocumentV2; canonical: string; sha256: string }[]

describe('shared themed immutable snapshots', () => {
  it.each(fixtures)('accepts the six mechanisms in $document.themeId without changing authored bytes', ({ document, canonical, sha256 }) => {
    const snapshot = snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)
    expect(snapshot.contentHash).toBe(sha256)
    expect(canonicalJson(snapshot.document)).toBe(canonical)
    expect(snapshot.document).toEqual(document)
    const oldComponents = Object.fromEntries(Object.entries(LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack![document.assetPackId]!).filter(([kind]) => !SHARED_THEME_COMPONENTS.some(shared => shared === kind)))
    const old = { ...LOCAL_PLAYTEST_RUNTIME, componentsByAssetPack: { ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack, [document.assetPackId]: oldComponents } }
    expect(validateSnapshotV2(document, old).filter(issue => issue.code === 'RUNTIME_COMPONENT')).toHaveLength(6)
    expect(() => snapshotDocument(document, old)).toThrow('does not support')
    expect(canonicalJson(document)).toBe(canonical)
  })
})
