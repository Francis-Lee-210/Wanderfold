import type { LevelDocumentV2, PlaytestReport } from '@journalocracy/contracts'
import type { PlaytestSnapshot } from '../generated/prisma/client.js'
import { ApiError } from '../http/errors.js'

/** The two result paths share identity and input-provenance validation. */
export function checkSnapshotReport(report: PlaytestReport, snapshot: Pick<PlaytestSnapshot, 'id' | 'contentHash' | 'rulesVersion' | 'schemaVersion' | 'document'>) {
  if (report.snapshotId !== snapshot.id || report.contentHash !== snapshot.contentHash || report.rulesVersion !== snapshot.rulesVersion) throw new ApiError(409, 'RESULT_SNAPSHOT_MISMATCH', 'The report does not match its fixed snapshot')
  const sources = new Set(snapshot.schemaVersion === 2 ? (snapshot.document as unknown as LevelDocumentV2).channels.map(channel => channel.source) : [])
  if (report.inputUsage.world.some(input => !sources.has(input.source))) throw new ApiError(422, 'RESULT_INPUT_MISMATCH', 'The reported world input source is not used by this snapshot')
}
