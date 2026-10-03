import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { changedPaths, classifyPaths, describeScope, determineScope } from './ci-scope.mjs';

function flags(scope) {
  return [scope.javascript, scope.mobile, scope.full];
}

// Read the real workflow, not a separate copy of its concurrency policy. These
// expressions deliberately use only JS-compatible properties/operators. This
// is not a general YAML/Actions interpreter; actionlint validates the YAML.
function workflowConcurrency(github) {
  const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
  const block = workflow.match(/^concurrency:\n((?:[ \t]+[^\n]*\n)+)/m)?.[1];
  assert.ok(block, 'Expected a top-level concurrency mapping');
  const groupTemplate = block.match(/^  group: (.+)$/m)?.[1];
  const cancelValue = block.match(/^  cancel-in-progress: (.+)$/m)?.[1];
  assert.ok(groupTemplate && cancelValue, 'Expected explicit group and cancellation policy');
  const evaluate = (expression) => runInNewContext(expression, { github }, { timeout: 100 });
  const group = groupTemplate.replace(/\$\{\{(.*?)\}\}/g, (_, expression) => evaluate(expression));
  const cancelInProgress = evaluate(cancelValue.replace(/^\$\{\{\s*|\s*\}\}$/g, ''));
  assert.equal(typeof cancelInProgress, 'boolean');
  return { group: group.toLowerCase(), cancelInProgress };
}

function runPolicy(eventName, ref, runId) {
  return workflowConcurrency({ workflow: 'CI', event_name: eventName, ref, run_id: runId });
}

// Model only GitHub's documented replacement rule: a newer same-group run
// replaces a pending run even when cancel-in-progress is false.
function stateAfterArrival(previous, incoming) {
  const sameGroup = previous.group === incoming.group;
  return sameGroup && (previous.state === 'pending' || incoming.cancelInProgress)
    ? 'cancelled'
    : previous.state;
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
  ['workspace manifest', ['apps/api/package.json'], [true, false, true]],
  ['bundler config', ['apps/web/vite.config.ts'], [true, false, true]],
  ['TypeScript config', ['apps/api/tsconfig.build.json'], [true, false, true]],
  ['Web build entry', ['apps/web/index.html'], [true, false, true]],
  ['Contracts config', ['packages/contracts/tsconfig.json'], [true, false, true]],
  ['Flutter manifest', ['apps/mobile/pubspec.yaml'], [false, true, true]],
  ['Flutter lockfile', ['apps/mobile/pubspec.lock'], [false, true, true]],
  ['Flutter analyzer config', ['apps/mobile/analysis_options.yaml'], [false, true, true]],
  ['native configuration', ['apps/mobile/android/app/build.gradle.kts'], [false, true, true]],
  ['unknown file in existing JS workspace', ['apps/web/new-tool.config.json'], [true, false, true]],
  ['unknown file in Mobile workspace', ['apps/mobile/new-tool.yaml'], [false, true, true]],
  ['local config plus docs', ['apps/mobile/analysis_options.yaml', 'README.md'], [false, true, true]],
  ['local config plus another group source', ['apps/mobile/pubspec.yaml', 'apps/web/src/App.tsx'], [true, true, true]],
  ['configuration in both groups', ['apps/web/vite.config.ts', 'apps/mobile/pubspec.yaml'], [true, true, true]],
  ['workspace manifest plus shared lockfile', ['apps/web/package.json', 'package-lock.json'], [true, true, true]],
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
    assert.deepEqual(flags(classifyPaths([...paths].reverse())), expected, 'Scope must not depend on path order');
  });
}

test('workflow keeps PR cancellation and manual runs separate from automatic runs', () => {
  const first = runPolicy('pull_request', 'refs/pull/14/merge', 101);
  const next = runPolicy('pull_request', 'refs/pull/14/merge', 102);
  assert.equal(first.group, next.group);
  assert.equal(next.cancelInProgress, true);
  assert.equal(stateAfterArrival({ ...first, state: 'in_progress' }, next), 'cancelled');
  assert.equal(stateAfterArrival({ ...first, state: 'pending' }, next), 'cancelled');
  assert.notEqual(next.group, runPolicy('pull_request', 'refs/pull/15/merge', 103).group);

  const manual = runPolicy('workflow_dispatch', 'refs/heads/main', 104);
  assert.notEqual(manual.group, runPolicy('push', 'refs/heads/main', 105).group);
  assert.equal(manual.group, runPolicy('workflow_dispatch', 'refs/heads/main', 106).group);
  assert.equal(manual.cancelInProgress, true);
});

