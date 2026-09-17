import { createHash } from 'node:crypto'
import { canonicalJson, LevelValidationError, parseLevelV1, parseLevelV2 } from '@journalocracy/contracts'
import type { Prisma } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'

export function authoredDocument(value: unknown) {
  try {
    const level = value && typeof value === 'object' && 'schemaVersion' in value && value.schemaVersion === 1 ? parseLevelV1(value) : parseLevelV2(value, 'draft')
    const canonical = canonicalJson(level)
    return {
      document: JSON.parse(canonical) as Prisma.InputJsonObject,
      contentHash: createHash('sha256').update(canonical, 'utf8').digest('hex'),
      schemaVersion: level.schemaVersion,
      title: level.schemaVersion === 2 ? level.title : 'Untitled V1 map',
    }
  } catch (error) {
    if (error instanceof LevelValidationError) throw new ApiError(422, 'INVALID_LEVEL', 'The map contains invalid authoring data', error.issues.slice(0, 50))
    throw error
  }
}
