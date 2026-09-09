import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { changedPaths, classifyPaths, describeScope, determineScope } from './ci-scope.mjs';

function flags(scope) {
  return [scope.javascript, scope.mobile, scope.full];
}

const cases = [
  ['root docs', ['README.md', 'CONTRIBUTING.md', 'AGENTS.md'], [false, false, false]],
  ['project docs', ['docs/FOUNDATION_MAINTENANCE_NOTES.md', 'docs/evidence/room.png'], [false, false, false]],
  ['package READMEs', ['apps/web/README.md', 'apps/mobile/README.md', 'packages/contracts/README.md'], [false, false, false]],
  ['PR template', ['.github/PULL_REQUEST_TEMPLATE.md'], [false, false, false]],
  ['Web source and assets', ['apps/web/src/App.tsx', 'apps/web/public/icon.svg'], [true, false, false]],
  ['API source and tests', ['apps/api/src/app.ts', 'apps/api/test/health.test.ts'], [true, false, false]],
  ['Contracts source and fixtures', ['packages/contracts/src/index.ts', 'packages/contracts/fixtures/level.json'], [true, false, false]],
  ['Mobile source, tests and assets', ['apps/mobile/lib/main.dart', 'apps/mobile/test/widget_test.dart', 'apps/mobile/assets/room.png'], [false, true, false]],
  ['mixed apps', ['apps/web/src/App.tsx', 'apps/mobile/lib/main.dart', 'README.md'], [true, true, false]],
  ['root manifest', ['package.json'], [true, true, true]],
  ['root lockfile', ['package-lock.json'], [true, true, true]],
  ['Node version', ['.nvmrc'], [true, true, true]],
  ['workspace manifest', ['apps/api/package.json'], [true, true, true]],
  ['bundler config', ['apps/web/vite.config.ts'], [true, true, true]],
  ['TypeScript config', ['apps/api/tsconfig.build.json'], [true, true, true]],
  ['Web build entry', ['apps/web/index.html'], [true, true, true]],
  ['Flutter manifest/lockfile', ['apps/mobile/pubspec.yaml', 'apps/mobile/pubspec.lock'], [true, true, true]],
  ['native configuration', ['apps/mobile/android/app/build.gradle.kts'], [true, true, true]],
  ['workflow', ['.github/workflows/ci.yml'], [true, true, true]],
  ['CI helper', ['.github/scripts/ci-scope.mjs'], [true, true, true]],
  ['unknown workspace', ['packages/new-package/src/index.ts'], [true, true, true]],
  ['unclassified root file', ['.gitignore'], [true, true, true]],
  ['code stored under docs', ['docs/check.mjs'], [true, true, true]],
  ['Markdown used as runtime content', ['apps/web/src/content.md'], [true, false, false]],
  ['empty change', [], [false, false, false]],
];

for (const [name, paths, expected] of cases) {
  test(`path policy: ${name}`, () => {
    assert.deepEqual(flags(classifyPaths(paths)), expected);
  });
}

test('manual runs always validate both groups, including a docs-only branch', () => {
  assert.deepEqual(flags(determineScope('workflow_dispatch', {})), [true, true, true]);
});

test('Draft PRs skip without requiring a diff', () => {
  assert.deepEqual(flags(determineScope('pull_request', { pull_request: { draft: true } })), [false, false, false]);
});

test('malformed events and unexpected triggers cannot become successful skips', () => {
  assert.throws(() => determineScope('pull_request', {}), /draft status/);
  assert.throws(() => determineScope('pull_request', { pull_request: { draft: false } }), /commit SHA/);
  assert.throws(() => determineScope('push', { ref: 'refs/heads/feature' }), /Unsupported/);
  assert.throws(() => determineScope('push', { ref: 'refs/heads/main', deleted: true }), /Unsupported/);
  assert.throws(() => determineScope('schedule', {}), /Unsupported/);
  assert.throws(() => changedPaths('--help', 'a'.repeat(40)), /commit SHA/);
});

test('a newly created main gets full validation', () => {
  const scope = determineScope('push', { ref: 'refs/heads/main', before: '0'.repeat(40), after: 'a'.repeat(40) });
  assert.deepEqual(flags(scope), [true, true, true]);
});

test('summary distinguishes intended scope from actual test outcomes', () => {
  const summary = describeScope(classifyPaths(['apps/web/src/App.tsx']));
  assert.match(summary, /Contracts prerequisite build/);
  assert.match(summary, /Flutter Mobile \| Skipped/);
  assert.match(summary, /not a pass result/);
});