test('full JavaScript builds prepare Flutter dependencies before the desktop playtest build', () => {
  const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
  const flutterSetup = workflow.indexOf('      - name: Set up Flutter');
  const flutterDependencies = workflow.indexOf('      - name: Install Flutter dependencies from the lockfile');
  const fullJavaScriptChecks = workflow.indexOf('      - name: Run full JavaScript and TypeScript checks');
  const fullJavaScriptScope = "steps.scope.outputs.javascript == 'true' && steps.scope.outputs.full == 'true'";

  assert.ok(flutterSetup >= 0 && flutterDependencies >= 0 && fullJavaScriptChecks >= 0);
  assert.ok(flutterSetup < fullJavaScriptChecks, 'Flutter must be available before a full Web build');
  assert.ok(flutterDependencies < fullJavaScriptChecks, 'Mobile packages must be resolved before compiling the desktop playtest');

  const setupBlock = workflow.slice(flutterSetup, flutterDependencies);
  const dependencyBlock = workflow.slice(flutterDependencies, fullJavaScriptChecks);
  assert.match(setupBlock, new RegExp(fullJavaScriptScope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(dependencyBlock, new RegExp(fullJavaScriptScope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('Node keeps hosted caching but avoids remote cache transfers on a persistent runner', () => {
  const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
  const nodeSetup = workflow.indexOf('      - name: Set up Node.js');
  const pinnedNpm = workflow.indexOf('      - name: Use the pinned npm version');
  assert.ok(nodeSetup >= 0 && pinnedNpm > nodeSetup);
  const setupBlock = workflow.slice(nodeSetup, pinnedNpm);
  const input = (name, runner) => {
    const prefix = `          ${name}: `;
    const expression = setupBlock.split('\n').find(line => line.startsWith(prefix))?.slice(prefix.length);
    assert.ok(expression?.startsWith('${{') && expression.endsWith('}}'), `Expected a conditional ${name} input`);
    return runInNewContext(expression.slice(3, -2), { vars: { CI_RUNNER: runner } }, { timeout: 100 });
  };

  assert.equal(input('cache', ''), 'npm');
  assert.equal(input('package-manager-cache', ''), true);
  assert.equal(input('cache', 'swaybound-mac-ci'), '');
  assert.equal(input('package-manager-cache', 'swaybound-mac-ci'), false);
  assert.match(setupBlock, /node-version-file: \.nvmrc/);
  assert.match(setupBlock, /cache-dependency-path: package-lock\.json/);
  assert.match(workflow, /run: npm ci/);
});

test('temporary self-hosted runs skip the remote Flutter cache', () => {
  const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
  const flutterSetup = workflow.indexOf('      - name: Set up Flutter');
  const flutterVersions = workflow.indexOf('      - name: Show Flutter and Dart versions');
  assert.ok(flutterSetup >= 0 && flutterVersions > flutterSetup);

  const setupBlock = workflow.slice(flutterSetup, flutterVersions);
  assert.match(setupBlock, /cache: \$\{\{ vars\.CI_RUNNER == '' \}\}/);
});

test('CI budgets allow persistent-runner cleanup while preserving hosted PR limits', () => {
  const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');
  const expression = workflow.match(/^    timeout-minutes: \$\{\{(.*?)\}\}$/m)?.[1];
  assert.ok(expression, 'Expected an explicit bounded job timeout');
  for (const event of ['pull_request', 'push', 'workflow_dispatch']) {
    for (const runner of ['', 'swaybound-mac-ci']) {
      const minutes = runInNewContext(expression, {
        github: { event_name: event }, vars: { CI_RUNNER: runner },
      }, { timeout: 100 });
      assert.equal(minutes, event === 'pull_request' && runner === '' ? 10 : 15);
    }
  }
});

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

  for (const state of ['in_progress', 'pending']) {
    await t.test(`main code validation survives a following docs-only push while ${state}`, () => {
      const codeScope = determineScope('push', push(base, web), cwd);
      const docsScope = determineScope('push', push(web, docsAfterWeb), cwd);
      assert.deepEqual(flags(codeScope), [true, true, true]);
      assert.deepEqual(flags(docsScope), [false, false, false]);

      const previous = { ...runPolicy('push', 'refs/heads/main', 201), state };
      const incoming = runPolicy('push', 'refs/heads/main', 202);
      assert.equal(stateAfterArrival(previous, incoming), state,
        'A docs-only push must not discard the earlier full validation');
      assert.notEqual(previous.group, incoming.group,
        'Separate groups also prevent replacement of pending main runs');
      assert.equal(incoming.cancelInProgress, false);
    });
  }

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

  put('apps/mobile/analysis_options.yaml', 'analyzer: {}\n');
  const mobileConfig = commit();
  put('apps/web/vite.config.ts', '// Local bundler configuration\n');
  const webConfig = commit();
  await t.test('local configuration stays in its PR group; main still validates both groups', () => {
    assert.deepEqual(flags(determineScope('pull_request', pr(renamed, mobileConfig), cwd)), [false, true, true]);
    assert.deepEqual(flags(determineScope('pull_request', pr(mobileConfig, webConfig), cwd)), [true, false, true]);
    assert.deepEqual(flags(determineScope('pull_request', pr(renamed, webConfig), cwd)), [true, true, true]);
    assert.deepEqual(flags(determineScope('push', push(renamed, mobileConfig), cwd)), [true, true, true]);
    assert.deepEqual(flags(determineScope('push', push(mobileConfig, webConfig), cwd)), [true, true, true]);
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
