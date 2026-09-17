import { createHash } from 'node:crypto'
import { canonicalJson, LevelValidationError, parseLevelV1, parseLevelV2, validateSnapshotV2 } from '@journalocracy/contracts'
import type { RuntimeSupport } from '@journalocracy/contracts'
import type { Prisma } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'

export function snapshotDocument(value: unknown, runtime: RuntimeSupport) {
  try {
    const document = value && typeof value === 'object' && 'schemaVersion' in value && value.schemaVersion === 1 ? parseLevelV1(value) : parseLevelV2(value, 'playable')
    const rulesVersion = document.schemaVersion === 1 ? 'legacy-1' : document.rulesVersion
    const assetPackId = document.schemaVersion === 1 ? 'paper-theatre-v1' : document.assetPackId
    if (!runtime.schemaVersions.includes(document.schemaVersion) || !runtime.rulesVersions.includes(rulesVersion) || !runtime.assetPacks.includes(assetPackId) || (document.schemaVersion === 2 && validateSnapshotV2(document, runtime).length)) throw new ApiError(422, 'RUNTIME_UNSUPPORTED', 'The local runtime does not support this map or art pack yet')
    const canonical = canonicalJson(document)
    return { document: JSON.parse(canonical) as Prisma.InputJsonObject, schemaVersion: document.schemaVersion, rulesVersion, assetPackId, contentHash: createHash('sha256').update(canonical).digest('hex') }
  } catch (error) {
    if (error instanceof LevelValidationError) throw new ApiError(422, 'SNAPSHOT_INVALID', 'Complete the map before creating a shared snapshot', error.issues.slice(0, 50))
    throw error
  }
}