// Real Git fixtures exercise merge-base semantics, renames/deletions, and the
// command-line output protocol without touching the project's working tree.
test('Git event integration', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'journalocracy-ci-policy-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const put = (path, contents) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), contents);
  };
  const commit = () => {
    git('add', '.');
    git('commit', '-qm', 'CI test fixture');
    return git('rev-parse', 'HEAD');
  };
  const pr = (base, head, action = 'synchronize') => ({ action, pull_request: { draft: false, base: { sha: base }, head: { sha: head } } });
  const push = (before, after) => ({ ref: 'refs/heads/main', before, after });

  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'CI Policy Test');
  git('config', 'user.email', 'ci-test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', '/dev/null');
  put('README.md', 'Initial docs\n');
  put('apps/web/src/content.md', 'Runtime content\n');
  put('apps/mobile/lib/main.dart', '// Initial Mobile\n');
  const base = commit();

  git('switch', '-qc', 'feature');
  put('apps/web/src/App.tsx', '// Web change\n');
  const web = commit();
  put('README.md', 'Follow-up docs\n');
  const docsAfterWeb = commit();

  await t.test('PR diff includes earlier code even if the last commit only changes docs', () => {
    assert.deepEqual(flags(determineScope('pull_request', pr(base, docsAfterWeb), cwd)), [true, false, false]);
    assert.deepEqual(changedPaths(web, docsAfterWeb, { cwd }), ['README.md']);
  });

  git('switch', '-q', 'main');
  put('apps/mobile/lib/main.dart', '// Unrelated update on main\n');
  const newerBase = commit();
  await t.test('PR uses merge-base and excludes unrelated new main commits', () => {
    assert.deepEqual(flags(determineScope('pull_request', pr(newerBase, docsAfterWeb), cwd)), [true, false, false]);
  });
  await t.test('main code push validates both groups, while a docs-only push skips apps', () => {
    assert.deepEqual(flags(determineScope('push', push(base, newerBase), cwd)), [true, true, true]);
    assert.deepEqual(flags(determineScope('push', push(web, docsAfterWeb), cwd)), [false, false, false]);
  });

  git('switch', '-qc', 'mobile-only', base);
  put('apps/mobile/lib/main.dart', '// Mobile PR\n');
  const mobile = commit();
  await t.test('opening, reopening, and marking a PR ready select the current scope', () => {
    for (const action of ['opened', 'reopened', 'ready_for_review', 'synchronize']) {
      assert.deepEqual(flags(determineScope('pull_request', pr(base, mobile, action), cwd)), [false, true, false]);
    }
  });

  mkdirSync(join(cwd, 'docs'), { recursive: true });
  renameSync(join(cwd, 'apps/web/src/content.md'), join(cwd, 'docs/content.md'));
  rmSync(join(cwd, 'apps/mobile/lib/main.dart'));
  put('apps/web/src/space and\nnewline.ts', '// Odd but valid Git path\n');
  const renamed = commit();
  await t.test('deletions, both sides of renames, spaces and newlines are preserved', () => {
    const paths = changedPaths(mobile, renamed, { cwd });
    assert.ok(paths.includes('apps/web/src/content.md'));
    assert.ok(paths.includes('docs/content.md'));
    assert.ok(paths.includes('apps/mobile/lib/main.dart'));
    assert.ok(paths.includes('apps/web/src/space and\nnewline.ts'));
    assert.deepEqual(flags(classifyPaths(paths)), [true, true, false]);
  });

  await t.test('missing Git history fails instead of silently skipping validation', () => {
    assert.throws(() => changedPaths('f'.repeat(40), renamed, { cwd }));
  });

  await t.test('CLI writes GitHub outputs and a scope summary; bad input fails closed', () => {
    const script = fileURLToPath(new URL('./ci-scope.mjs', import.meta.url));
    const eventPath = join(cwd, 'event.json');
    const outputPath = join(cwd, 'output.txt');
    const summaryPath = join(cwd, 'summary.md');
    const env = { ...process.env, GITHUB_EVENT_NAME: 'pull_request', GITHUB_EVENT_PATH: eventPath,
      GITHUB_OUTPUT: outputPath, GITHUB_STEP_SUMMARY: summaryPath };
    writeFileSync(eventPath, JSON.stringify(pr(base, mobile)));
    const result = spawnSync(process.execPath, [script], { cwd, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(outputPath, 'utf8'), 'javascript=false\nmobile=true\nfull=false\n');
    assert.match(readFileSync(summaryPath, 'utf8'), /Flutter Mobile \| Analyze and tests/);

    writeFileSync(eventPath, '{malformed');
    writeFileSync(outputPath, '');
    assert.notEqual(spawnSync(process.execPath, [script], { cwd, env }).status, 0);
    assert.equal(readFileSync(outputPath, 'utf8'), '');
  });
});
