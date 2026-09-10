import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const fullScope = (reason) => ({ javascript: true, mobile: true, full: true, reason });
const emptyScope = (reason) => ({ javascript: false, mobile: false, full: false, reason });

// Only known documentation locations/formats are exempt. In particular, do not
// ignore Markdown fixtures or runtime content just because their suffix is .md.
function isDocumentation(path) {
  return /^[^/]+\.md$/i.test(path)
    || /^docs\/.+\.(?:md|png|jpe?g|gif|svg|webp|pdf)$/i.test(path)
    || /^\.github\/(?:PULL_REQUEST_TEMPLATE|ISSUE_TEMPLATE)(?:\/[^/]+)?\.md$/i.test(path)
    || /^(?:apps\/(?:web|api|mobile)|packages\/contracts)\/README\.md$/i.test(path)
    || path === 'team-image.png';
}

export function classifyPaths(paths) {
  const scope = emptyScope('Documentation-only or empty change; application checks skipped.');

  for (const path of paths) {
    if (isDocumentation(path)) continue;

    if (/^apps\/web\/(?:src|public)\//.test(path)
      || /^apps\/api\/(?:src|test)\//.test(path)
      || /^packages\/contracts\/(?:src|test|schemas|fixtures)\//.test(path)) {
      scope.javascript = true;
    } else if (/^apps\/mobile\/(?:lib|test|assets|integration_test)\//.test(path)) {
      scope.mobile = true;
    } else if (/^(?:apps\/(?:web|api)|packages\/contracts)\//.test(path)) {
      // Configuration and other local files require full checks, but only in
      // the owning group. Continue so mixed changes accumulate both groups.
      scope.javascript = true;
      scope.full = true;
    } else if (path.startsWith('apps/mobile/')) {
      scope.mobile = true;
      scope.full = true;
    } else {
      // Shared/root files, CI/scripts, and unknown workspaces still validate
      // both groups. A root lockfile change therefore overrides local scope.
      return fullScope('CI, shared/root, or unclassified change; full validation of both groups.');
    }
  }

  if (scope.javascript || scope.mobile) {
    scope.reason = scope.full
      ? 'Ready PR; application-local configuration requires full checks for the affected groups.'
      : 'Ready PR; validate the affected application groups without production builds.';
  }
  return scope;
}

function commitSha(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{40}$/i.test(value)) {
    throw new Error('Missing or invalid commit SHA in the event payload.');
  }
  return value;
}

export function changedPaths(base, head, { pullRequest = false, cwd = process.cwd() } = {}) {
  const range = `${commitSha(base)}${pullRequest ? '...' : '..'}${commitSha(head)}`;
  // --no-renames exposes both sides as deletion/addition, so moving source into
  // docs cannot hide the deletion. NUL delimiters preserve spaces and newlines.
  const output = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', range, '--'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 16 * 1024 * 1024,
  });
  return output.split('\0').filter(Boolean);
}

export function determineScope(eventName, event, cwd = process.cwd()) {
  if (eventName === 'workflow_dispatch') {
    return fullScope('Intentional manual run; full validation regardless of paths.');
  }

  if (eventName === 'pull_request') {
    if (typeof event.pull_request?.draft !== 'boolean') {
      throw new Error('Missing PR draft status in the event payload.');
    }
    if (event.pull_request.draft) return emptyScope('Draft PR; no application checks.');

    return classifyPaths(changedPaths(event.pull_request.base?.sha, event.pull_request.head?.sha, {
      pullRequest: true,
      cwd,
    }));
  }

  if (eventName === 'push' && event.ref === 'refs/heads/main' && !event.deleted) {
    const before = commitSha(event.before);
    const after = commitSha(event.after);
    if (/^0+$/.test(before)) return fullScope('New main branch; full validation.');

    // Safe to inspect only this push because ci.yml gives every main push a
    // separate concurrency group, preserving prior running AND pending checks.
    const scope = classifyPaths(changedPaths(before, after, { cwd }));
    return scope.javascript || scope.mobile
      ? fullScope('Code/configuration pushed to main; full validation of both application groups.')
      : scope;
  }

  throw new Error(`Unsupported CI event: ${eventName}.`);
}

export function describeScope(scope) {
  const javascript = scope.javascript
    ? (scope.full ? 'Lint, typecheck, tests and production builds' : 'Lint, typecheck and tests (including the Contracts prerequisite build)')
    : 'Skipped';
  return [
    '## CI scope',
    '',
    scope.reason,
    '',
    '| Group | Planned checks |',
    '| --- | --- |',
    `| JavaScript / TypeScript | ${javascript} |`,
    `| Flutter Mobile | ${scope.mobile ? 'Analyze and tests' : 'Skipped'} |`,
    '',
    'This is the selected scope, not a pass result. See the job steps for actual outcomes.',
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Any read/parse/diff failure exits non-zero before producing skip outputs.
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const scope = determineScope(process.env.GITHUB_EVENT_NAME, event);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      `javascript=${scope.javascript}\nmobile=${scope.mobile}\nfull=${scope.full}\n`);
  }
  const summary = describeScope(scope);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  console.log(summary);
}
