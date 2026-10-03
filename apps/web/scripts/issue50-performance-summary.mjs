import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MEASUREMENT_VERSION } from './issue50-browser-utils.mjs'

export const measurementFiles = ['performance-baseline.json', 'performance-baseline-repeat.json', 'performance.json', 'performance-after-repeat.json']
const fixtures = ['representative', 'maximum']
const actions = [['category', 'Category'], ['paint', 'Paint'], ['dragPreview', 'Drag preview'], ['resizePreview', 'Resize preview'], ['undo', 'Undo'], ['previewOpening', 'Rendered preview opening']]
const median = values => [...values].sort((a, b) => a - b)[1]
const range = values => `${Math.min(...values).toFixed(1)}–${Math.max(...values).toFixed(1)}`

export function performanceSummary(runs) {
  assert.equal(runs.length, 4, 'Four independently recorded measurement files are required')
  for (const [index, run] of runs.entries()) {
    assert.equal(run.measurementVersion, MEASUREMENT_VERSION, `${measurementFiles[index]}: superseded measurements must be regenerated`)
    assert.match(run.measurementHarnessSha256, /^[a-f0-9]{64}$/)
    assert.equal(run.measurementHarnessSha256, runs[0].measurementHarnessSha256, 'Use the same corrected harness for all four runs')
    assert.deepEqual(run.environment, runs[0].environment, 'Do not compare runs from different environments')
    assert.match(run.sourceRevision, /^[a-f0-9]{40}$/)
    assert.match(run.dependencyLockSha256, /^[a-f0-9]{64}$/, 'Record each revision\'s locked dependencies')
    assert.equal(run.records.length, 6, 'Expected three samples of each fixture')
    for (const fixture of fixtures) {
      const records = run.records.filter(record => record.fixture === fixture)
      assert.deepEqual(records.map(record => record.sample).sort(), [1, 2, 3], `${fixture}: missing or duplicate samples`)
      const reference = runs[0].records.find(record => record.fixture === fixture)
      for (const record of records) {
        for (const field of ['dimensions', 'objects', 'bytes']) assert.deepEqual(record[field], reference[field], `${fixture}: changed ${field}`)
        for (const [action] of actions) {
          const observation = record.observations[action]
          assert.ok(Number.isFinite(observation?.responseMs) && observation.responseMs >= 0, `${fixture}/${action}: invalid response time`)
          assert.ok(Number.isInteger(observation.frame?.count) && observation.frame.count >= 0)
          for (const field of ['maxMs', 'p95Ms']) {
            const value = observation.frame[field]
            assert.ok(observation.frame.count === 0 ? value === null : Number.isFinite(value) && value >= 0, `${fixture}/${action}: invalid frame statistics`)
          }
        }
      }
    }
  }
  assert.equal(runs[0].sourceRevision, runs[1].sourceRevision, 'Baseline repeats must measure the same revision')
  assert.equal(runs[2].sourceRevision, runs[3].sourceRevision, 'Branch repeats must measure the same revision')
  assert.equal(runs[0].dependencyLockSha256, runs[1].dependencyLockSha256, 'Baseline repeats must use the same locked dependencies')
  assert.equal(runs[2].dependencyLockSha256, runs[3].dependencyLockSha256, 'Branch repeats must use the same locked dependencies')
  const lines = [
    '# Generated performance observations', '',
    `Baseline: \`${runs[0].sourceRevision}\`. Branch: \`${runs[2].sourceRevision}\`.`,
    `Measurement version: ${MEASUREMENT_VERSION}. Harness SHA-256: \`${runs[0].measurementHarnessSha256}\`.`, '',
    `Npm lock SHA-256: baseline \`${runs[0].dependencyLockSha256}\`; branch \`${runs[2].dependencyLockSha256}\`.`,
    'Each revision installs its own locked application dependencies. The harness, browser and toolchain are held constant. Different locks make this a whole-revision comparison, not a claim about code-only performance effects.', '',
    'Each range is the minimum–maximum of two per-run medians. Each median is the middle of three sorted response times for the same action and fixture. Round only the displayed endpoints to one decimal place; do not pool the six samples or average medians.', '',
    '| Action | Representative baseline / branch (ms) | Maximum baseline / branch (ms) |',
    '| --- | ---: | ---: |',
  ]
  for (const [action, label] of actions) {
    const cells = fixtures.map(fixture => {
      const medians = runs.map(run => median(run.records.filter(record => record.fixture === fixture).map(record => record.observations[action].responseMs)))
      return `${range(medians.slice(0, 2))} / ${range(medians.slice(2))}`
    })
    lines.push(`| ${label} | ${cells.join(' | ')} |`)
  }
  lines.push('', 'Largest observed action frame gap across all four runs:')
  for (const fixture of fixtures) {
    const gaps = runs.flatMap(run => run.records.filter(record => record.fixture === fixture).flatMap(record => actions.map(([action]) => record.observations[action].frame.maxMs))).filter(value => value !== null)
    lines.push(`- ${fixture}: ${gaps.length ? `${Math.max(...gaps).toFixed(1)} ms` : 'no intervals recorded'}.`)
  }
  lines.push('', 'Response times include automation and readiness checks. Rendered preview opening is not comparable to the superseded dialog-shell metric. These observations do not accept numeric budgets or establish statistical significance.', '', `Source files: ${measurementFiles.map(name => `[${name}](${name})`).join(', ')}.`, '')
  return lines.join('\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2] ?? fileURLToPath(new URL('../../../docs/evidence/2026-09-29-issue50', import.meta.url))
  const runs = await Promise.all(measurementFiles.map(async name => JSON.parse(await readFile(resolve(directory, name), 'utf8'))))
  process.stdout.write(performanceSummary(runs))
}
