# Contribution Guidelines

[ Simplified Chinese Reference Translation](./docs/CONTRIBUTING.zh-CN.md)

These guidelines define Team Journalocracy's project management and version-control workflow. The English version is authoritative; update both languages together when a rule changes.

The terms below have two strengths:

- **MUST**: mandatory; do not merge while an applicable rule is unmet.
- **SHOULD**: the normal practice; explain reasonable exceptions in the issue or pull request.

## Quick reference

### MUST — Mandatory rules

1. Never commit or push directly to `main`, including as an administrator. Every change must go through a pull request.
2. Start each piece of work on a new, short-lived branch created from the latest `main`. A merged branch must never be reused.
3. Name branches as `<type>/<issue-number>-<kebab-description>`, or `<type>/<kebab-description>` when there is no issue.
4. Use English for branches, commits, issues, pull requests, and formal review comments.
5. Use lightweight Conventional Commits for every pull request title, for example `feat(session): add session creation`.
6. Explain what changed and provide actual testing evidence. Include screenshots or a recording for visible UI changes.
7. Obtain approval from at least one team member other than the author. Authors cannot approve their own pull requests.
8. Resolve every blocking review and review conversation. New commits after approval require another review.
9. Discuss merge conflicts with the member responsible for the affected work, then retest and request another review.
10. Merge only when required checks pass and `main` remains buildable, testable, and demonstrable.
11. Maintain `.gitignore`: do not commit secrets, dependencies, build output, or other junk, and do not omit files required to run or assess the project.
12. Do not force-push remote branches during normal collaboration. After the requirements are met, the pull request author uses squash merge.
13. Understand, review, and test AI-assisted work. Be able to explain it and ensure that other team members can understand it. Follow applicable course or University requirements for acknowledging AI use and external sources, and confirm the source and permission for third-party code or assets.

### SHOULD — Recommended practices

1. Keep each branch and pull request focused on one clear purpose whenever practical. Split unrelated changes so teammates can review them and contributors can explain them during the final interview.
2. Create an issue before starting a substantial feature, bug fix, or task with acceptance criteria.
3. Give each substantial issue a goal, acceptance criteria, primary owner, and suitable priority or milestone.
4. Track work as `Backlog → Ready → In progress → In review → Done`. Update items when their status changes and review the board as a team at least once a week.
5. Open a draft pull request early when feedback on the direction would be useful.
6. Follow Conventional Commits for ordinary commits where practical; only the pull request title is mandatory.
7. Respond to review requests by 5 pm the following day. If unavailable, notify the author or reassign the request to another reviewer.
8. Record blockers and handover information in the related issue.
9. Push work to its remote feature branch regularly instead of leaving the only copy on one computer.
10. Record important architecture, technology, scope, and data decisions in the related issue or pull request.
11. Tag important demos and submission checkpoints consistently after verifying the selected `main` commit.
12. Perform a clean-clone check when changing the toolchain, dependencies, environment setup, or project structure.
13. Delete merged feature branches to keep the repository tidy, unless there is a specific reason to retain one.

## Project management

GitHub Issues are the source of truth for substantial work, and the Project board shows status. Summarise important chat decisions in the related issue or pull request.

A substantial issue should state its goal, acceptance criteria, owner, and priority or milestone. Update its status, blockers, and handovers as work progresses.

Use commits, assignments, and `Co-authored-by` trailers to reflect real contributions; never share accounts. Record reasons for important decisions. Tag verified `main` checkpoints consistently, for example `milestone-1` or `final-submission`, and never move a published tag.

## Branch and commit workflow

Update `main` before creating a branch:

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/23-create-journal-session
```

Use `feat` for a feature, `fix` for a bug fix, `docs` for documentation, `test` for tests, `refactor` for behaviour-preserving restructuring, and `chore` for maintenance, tooling, or dependencies.

Use lowercase kebab-case after the slash. Examples include `fix/41-prevent-duplicate-votes` and `docs/update-contribution-guidelines`. Include the issue number when one exists.

One active branch should represent one clear task. If `main` changes, update the branch without rewriting shared remote history:

```bash
git fetch origin
git merge origin/main
```

Do not force-push during normal teamwork. Never reuse a merged branch; create a new branch from the latest `main`. Deleting merged branches is recommended because their pull request and history remain available.

Ordinary commit messages should be concise and meaningful. Pull request titles must follow `type(optional-scope): short summary`, for example:

```text
feat(session): add journal session creation
fix(voting): prevent duplicate submissions
docs: update contribution guidelines
```

## Pull requests

A pull request should be understandable and focused where practical. Related changes may stay together; explain why a large pull request cannot be split.

Draft pull requests are welcome. Before requesting review, complete the template with:

- summary and reason;
- related issue, where applicable;
- actual test results;
- UI screenshots or recording;
- risks and documentation updates.

Do not write only “tested”; give the command or manual scenario and result. Use `N/A` where a field genuinely does not apply.

### Review and approval

Reviewers check correctness, scope, readability, test evidence, documentation, repository hygiene, and relevant risks. Local testing is encouraged for risky changes.

Review outcomes mean:

- **Comment**: a non-blocking question or suggestion that requires a response.
- **Request changes**: a blocker that the reviewer must confirm as addressed before merge.
- **Approve**: ready to merge from that reviewer's perspective.

Do not dismiss substantive concerns without agreement. Resolve all conversations and obtain a fresh review after new commits.

### Conflicts and merging

Understand both sides of every conflict. Resolve it with the member responsible for the affected work, involving a third member if needed. Retest, document the resolution, and request another review.

When approvals, conversations, and required checks are complete, the author squash-merges using the compliant pull request title. Delete the branch where practical; a retained merged branch must remain read-only.

## Repository hygiene

The course penalises both committing junk and omitting files required for the project to function. Review `.gitignore` whenever a pull request introduces a framework, dependency, tool, generated directory, or local artifact.

Never commit credentials, tokens, real user data, private certificates, or local `.env` files. An `.env.example` may contain safe placeholders only. If a secret is committed, notify the team and revoke or rotate it immediately; deleting it in a later commit does not remove it from Git history. Do not blindly ignore source, migrations, manifests, lockfiles, tests, documentation, platform files, or required configuration. Follow framework conventions and document exceptions.

When changing the toolchain, dependencies, environment, or project structure, verify that a fresh clone works using only tracked files and documented steps. Explain the reason and impact of dependency updates.

Submitters remain responsible for understanding, reviewing, and testing AI-assisted work. They must be able to explain it and help other team members understand it. Follow applicable course or University requirements for acknowledging AI use and external sources. Third-party code and assets need a clear source, permission, and attribution where required.

## Maintaining these guidelines

Governance changes require team notice, and approval from two non-author members.
