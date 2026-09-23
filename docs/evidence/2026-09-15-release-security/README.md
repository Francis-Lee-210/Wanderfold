# Codex Security record for the local source trial

Codex Security Standard scan `10fc5822-502d-48c6-b998-d268e9e89a74` completed
on 15 September 2026 (Pacific/Auckland), against commit
`fc512b0957cc92b2db9c4d9fd074c9e3886b2d7a`.
It produced **0 reportable findings**. No security remediation commit was
necessary. This was an offline source review; the release task's tests,
browser observations and registry advisory query are separate evidence.

- [Generated report](report.md)
- [Sealed scan manifest and cited threat model](scan-manifest.json)
- [Canonical findings](findings.json)
- [Canonical coverage](coverage.json)

These four files are unchanged copies of the tool-generated artifacts. The
findings and coverage digests were checked against the sealed manifest. The
manifest retains original checkpoint provenance; the local checkpoint files
themselves are not part of this portable report. Per-scan token measurement
was unavailable.

## Coverage note

The sealed report labels coverage **partial** and retains an earlier pending
entry named `coverage-reconciliation`. That entry says the remaining
Web/editor/tooling/generated-data packets are still running. The final review
packets had actually returned before finalization, and the parent submitted an
empty deferred list. The generated artifacts nevertheless retained the earlier
entry and four earlier surface rows. They are preserved as generated, rather
than edited to imply a different canonical result.

The parent reconciled the returned full-file reviews against the source
inventory: all **265 main code-extension files**, plus relevant manifests,
HTML, native configuration and generated data, were covered. This included all
111 files under `apps/mobile/lib`, the remaining Web editor/runtime/publication
modules, the tooling packet, and the final ten HTML/manifest entries. No source
packet remained outstanding in the coordinating release task.

One source-path correction applies to the generated surface notes: the first
surface mentions `apps/api/src/auth/guards.ts`, which is not a repository file.
The reviewed identity and mutation guards are in
[`apps/api/src/http/routes.ts`](../../../apps/api/src/http/routes.ts#L12-L34),
as correctly cited in the report's threat model.

The substantive limits still apply: dependency implementations, binary media,
unrelated test assertions, historical prose and physical/runtime security
behavior were not exhaustively audited. The result means no supported
vulnerability was found in the reviewed scope; it is not a guarantee that the
project has no vulnerabilities. See [release verification](../../SWAYBOUND_RELEASE_VERIFICATION.md)
for the separate software and browser checks, and the advisory
[engineering review](../../SWAYBOUND_CODE_REVIEW.md) for non-security issues.
