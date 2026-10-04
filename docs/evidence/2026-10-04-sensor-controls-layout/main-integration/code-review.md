# Workshop controls review

The fixed-range review below is the earlier `551ba977` integration record.
Latest Main `1bd0071` was subsequently merged without conflicts. Its source
review found no actionable issues; the fresh reports and extended input hashes
are in the [current evidence record](./README.md). Final latest-Main evidence
review supersedes this historical range.

Baseline: `551ba9778dfb352d28863c204bc8d4cd6399f3e5`.
Reviewed head: `d1ae61ea1f3ab3914662cf527160d8b0e41beae7`.
Verified implementation checkpoint: `fb6b58964295189e985779335ce1fd485066fe35`.

Two independent Codex reviewers examined the fixed range on separate Standards
and Spec axes. The evidence update after the implementation checkpoint changes
documentation and acceptance artifacts only. This review-record commit also
changes documentation only; the 22 source hashes identify the implementation.

## Standards

**0 actionable documented-standard violations. 0 actionable heuristic smells.**

The previously identified keyboard-label clipping is resolved: roving focus
scrolls the target fully into view while retaining manual activation. The
checker asserts full containment, visible focus styling and exact Enter
selection. All 30 recorded focus cases pass.

The previously missing screenshot references are resolved by fresh reports.
Their 34 recursive PNG references correspond to 24 unique archived images;
every image exists, is valid and is committed. All 22 source hashes match the
reviewed head, Theme hashes match before/after execution, and the Dart runtime
hash matches the served artifact.

## Spec

**0 actionable findings.**

Both requests are satisfied: Sensor controls is simplified and independently
scrolls while player geometry remains fixed; Theme and scene has a clear button
appearance and settings begin 8px beneath it. All six desktop Theme cases retain
48px of material space. Keyboard navigation, pointer selection, Main's
PaperSelect controls and theme conversion remain available. Both below-900px
cases retain the existing guidance and inert editor.

## Verification and merge requirements

The reviewers independently checked the committed reports, hashes and logs.
The final full repository check exits 0 with 7 local-services checks, 1272 Web
tests, 62 API tests, 81 contract tests, resources, lint, types and builds. Both
browser commands exit 0: Sensor covers eight journeys and ten layouts; Theme
covers six desktop cases, two narrow guidance cases and 30 keyboard focus cases.
The initial host-load timeouts and successful default-timeout retries are
preserved in the [evidence record](./README.md).

These checks use loopback fixtures and the real compiled Dart runtime. They do
not establish physical-phone sensing or production acceptance. Codex review
does not replace the independent teammate approval required by CONTRIBUTING.md.
Successful PR CI and fresh teammate review of the documented Main integration
choices are required before merging.
