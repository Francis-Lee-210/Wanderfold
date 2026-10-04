# Workshop controls review

Baseline: `1bd0071be54d57c771dd854560b4ee4c3cc9950e`.
Reviewed head: `0cc8c6f83ddb6792484b837aca6f94885e500560`.
Verified implementation checkpoint: `f11320d597d9e547374b7c0873ad7641c93ce29a`.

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
hash matches the served artifact. The added 12 Main source, three compiled
contracts/runtime and seven art-input hashes match; their before/after snapshots
are identical.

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
The final full repository check exits 0 with 7 local-services checks, 1310 Web
tests, 75 API tests, 84 contract tests, resources, lint, types and builds. Both
browser commands exit 0: Sensor covers eight journeys and ten layouts; Theme
covers six desktop cases, two narrow guidance cases and 30 keyboard focus cases.
The earlier 551ba977 host-load timeouts and successful default-timeout retries are
preserved in the [evidence record](./README.md).

These checks use loopback fixtures and the real compiled Dart runtime. They do
not establish all-theme Ferry V2, physical-phone sensing or production acceptance.
The reused Flutter provenance audit is not a new device capture. Codex review
does not replace the independent teammate approval required by CONTRIBUTING.md.
Successful PR CI and fresh teammate review of the documented Main integration
choices are required before merging.
