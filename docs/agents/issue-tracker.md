# Issue Tracker: GitHub

Issues and specifications for this repository live in GitHub Issues. Use the
`gh` CLI for issue operations and infer the repository from the configured Git
remote.

## Project conventions

- Create an issue before starting substantial work.
- Use English for issue titles, bodies, and formal comments.
- Include the goal, scope, acceptance criteria, testing requirements, explicit
  out-of-scope items, primary owner, and suitable priority or milestone.
- Read the complete issue body and comments before implementation.
- Keep issues open until their work has passed the repository's normal review
  and delivery workflow.

## GitHub operations

- **Create an issue:** `gh issue create --title "..." --body "..."`
- **Read an issue:** `gh issue view <number> --comments`
- **List issues:** `gh issue list --state open --json number,title,body,labels,comments`
- **Comment on an issue:** `gh issue comment <number> --body "..."`
- **Apply or remove a label:** `gh issue edit <number> --add-label "..."` or
  `gh issue edit <number> --remove-label "..."`
- **Close an issue:** `gh issue close <number> --comment "..."`

GitHub shares one number space across issues and pull requests. When a bare
reference such as `#42` is ambiguous, try `gh pr view 42` and then fall back to
`gh issue view 42`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

External pull requests do not enter the repository's issue-triage workflow.

## Skill operations

When a skill says "publish to the issue tracker", create a GitHub Issue. When a
skill says "fetch the relevant ticket", read the GitHub Issue body, comments,
and current labels.

## Wayfinding operations

When the team explicitly adopts the `/wayfinder` workflow for a large,
uncertain effort:

- Represent the map as one GitHub Issue and its decisions as child issues.
- Prefer GitHub sub-issues and native blocking dependencies when the repository
  supports them.
- Otherwise, record parent and blocking relationships explicitly in issue
  bodies or task lists.
- A child issue is ready only when all of its blockers are closed and it is not
  already assigned.
- Treat claiming or modifying an issue as an external write that requires the
  applicable user authorisation.
