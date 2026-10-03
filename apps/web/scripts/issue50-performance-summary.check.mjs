import assert from 'node:assert/strict'
import { test } from 'node:test'
import { performanceSummary } from './issue50-performance-summary.mjs'

function runs() {
  const actions = ['category', 'paint', 'dragPreview', 'resizePreview', 'undo', 'previewOpening']
  return Array.from({ length: 4 }, (_, index) => ({
    measurementVersion: 2,
    measurementHarnessSha256: 'a'.repeat(64),
    sourceRevision: (index < 2 ? 'b' : 'c').repeat(40),
    dependencyLockSha256: (index < 2 ? 'd' : 'e').repeat(64),
    environment: { browser: 'test fixture', cpu: 'fixture' },
    records: ['representative', 'maximum'].flatMap(fixture => [1, 2, 3].map(sample => ({
      sample, fixture, dimensions: { width: 32, height: 18 }, objects: 3, bytes: 13711,
      observations: Object.fromEntries(actions.map(action => [action, { responseMs: 100 + sample, frame: { count: 5, p95Ms: 16, maxMs: 16 } }])),
    }))),
  }))
}

test('reports the actual per-run medians, including the reviewed paint discrepancy', () => {
  const data = runs()
  for (const [index, samples] of [[191.9, 158.6, 175.6], [189.6, 190.1, 188.1]].entries()) {
    data[index].records.filter(record => record.fixture === 'representative').forEach((record, sample) => { record.observations.paint.responseMs = samples[sample] })
  }
  assert.match(performanceSummary(data), /\| Paint \| 175\.6–189\.6 \/ 102\.0–102\.0 \|/)
})

test('refuses the superseded sampler data', () => {
  const data = runs(); delete data[0].measurementVersion
  assert.throws(() => performanceSummary(data), /superseded measurements must be regenerated/)
})

test('refuses mixed measurement harnesses or environments', () => {
  const data = runs(); data[3].measurementHarnessSha256 = 'd'.repeat(64)
  assert.throws(() => performanceSummary(data), /same corrected harness/)
  const other = runs(); other[2].environment.cpu = 'different'
  assert.throws(() => performanceSummary(other), /different environments/)
})

test('refuses missing, duplicate or non-finite samples', () => {
  const missing = runs(); missing[1].records.pop()
  assert.throws(() => performanceSummary(missing), /Expected three samples/)
  const duplicate = runs(); duplicate[0].records[0].sample = 2
  assert.throws(() => performanceSummary(duplicate), /missing or duplicate samples/)
  const invalid = runs(); invalid[0].records[0].observations.paint.responseMs = NaN
  assert.throws(() => performanceSummary(invalid), /invalid response time/)
})

test('refuses mixed source revisions and fixture sizes', () => {
  const data = runs(); data[1].sourceRevision = 'd'.repeat(40)
  assert.throws(() => performanceSummary(data), /Baseline repeats/)
  const changed = runs(); changed[3].records[0].bytes++
  assert.throws(() => performanceSummary(changed), /changed bytes/)
})

test('records separate dependency locks and refuses drift within a repeated revision', () => {
  const data = runs()
  const summary = performanceSummary(data)
  assert.ok(summary.includes('d'.repeat(64)) && summary.includes('e'.repeat(64)))
  assert.match(summary, /whole-revision comparison/)
  data[1].dependencyLockSha256 = 'f'.repeat(64)
  assert.throws(() => performanceSummary(data), /Baseline repeats must use the same locked dependencies/)
  const missing = runs(); delete missing[0].dependencyLockSha256
  assert.throws(() => performanceSummary(missing), /locked dependencies/)
})
